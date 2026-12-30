package com.brenodobroski.financas;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.widget.RemoteViews;

public class QuickActionsWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_quick_actions_2x1);

            int flags = PendingIntent.FLAG_UPDATE_CURRENT
                    | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0);

            Intent gastoIntent = new Intent(context, MainActivity.class);
            gastoIntent.setAction(Intent.ACTION_VIEW);
            gastoIntent.setData(Uri.parse("financas://widget/novo?tipo=gasto"));
            gastoIntent.putExtra("widget_tipo", "gasto");
            gastoIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent gastoPending = PendingIntent.getActivity(context, 101, gastoIntent, flags);

            Intent ganhoIntent = new Intent(context, MainActivity.class);
            ganhoIntent.setAction(Intent.ACTION_VIEW);
            ganhoIntent.setData(Uri.parse("financas://widget/novo?tipo=entrada"));
            ganhoIntent.putExtra("widget_tipo", "entrada");
            ganhoIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent ganhoPending = PendingIntent.getActivity(context, 102, ganhoIntent, flags);

            views.setOnClickPendingIntent(R.id.btn_widget_gasto, gastoPending);
            views.setOnClickPendingIntent(R.id.btn_widget_ganho, ganhoPending);

            appWidgetManager.updateAppWidget(appWidgetId, views);
        }
    }
}