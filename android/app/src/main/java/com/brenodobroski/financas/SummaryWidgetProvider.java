package com.brenodobroski.financas;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Build;
import android.widget.RemoteViews;

public class SummaryWidgetProvider extends AppWidgetProvider {

    private static int colorForTone(String tone) {
        if ("up".equals(tone)) return Color.parseColor("#d4f97a");
        if ("down".equals(tone)) return Color.parseColor("#fda4af");
        return Color.parseColor("#b6d7c1");
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId);
        }
    }

    public static void updateAllWidgets(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        ComponentName component = new ComponentName(context, SummaryWidgetProvider.class);
        int[] ids = manager.getAppWidgetIds(component);
        for (int id : ids) {
            updateAppWidget(context, manager, id);
        }
    }

    private static void updateAppWidget(Context context, AppWidgetManager appWidgetManager, int appWidgetId) {
        SharedPreferences prefs = context.getSharedPreferences(
                WidgetBridgePlugin.PREFS_NAME,
                Context.MODE_PRIVATE
        );

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_summary_4x1);

        views.setTextViewText(R.id.tv_saldo_valor, prefs.getString("saldo_val", "R$ 0,00"));
        views.setTextViewText(R.id.tv_saldo_delta, prefs.getString("saldo_delta", "0,0%"));
        views.setTextColor(R.id.tv_saldo_delta, colorForTone(prefs.getString("saldo_tone", "neutral")));

        views.setTextViewText(R.id.tv_entradas_valor, prefs.getString("entradas_val", "R$ 0,00"));
        views.setTextViewText(R.id.tv_entradas_delta, prefs.getString("entradas_delta", "0,0%"));
        views.setTextColor(R.id.tv_entradas_delta, colorForTone(prefs.getString("entradas_tone", "neutral")));

        views.setTextViewText(R.id.tv_saidas_valor, prefs.getString("saidas_val", "R$ 0,00"));
        views.setTextViewText(R.id.tv_saidas_delta, prefs.getString("saidas_delta", "0,0%"));
        views.setTextColor(R.id.tv_saidas_delta, colorForTone(prefs.getString("saidas_tone", "neutral")));

        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT
                | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);
        PendingIntent pendingIntent = PendingIntent.getActivity(context, 100, openIntent, flags);
        views.setOnClickPendingIntent(R.id.widget_summary_root, pendingIntent);

        appWidgetManager.updateAppWidget(appWidgetId, views);
    }
}