package com.ironmanlaundry.app;

import android.Manifest;
import android.content.SharedPreferences;
import android.os.Build;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/** What the pages can ask of {@link UpdateWatch}. Their side is lib/update-watch.ts. */
@CapacitorPlugin(name = "UpdateWatch", permissions = { @Permission(alias = UpdateWatchPlugin.NOTIFICATIONS, strings = { Manifest.permission.POST_NOTIFICATIONS }) })
public class UpdateWatchPlugin extends Plugin {

    static final String NOTIFICATIONS = "notifications";

    /** At every start, because the language can be another one now. */
    @PluginMethod
    public void watch(PluginCall call) {
        SharedPreferences.Editor kept = UpdateWatch.kept(getContext()).edit();
        for (String name : new String[] { UpdateWatch.FILE, UpdateWatch.PAGE, UpdateWatch.VERSION, UpdateWatch.TITLE, UpdateWatch.TEXT, UpdateWatch.CHANNEL_NAME }) {
            String value = call.getString(name);
            if (value == null) {
                call.reject("Something is missing: " + name);
                return;
            }
            kept.putString(name, value);
        }
        kept.apply();
        UpdateWatch.begin(getContext());
        boolean canAsk = Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && getPermissionState(NOTIFICATIONS) == PermissionState.PROMPT;
        if (canAsk) requestPermissionForAlias(NOTIFICATIONS, call, "answered");
        else call.resolve();
    }

    /** Whoever says no still sees it when the app is opened. */
    @PermissionCallback
    private void answered(PluginCall call) {
        call.resolve();
    }
}
