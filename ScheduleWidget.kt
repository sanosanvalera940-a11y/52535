class ScheduleWidget : AppWidgetProvider() {
    override fun onUpdate(ctx: Context, mgr: AppWidgetManager, ids: IntArray) {
        ids.forEach { id ->
            val views = RemoteViews(ctx.packageName, R.layout.widget_schedule)
            val json = ScheduleStorage.load(ctx)
            // парсим json, находим текущий урок, заполняем views.setTextViewText(...)
            mgr.updateAppWidget(id, views)
        }
    }
}
