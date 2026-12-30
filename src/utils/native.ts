import { App as CapApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { StatusBar, Style } from '@capacitor/status-bar'
import type { TipoLancamento } from '../types/finance'

export type WidgetAction =
  | { type: 'novo'; tipo: TipoLancamento }
  | { type: 'pendencias' }

interface ListenerHandle {
  remove: () => Promise<void>
}

export interface NativeListenerHandlers {
  /** Retorne true se o app consumiu o "Voltar" (fechou modal ou voltou de aba). */
  onBackButton: () => boolean
  onWidgetAction: (action: WidgetAction) => void
}

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'
}

export function parseWidgetAction(rawUrl: string): WidgetAction | null {
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol !== 'financas:') return null

    const target = (parsed.hostname || parsed.pathname.replace(/^\/+/, '')).toLowerCase()
    if (target === 'novo') {
      const tipo = parsed.searchParams.get('tipo')
      return {
        type: 'novo',
        tipo: tipo === 'entrada' ? 'entrada' : 'gasto',
      }
    }
    if (target === 'pendencias') {
      return { type: 'pendencias' }
    }
    return null
  } catch {
    return null
  }
}

export async function configureNativeStatusBar(): Promise<void> {
  if (!isNativeAndroid()) return
  try {
    await StatusBar.setOverlaysWebView({ overlay: false })
  } catch {
    // Em versões do Android com edge-to-edge obrigatório, o espaçamento vem do CSS (safe-area)
  }
  await setStatusBarAppearance('dark-bg')
}

export async function setStatusBarAppearance(variant: 'dark-bg' | 'light-bg'): Promise<void> {
  if (!isNativeAndroid()) return
  try {
    await StatusBar.setStyle({
      style: variant === 'dark-bg' ? Style.Dark : Style.Light,
    })
  } catch {
    // Ignora caso o WebView ainda não esteja pronto
  }
  try {
    await StatusBar.setBackgroundColor({
      color: variant === 'dark-bg' ? '#0e2d1e' : '#f6f8f6',
    })
  } catch {
    // Ignorado em Android 15+ (edge-to-edge); a faixa CSS em Layout.tsx cobre o fundo
  }
}

export function setupNativeListeners(handlers: NativeListenerHandlers): () => void {
  if (!isNativeAndroid()) {
    return () => {}
  }

  let disposed = false
  let receivedUrlEvent = false
  const handles: ListenerHandle[] = []

  const trackHandle = (promise: Promise<ListenerHandle>) => {
    void promise.then((handle) => {
      if (disposed) {
        void handle.remove()
      } else {
        handles.push(handle)
      }
    })
  }

  trackHandle(
    CapApp.addListener('backButton', () => {
      const handled = handlers.onBackButton()
      if (!handled) {
        void CapApp.exitApp()
      }
    }),
  )

  trackHandle(
    CapApp.addListener('appUrlOpen', ({ url }) => {
      receivedUrlEvent = true
      const action = parseWidgetAction(url)
      if (action) {
        handlers.onWidgetAction(action)
      }
    }),
  )

  void CapApp.getLaunchUrl().then((launch) => {
    if (disposed || receivedUrlEvent || !launch?.url) return
    const action = parseWidgetAction(launch.url)
    if (action) {
      handlers.onWidgetAction(action)
    }
  })

  return () => {
    disposed = true
    for (const handle of handles) {
      void handle.remove()
    }
  }
}