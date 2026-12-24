class ScheduleBridge(private val ctx: Context) {
    @JavascriptInterface
    fun saveSchedule(json: String) {
        ScheduleStorage.save(ctx, json)
        ScheduleWidget.updateAll(ctx)
    }

    @JavascriptInterface
    fun createWidget() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val mgr = ctx.getSystemService(AppWidgetManager::class.java)
            val id = mgr.requestPinAppWidget(
                ComponentName(ctx, ScheduleWidget::class.java),
                null, null
            )
        }
    }
}
