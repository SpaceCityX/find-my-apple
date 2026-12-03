package com.spacecityx.findmywebview;

import android.content.Intent;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "FindMyWebView")
public class FindMyWebViewPlugin extends Plugin {

    @PluginMethod
    public void open(PluginCall call) {
        String url = call.getString("url", "https://www.icloud.com/find");
        String email = call.getString("email", "");
        String password = call.getString("password", "");

        Intent intent = new Intent(getContext(), FindMyWebViewActivity.class);
        intent.putExtra(FindMyWebViewActivity.EXTRA_URL, url);
        intent.putExtra(FindMyWebViewActivity.EXTRA_EMAIL, email);
        intent.putExtra(FindMyWebViewActivity.EXTRA_PASSWORD, password);

        startActivityForResult(call, intent, "onWebViewClosed");
    }

    @ActivityCallback
    private void onWebViewClosed(PluginCall call, ActivityResult result) {
        if (call == null) {
            return;
        }
        String action = "done";
        if (result != null && result.getData() != null) {
            String extra = result.getData().getStringExtra(FindMyWebViewActivity.RESULT_ACTION);
            if (extra != null && !extra.isEmpty()) {
                action = extra;
            }
        }
        JSObject ret = new JSObject();
        ret.put("closed", true);
        ret.put("action", action);
        call.resolve(ret);
    }

    @PluginMethod
    public void saveCredentials(PluginCall call) {
        String email = call.getString("email", "");
        String password = call.getString("password", "");
        boolean autoLaunch = Boolean.TRUE.equals(call.getBoolean("autoLaunch", false));

        SecureCredentialStore.save(getContext(), email, password, autoLaunch);
        call.resolve();
    }

    @PluginMethod
    public void loadCredentials(PluginCall call) {
        SecureCredentialStore.StoredCredentials creds = SecureCredentialStore.load(getContext());
        JSObject ret = new JSObject();
        ret.put("email", creds.email);
        ret.put("password", creds.password);
        ret.put("autoLaunch", creds.autoLaunch);
        ret.put("hasSaved", creds.hasSaved);
        call.resolve(ret);
    }

    @PluginMethod
    public void clearCredentials(PluginCall call) {
        SecureCredentialStore.clear(getContext());
        call.resolve();
    }
}
