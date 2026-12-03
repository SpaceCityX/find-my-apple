package com.spacecityx.findmywebview;

import android.annotation.SuppressLint;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.TextUtils;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.KeyCharacterMap;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;
import androidx.appcompat.app.AppCompatActivity;
import org.json.JSONObject;

/**
 * Full-screen in-app Android WebView for Apple iCloud Find My with:
 * - Persistent cookies (keeps Apple 2FA trusted-browser sessions)
 * - Strict Apple/iCloud domain allowlist
 * - Automatic JS credential auto-fill + native Android input-injection fallback toolbar
 */
public class FindMyWebViewActivity extends AppCompatActivity {

    public static final String EXTRA_URL = "extra_url";
    public static final String EXTRA_EMAIL = "extra_email";
    public static final String EXTRA_PASSWORD = "extra_password";
    public static final String RESULT_ACTION = "result_action";

    private static final String DEFAULT_URL = "https://www.icloud.com/find";

    private static final String[] ALLOWED_DOMAINS = new String[] {
        "icloud.com",
        "apple.com",
        "apple-cloudkit.com",
        "icloud-content.com",
        "cdn-apple.com",
        "mzstatic.com",
        "aaplimg.com"
    };

    private WebView webView;
    private ProgressBar progressBar;
    private TextView hostLabel;
    private TextView statusLabel;
    private LinearLayout assistBar;
    private TextView expandPill;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private String savedEmail = "";
    private String savedPassword = "";
    private boolean autoFilledEmail = false;
    private boolean autoFilledPassword = false;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window window = getWindow();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            window.setStatusBarColor(Color.parseColor("#0a0f1e"));
            window.setNavigationBarColor(Color.parseColor("#0a0f1e"));
        }

        Intent intent = getIntent();
        String startUrl = intent.getStringExtra(EXTRA_URL);
        if (startUrl == null || startUrl.trim().isEmpty()) {
            startUrl = DEFAULT_URL;
        }
        String emailExtra = intent.getStringExtra(EXTRA_EMAIL);
        String passwordExtra = intent.getStringExtra(EXTRA_PASSWORD);
        savedEmail = emailExtra == null ? "" : emailExtra;
        savedPassword = passwordExtra == null ? "" : passwordExtra;

        buildLayout();
        configureWebView();

        if (!isAllowedUrl(startUrl)) {
            startUrl = DEFAULT_URL;
        }
        webView.loadUrl(startUrl);
    }

    private void buildLayout() {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setFitsSystemWindows(true);
        root.setBackgroundColor(Color.parseColor("#0a0f1e"));
        root.setLayoutParams(new ViewGroup.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT
        ));

        // Top navigation bar
        LinearLayout topBar = new LinearLayout(this);
        topBar.setOrientation(LinearLayout.HORIZONTAL);
        topBar.setGravity(Gravity.CENTER_VERTICAL);
        topBar.setBackgroundColor(Color.parseColor("#0e1526"));
        topBar.setPadding(dp(12), dp(10), dp(12), dp(10));

        TextView backBtn = createPillButton("‹ Account", "#1b253c", "#e2e8f0");
        backBtn.setOnClickListener(v -> finishWithAction("edit_credentials"));
        topBar.addView(backBtn);

        LinearLayout urlBox = new LinearLayout(this);
        urlBox.setOrientation(LinearLayout.VERTICAL);
        urlBox.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams urlParams = new LinearLayout.LayoutParams(
            0,
            ViewGroup.LayoutParams.WRAP_CONTENT,
            1f
        );
        urlParams.setMargins(dp(10), 0, dp(10), 0);
        urlBox.setLayoutParams(urlParams);

        hostLabel = new TextView(this);
        hostLabel.setText("🔒 icloud.com/find");
        hostLabel.setTextColor(Color.WHITE);
        hostLabel.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        hostLabel.setTypeface(Typeface.DEFAULT_BOLD);
        hostLabel.setSingleLine(true);
        hostLabel.setEllipsize(TextUtils.TruncateAt.END);
        hostLabel.setGravity(Gravity.CENTER);
        urlBox.addView(hostLabel);

        statusLabel = new TextView(this);
        statusLabel.setText(hasCredentials() ? "Auto-fill ready" : "Apple domain guard active");
        statusLabel.setTextColor(Color.parseColor("#4ade80"));
        statusLabel.setTextSize(TypedValue.COMPLEX_UNIT_SP, 10);
        statusLabel.setSingleLine(true);
        statusLabel.setGravity(Gravity.CENTER);
        urlBox.addView(statusLabel);

        topBar.addView(urlBox);

        TextView reloadBtn = createPillButton("↻", "#1b253c", "#cbd5e1");
        reloadBtn.setOnClickListener(v -> {
            autoFilledEmail = false;
            autoFilledPassword = false;
            if (webView != null) {
                webView.reload();
            }
        });
        topBar.addView(reloadBtn);

        root.addView(topBar);

        // Thin loading indicator
        progressBar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progressBar.setMax(100);
        progressBar.setProgress(0);
        progressBar.setLayoutParams(new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            dp(3)
        ));
        progressBar.setVisibility(View.GONE);
        root.addView(progressBar);

        // WebView + floating expand pill container
        FrameLayout webContainer = new FrameLayout(this);
        webContainer.setLayoutParams(new LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            0,
            1f
        ));

        webView = new WebView(this);
        webView.setLayoutParams(new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT
        ));
        webView.setBackgroundColor(Color.parseColor("#0a0f1e"));
        webContainer.addView(webView);

        // Collapsed pill to restore assist bar if user hides it
        expandPill = createPillButton("🔑 Auto-Fill", "#1d4ed8", "#ffffff");
        FrameLayout.LayoutParams pillParams = new FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.WRAP_CONTENT,
            ViewGroup.LayoutParams.WRAP_CONTENT
        );
        pillParams.gravity = Gravity.BOTTOM | Gravity.END;
        pillParams.setMargins(dp(12), dp(12), dp(12), dp(14));
        expandPill.setLayoutParams(pillParams);
        expandPill.setVisibility(View.GONE);
        expandPill.setOnClickListener(v -> {
            expandPill.setVisibility(View.GONE);
            if (assistBar != null) {
                assistBar.setVisibility(View.VISIBLE);
            }
        });
        webContainer.addView(expandPill);

        root.addView(webContainer);

        // Bottom Auto-Fill Assist Bar (only shown when credentials were provided)
        if (hasCredentials()) {
            assistBar = new LinearLayout(this);
            assistBar.setOrientation(LinearLayout.HORIZONTAL);
            assistBar.setGravity(Gravity.CENTER_VERTICAL);
            assistBar.setBackgroundColor(Color.parseColor("#0e1526"));
            assistBar.setPadding(dp(10), dp(8), dp(10), dp(10));

            TextView fillEmailBtn = createPillButton("Fill Apple ID", "#2563eb", "#ffffff");
            LinearLayout.LayoutParams btn1Params = new LinearLayout.LayoutParams(
                0,
                ViewGroup.LayoutParams.WRAP_CONTENT,
                1f
            );
            btn1Params.setMargins(0, 0, dp(6), 0);
            fillEmailBtn.setLayoutParams(btn1Params);
            fillEmailBtn.setOnClickListener(v -> fillField("email", savedEmail));
            assistBar.addView(fillEmailBtn);

            TextView fillPassBtn = createPillButton("Fill Password", "#1e3a5f", "#e2e8f0");
            LinearLayout.LayoutParams btn2Params = new LinearLayout.LayoutParams(
                0,
                ViewGroup.LayoutParams.WRAP_CONTENT,
                1f
            );
            btn2Params.setMargins(0, 0, dp(6), 0);
            fillPassBtn.setLayoutParams(btn2Params);
            fillPassBtn.setOnClickListener(v -> fillField("password", savedPassword));
            assistBar.addView(fillPassBtn);

            TextView hideBtn = createPillButton("Hide", "#182135", "#94a3b8");
            hideBtn.setOnClickListener(v -> {
                assistBar.setVisibility(View.GONE);
                expandPill.setVisibility(View.VISIBLE);
            });
            assistBar.addView(hideBtn);

            root.addView(assistBar);
        }

        setContentView(root);
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void configureWebView() {
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(true);
        settings.setSupportMultipleWindows(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setBuiltInZoomControls(true);
        settings.setDisplayZoomControls(false);

        // Strip Android WebView "; wv" token so iCloud renders its full mobile web experience
        String defaultUa = settings.getUserAgentString();
        if (defaultUa != null) {
            settings.setUserAgentString(defaultUa.replace("; wv", ""));
        }

        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            cookieManager.setAcceptThirdPartyCookies(webView, true);
        }

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                if (progressBar == null) return;
                if (newProgress >= 100) {
                    progressBar.setVisibility(View.GONE);
                } else {
                    progressBar.setVisibility(View.VISIBLE);
                    progressBar.setProgress(newProgress);
                }
            }
        });

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                return handleNavigation(uri == null ? "" : uri.toString());
            }

            @SuppressWarnings("deprecation")
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handleNavigation(url);
            }

            @Override
            public void onPageStarted(WebView view, String url, Bitmap favicon) {
                updateHostDisplay(url);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                updateHostDisplay(url);
                CookieManager.getInstance().flush();
                if (hasCredentials()) {
                    scheduleAutoFillRetries();
                }
            }
        });
    }

    private boolean handleNavigation(String url) {
        if (url == null || url.isEmpty()) {
            return false;
        }
        if (url.startsWith("about:") || url.startsWith("javascript:") || url.startsWith("data:")) {
            return false;
        }
        if (isAllowedUrl(url)) {
            return false;
        }
        Toast.makeText(
            this,
            "Blocked external link by Find My Apple security policy",
            Toast.LENGTH_SHORT
        ).show();
        return true;
    }

    private boolean isAllowedUrl(String url) {
        try {
            Uri uri = Uri.parse(url);
            String scheme = uri.getScheme();
            if (!"https".equalsIgnoreCase(scheme) && !"http".equalsIgnoreCase(scheme)) {
                return false;
            }
            String host = uri.getHost();
            if (host == null) return false;
            String lower = host.toLowerCase();
            for (String allowed : ALLOWED_DOMAINS) {
                if (lower.equals(allowed) || lower.endsWith("." + allowed)) {
                    return true;
                }
            }
            return false;
        } catch (Exception e) {
            return false;
        }
    }

    private void updateHostDisplay(String url) {
        try {
            Uri uri = Uri.parse(url);
            String host = uri.getHost();
            String path = uri.getPath();
            if (host != null && !host.isEmpty()) {
                String label = host.replace("www.", "");
                if (path != null && path.startsWith("/find")) {
                    label += "/find";
                }
                hostLabel.setText("🔒 " + label);
            }
        } catch (Exception ignored) {}
    }

    private void scheduleAutoFillRetries() {
        int[] delays = new int[] { 700, 1800, 3200 };
        for (int delay : delays) {
            handler.postDelayed(() -> {
                if (!isFinishing() && webView != null) {
                    attemptAutoFillJs(false);
                }
            }, delay);
        }
    }

    /**
     * Attempts DOM-level autofill for same-origin Apple sign-in inputs.
     * Returns whether an input was matched and populated via JS.
     */
    private void attemptAutoFillJs(boolean forceBoth) {
        if (webView == null || !hasCredentials()) return;
        String emailJson = JSONObject.quote(savedEmail);
        String passJson = JSONObject.quote(savedPassword);

        String script = "(function(){"
            + "function setVal(el,val){"
            + "  if(!el||!val)return false;"
            + "  var desc=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value');"
            + "  if(desc&&desc.set){desc.set.call(el,val);}else{el.value=val;}"
            + "  el.focus();"
            + "  el.dispatchEvent(new Event('input',{bubbles:true}));"
            + "  el.dispatchEvent(new Event('change',{bubbles:true}));"
            + "  return true;"
            + "}"
            + "var filled=[];"
            + "var emailEl=document.querySelector('#account_name_text_field, input[name=\"accountName\"], input[type=\"email\"], input[autocomplete=\"username\"]');"
            + "if(emailEl&&(" + (forceBoth || !autoFilledEmail ? "true" : "false") + "||!emailEl.value)){"
            + "  if(setVal(emailEl," + emailJson + "))filled.push('email');"
            + "}"
            + "var passEl=document.querySelector('#password_text_field, input[type=\"password\"], input[autocomplete=\"current-password\"]');"
            + "if(passEl&&(" + (forceBoth || !autoFilledPassword ? "true" : "false") + "||!passEl.value)){"
            + "  if(setVal(passEl," + passJson + "))filled.push('password');"
            + "}"
            + "return filled.join(',');"
            + "})();";

        webView.evaluateJavascript(script, result -> {
            if (result == null) return;
            if (result.contains("email")) {
                autoFilledEmail = true;
                statusLabel.setText("Apple ID auto-filled");
            }
            if (result.contains("password")) {
                autoFilledPassword = true;
                statusLabel.setText("Password auto-filled — enter 2FA if prompted");
            }
        });
    }

    /**
     * One-tap toolbar fill: tries DOM JS injection first, and if Apple's login is inside
     * a cross-origin idmsa.apple.com iframe, injects directly into the focused WebView input
     * via native Android input/clipboard dispatch.
     */
    private void fillField(String fieldType, String value) {
        if (value == null || value.isEmpty() || webView == null) {
            Toast.makeText(this, "No saved " + fieldType + " to fill", Toast.LENGTH_SHORT).show();
            return;
        }

        String selector = "email".equals(fieldType)
            ? "#account_name_text_field, input[name=\"accountName\"], input[type=\"email\"], input[autocomplete=\"username\"]"
            : "#password_text_field, input[type=\"password\"], input[autocomplete=\"current-password\"]";

        String script = "(function(){"
            + "var el=document.querySelector(" + JSONObject.quote(selector) + ");"
            + "if(!el)return 'NO_MATCH';"
            + "var desc=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value');"
            + "if(desc&&desc.set){desc.set.call(el," + JSONObject.quote(value) + ");}else{el.value=" + JSONObject.quote(value) + ";}"
            + "el.focus();"
            + "el.dispatchEvent(new Event('input',{bubbles:true}));"
            + "el.dispatchEvent(new Event('change',{bubbles:true}));"
            + "return 'FILLED';"
            + "})();";

        webView.evaluateJavascript(script, result -> {
            if (result != null && result.contains("FILLED")) {
                statusLabel.setText("email".equals(fieldType) ? "Apple ID filled" : "Password filled");
                return;
            }
            // Fallback for cross-origin Apple auth iframe:
            // Type directly into the currently focused WebView input using Android KeyCharacterMap
            // and also copy to clipboard for one-tap paste if the field wasn't focused yet.
            injectIntoFocusedWebViewField(fieldType, value);
        });
    }

    private void injectIntoFocusedWebViewField(String fieldType, String value) {
        try {
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            if (cm != null) {
                cm.setPrimaryClip(ClipData.newPlainText(fieldType, value));
            }

            webView.requestFocus();
            KeyCharacterMap kcm = KeyCharacterMap.load(KeyCharacterMap.VIRTUAL_KEYBOARD);
            KeyEvent[] events = kcm.getEvents(value.toCharArray());
            if (events != null && events.length > 0) {
                for (KeyEvent event : events) {
                    webView.dispatchKeyEvent(event);
                }
                statusLabel.setText(
                    "email".equals(fieldType)
                        ? "Apple ID typed (also copied)"
                        : "Password typed (also copied)"
                );
            } else {
                // Fallback to Ctrl+V paste for non-ASCII characters
                long now = android.os.SystemClock.uptimeMillis();
                webView.dispatchKeyEvent(new KeyEvent(now, now, KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_V, 0, KeyEvent.META_CTRL_ON));
                webView.dispatchKeyEvent(new KeyEvent(now, now, KeyEvent.ACTION_UP, KeyEvent.KEYCODE_V, 0, KeyEvent.META_CTRL_ON));
                statusLabel.setText(
                    "email".equals(fieldType)
                        ? "Apple ID pasted (also copied)"
                        : "Password pasted (also copied)"
                );
            }
        } catch (Exception e) {
            Toast.makeText(
                this,
                "Tap the Apple input field, then paste (" + fieldType + " copied)",
                Toast.LENGTH_SHORT
            ).show();
        }
    }

    private boolean hasCredentials() {
        return !savedEmail.isEmpty() || !savedPassword.isEmpty();
    }

    private TextView createPillButton(String text, String bgHex, String textHex) {
        TextView btn = new TextView(this);
        btn.setText(text);
        btn.setTextColor(Color.parseColor(textHex));
        btn.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        btn.setTypeface(Typeface.DEFAULT_BOLD);
        btn.setGravity(Gravity.CENTER);
        btn.setPadding(dp(12), dp(8), dp(12), dp(8));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.parseColor(bgHex));
        bg.setCornerRadius(dp(10));
        btn.setBackground(bg);
        return btn;
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private void finishWithAction(String action) {
        Intent data = new Intent();
        data.putExtra(RESULT_ACTION, action);
        setResult(RESULT_OK, data);
        finish();
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            finishWithAction("done");
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        CookieManager.getInstance().flush();
    }

    @Override
    protected void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        savedEmail = "";
        savedPassword = "";
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
