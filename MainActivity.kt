class MainActivity : AppCompatActivity() {
    private lateinit var webView: WebView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        webView = findViewById(R.id.webView)
        webView.settings.javaScriptEnabled = true
        webView.settings.domStorageEnabled = true

        // JS-мост: из PWA можно вызвать Android.createWidget(json)
        webView.addJavascriptInterface(ScheduleBridge(this), "Android")

        webView.loadUrl("file:///android_asset/www/index.html")
    }
}
