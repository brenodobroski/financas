import { App as CapacitorApp } from '@capacitor/app'
import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'
import { StatusBar, Style } from '@capacitor/status-bar'
import type { TipoLancamento } from '../types/finance'

export type StatusBarAppearance = 'dark-bg' | 'light-bg'

export type WidgetAction =
  | { type: 'novo'; tipo: TipoLancamento }
  | { type: 'pendencias' }

export interface WidgetSummaryPayload {
  saldoVal: string
  saldoDelta: string
  saldoTone: 'up' | 'down' | 'neutral'
  entradasVal: string
  entradasDelta: string
  entradasTone: 'up' | 'down' | 'neutral'
  saidasVal: string
  saidasDelta: string
  saidasTone: 'up' | 'down' | 'neutral'
}

interface WidgetBridgeNativePlugin {
  updateSummary(options: WidgetSummaryPayload): Promise<void>
  consumePendingAction(): Promise<{ tipo?: string | null }>
  addListener(
    eventName: 'widgetAction',
    listenerFunc: (data: { tipo?: string | null }) => void,
  ): Promise<PluginListenerHandle>
}

const WidgetBridge = registerPlugin<WidgetBridgeNativePlugin>('WidgetBridge')

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'
}

export async function setStatusBarAppearance(mode: StatusBarAppearance): Promise<void> {
  if (!isNativeAndroid()) return
  try {
    const isDarkBg = mode === 'dark-bg'
    await StatusBar.setBackgroundColor({ color: isDarkBg ? '#123524' : '#f3f7f2' })
    await StatusBar.setStyle({ style: isDarkBg ? Style.Dark : Style.Light })
  } catch {
    // Ignora se o plugin não estiver disponível
  }
}

export async function configureNativeStatusBar(): Promise<void> {
  if (!isNativeAndroid()) return
  try {
    await StatusBar.setOverlaysWebView({ overlay: false })
    await setStatusBarAppearance('light-bg')
  } catch {
    // Ignora se o plugin não estiver disponível
  }
}

export function exitNativeApp(): void {
  if (!isNativeAndroid()) return
  void CapacitorApp.exitApp()
}

export async function syncWidgetSummary(payload: WidgetSummaryPayload): Promise<void> {
  if (!isNativeAndroid()) return
  try {
    await WidgetBridge.updateSummary(payload)
  } catch {
    // Ignora caso o plugin nativo ainda não tenha sido recompilado no APK
  }
}

function parseWidgetUrl(url: string): WidgetAction | null {
  try {
    const parsed = new URL(url)
    const target = (parsed.hostname || parsed.pathname.replace(/^\/+/, '')).toLowerCase()
    if (target.includes('pendencias')) {
      return { type: 'pendencias' }
    }
    if (target.includes('novo') || target.includes('widget')) {
      const tipoParam = parsed.searchParams.get('tipo') || target
      if (tipoParam.includes('entrada') || tipoParam.includes('ganho')) {
        return { type: 'novo', tipo: 'entrada' }
      }
      return { type: 'novo', tipo: 'gasto' }
    }
    return null
  } catch {
    return null
  }
}

function normalizeTipo(raw?: string | null): TipoLancamento | null {
  if (raw === 'entrada' || raw === 'ganho') return 'entrada'
  if (raw === 'gasto') return 'gasto'
  return null
}

export function setupNativeListeners(handlers: {
  onBackButton: () => boolean
  onWidgetAction: (action: WidgetAction) => void
}): () => void {
  if (!Capacitor.isNativePlatform()) {
    return () => {}
  }

  let disposed = false
  const handles: PluginListenerHandle[] = []

  const registerHandle = (promise: Promise<PluginListenerHandle>) => {
    promise
      .then((handle) => {
        if (disposed) {
          void handle.remove()
        } else {
          handles.push(handle)
        }
      })
      .catch(() => {})
  }

  registerHandle(
    CapacitorApp.addListener('backButton', () => {
      const handled = handlers.onBackButton()
      if (!handled) {
        void CapacitorApp.exitApp()
      }
    }),
  )

  registerHandle(
    CapacitorApp.addListener('appUrlOpen', ({ url }) => {
      const action = parseWidgetUrl(url)
      if (action) handlers.onWidgetAction(action)
    }),
  )

  if (isNativeAndroid()) {
    registerHandle(
      WidgetBridge.addListener('widgetAction', (data) => {
        const tipo = normalizeTipo(data?.tipo)
        if (tipo) handlers.onWidgetAction({ type: 'novo', tipo })
      }),
    )

    // Captura ação pendente se o app foi aberto do zero pelo widget 2x1
    WidgetBridge.consumePendingAction()
      .then((res) => {
        if (disposed) return
        const tipo = normalizeTipo(res?.tipo)
        if (tipo) handlers.onWidgetAction({ type: 'novo', tipo })
      })
      .catch(() => {})
  }

  return () => {
    disposed = true
    for (const h of handles) {
      void h.remove()
    }
  }
}