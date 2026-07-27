package com.example.nutrition

import android.os.Bundle
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.appcompat.app.AppCompatActivity

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var jsBridge: JsBridge

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        webView = WebView(this).apply {
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                allowFileAccess = true
                allowContentAccess = true
                // 允许从 file:// 加载资源
                allowFileAccessFromFileURLs = true
            }

            webViewClient = WebViewClient()
            webChromeClient = WebChromeClient()

            // 添加 JS 桥接
            val dbHelper = DatabaseHelper(this@MainActivity)
            jsBridge = JsBridge(dbHelper)
            addJavascriptInterface(jsBridge, "AndroidBridge")

            // 加载前端页面
            loadUrl("file:///android_asset/frontend/index.html")
        }

        setContentView(webView)
    }

    override fun onBackPressed() {
        // 让 WebView 处理返回键（SPA 内部路由）
        webView.evaluateJavascript(
            "if(typeof onBackPressed === 'function') onBackPressed();",
            null
        )
        // 如果 JS 没有处理，则退出
        // 简单处理：如果 WebView 可以回退，则回退；否则退出
        if (webView.canGoBack()) {
            webView.goBack()
        } else {
            super.onBackPressed()
        }
    }

    override fun onDestroy() {
        jsBridge.close()
        super.onDestroy()
    }
}
