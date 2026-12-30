package com.brenodobroski.financas;

import android.content.Context;
import android.content.SharedPreferences;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.lang.ref.WeakReference;

@CapacitorPlugin(name = "WidgetBridge")
public class WidgetBridgePlugin extends Plugin {
    static final String PREFS_NAME = "financas_widget_prefs";
    static final String KEY_PENDING_TIPO = "pending_widget_tipo";

    private static WeakReference<WidgetBridgePlugin> activeInstance;

    @Override
    public void load() {
        super.load();
        activeInstance = new WeakReference<>(this);
    }

    @Override
    protected void handleOnDestroy() {
        if (activeInstance != null && activeInstance.get() == this) {
            activeInstance.clear();
        }
        super.handleOnDestroy();
    }

    @PluginMethod
    public void updateSummary(PluginCall call) {
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        SharedPreferences.Editor editor = prefs.edit();
        editor.putString("saldo_val", call.getString("saldoVal", "R$ 0,00"));
        editor.putString("saldo_delta", call.getString("saldoDelta", "0,0%"));
        editor.putString("saldo_tone", call.getString("saldoTone", "neutral"));
        editor.putString("entradas_val", call.getString("entradasVal", "R$ 0,00"));
        editor.putString("entradas_delta", call.getString("entradasDelta", "0,0%"));
        editor.putString("entradas_tone", call.getString("entradasTone", "neutral"));
        editor.putString("saidas_val", call.getString("saidasVal", "R$ 0,00"));
        editor.putString("saidas_delta", call.getString("saidasDelta", "0,0%"));
        editor.putString("saidas_tone", call.getString("saidasTone", "neutral"));
        editor.apply();

        SummaryWidgetProvider.updateAllWidgets(getContext());
        call.resolve();
    }

    @PluginMethod
    public void consumePendingAction(PluginCall call) {
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String tipo = prefs.getString(KEY_PENDING_TIPO, null);
        if (tipo != null) {
            prefs.edit().remove(KEY_PENDING_TIPO).apply();
        }
        JSObject result = new JSObject();
        if (tipo != null) {
            result.put("tipo", tipo);
        }
        call.resolve(result);
    }

    public static void handleIncomingTipo(Context context, String tipo) {
        if (tipo == null || tipo.isEmpty()) return;

        WidgetBridgePlugin instance = activeInstance != null ? activeInstance.get() : null;
        if (instance != null && instance.hasListeners("widgetAction")) {
            JSObject payload = new JSObject();
            payload.put("tipo", tipo);
            instance.notifyListeners("widgetAction", payload);
        } else {
            context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                    .edit()
                    .putString(KEY_PENDING_TIPO, tipo)
                    .apply();
        }
    }
}