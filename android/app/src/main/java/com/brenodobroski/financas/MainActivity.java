package com.brenodobroski.financas;

import android.content.Intent;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(WidgetBridgePlugin.class);
        super.onCreate(savedInstanceState);
        handleWidgetIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleWidgetIntent(intent);
    }

    private void handleWidgetIntent(Intent intent) {
        if (intent == null) return;
        String tipo = intent.getStringExtra("widget_tipo");
        if (tipo != null && !tipo.isEmpty()) {
            WidgetBridgePlugin.handleIncomingTipo(this, tipo);
            intent.removeExtra("widget_tipo");
        }
    }
}