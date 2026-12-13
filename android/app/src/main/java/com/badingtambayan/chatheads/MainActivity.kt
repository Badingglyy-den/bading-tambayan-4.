package com.badingtambayan.chatheads

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.net.Uri
import android.provider.Settings
import android.view.View
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.LinearLayout
import android.widget.TextView

class MainActivity : Activity() {
    private lateinit var webView: WebView
    private var overlayPromptShown = false

    // Private testing build: the site still verifies the signed-in owner account
    // before allowing the maintenance screen to be bypassed.
    private val siteUrl = "https://badingglyy-den.github.io/bading-tambayan-4./?bt-preview=1#home"

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = Color.rgb(16, 12, 34)
        window.navigationBarColor = Color.rgb(16, 12, 34)

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.rgb(16, 12, 34))
        }

        val header = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setBackgroundColor(Color.rgb(23, 17, 47))
        }

        val title = TextView(this).apply {
            text = "✦  Bading Tambayan"
            textSize = 17f
            setTextColor(Color.WHITE)
            letterSpacing = 0.01f
        }

        header.addView(title, LinearLayout.LayoutParams(-2, -2))
        root.addView(header, LinearLayout.LayoutParams(-1, -2))

        webView = WebView(this).apply {
            setBackgroundColor(Color.rgb(16, 12, 34))
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false
            settings.cacheMode = WebSettings.LOAD_DEFAULT
            settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                settings.safeBrowsingEnabled = true
            }
            CookieManager.getInstance().setAcceptCookie(true)
            webViewClient = WebViewClient()
            webChromeClient = WebChromeClient()
            loadUrl(buildSiteUrl(intent))
        }

        root.addView(webView, LinearLayout.LayoutParams(-1, 0, 1f))
        setContentView(root)
    }

    // Notification taps can carry a private conversation or room ID. Keep the
    // destination on our own hosted site and accept only UUID-shaped IDs.
    private fun buildSiteUrl(source: Intent?): String {
        val builder = Uri.parse(siteUrl).buildUpon()
        fun safeId(key: String): String? {
            val value = source?.getStringExtra(key)?.trim() ?: return null
            val uuid = Regex("^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$")
            return value.takeIf { uuid.matches(it) }
        }
        safeId("openDm")?.let { builder.appendQueryParameter("openDm", it) }
        safeId("openMessage")?.let { builder.appendQueryParameter("openMessage", it) }
        safeId("openRoom")?.let { builder.appendQueryParameter("openRoom", it) }
        return builder.build().toString()
    }

    override fun onNewIntent(intent: Intent?) {
        super.onNewIntent(intent)
        if (intent != null) {
            setIntent(intent)
            if (::webView.isInitialized) webView.loadUrl(buildSiteUrl(intent))
        }
    }

    override fun onResume() {
        super.onResume()
        if (::webView.isInitialized) webView.onResume()
        // Keep the floating chat head alive when the WebView/app screen is left.
        // Android requires the user to grant the separate overlay permission.
        if (Settings.canDrawOverlays(this)) {
            val serviceIntent = Intent(this, ChatHeadService::class.java)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                startForegroundService(serviceIntent)
            } else {
                startService(serviceIntent)
            }
        } else if (!overlayPromptShown) {
            overlayPromptShown = true
            AlertDialog.Builder(this)
                .setTitle("Enable floating chat head?")
                .setMessage("Allow Bading Tambayan to display its movable chat bubble over other apps? It can stay available after you leave the app. You can close it anytime using the × on the bubble.")
                .setNegativeButton("Not now", null)
                .setPositiveButton("Allow") { _, _ ->
                    val settingsIntent = Intent(
                        Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                        Uri.parse("package:$packageName")
                    )
                    startActivity(settingsIntent)
                }
                .show()
        }
    }

    override fun onPause() {
        if (::webView.isInitialized) webView.onPause()
        super.onPause()
    }

    @Deprecated("Deprecated in Android API; retained for compatibility with the app's WebView navigation")
    override fun onBackPressed() {
        if (::webView.isInitialized && webView.canGoBack()) {
            webView.goBack()
        } else {
            super.onBackPressed()
        }
    }

    override fun onDestroy() {
        if (::webView.isInitialized) {
            webView.stopLoading()
            webView.loadUrl("about:blank")
            webView.removeAllViews()
            webView.destroy()
        }
        super.onDestroy()
    }
}
