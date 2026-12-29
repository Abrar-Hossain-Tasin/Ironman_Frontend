package com.ironmanlaundry.app;

import android.Manifest;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Logger;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.ironmanlaundry.app.OnTheWayService.Sharing;
import java.util.Locale;

/** What the pages can ask of {@link OnTheWayService}. Their side is lib/on-the-way.ts. */
@CapacitorPlugin(
    name = "OnTheWay",
    permissions = {
        @Permission(alias = OnTheWayPlugin.LOCATION, strings = { Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.ACCESS_FINE_LOCATION }),
        @Permission(alias = OnTheWayPlugin.NOTIFICATIONS, strings = { Manifest.permission.POST_NOTIFICATIONS })
    }
)
public class OnTheWayPlugin extends Plugin {

    static final String LOCATION = "location";
    static final String NOTIFICATIONS = "notifications";

    @Override
    public void load() {
        OnTheWayService.watch((order, sharing) -> notifyListeners("changed", now(order, sharing)));
    }

    @Override
    protected void handleOnDestroy() {
        OnTheWayService.watch(null);
    }

    /** The answer comes when the person has said yes or no. With "ask" false nobody is asked. */
    @PluginMethod
    public void begin(PluginCall call) {
        if (OnTheWayService.mayLook(getContext()) || !call.getBoolean("ask", false)) askForNotification(call);
        else requestPermissionForAlias(LOCATION, call, "locationAnswered");
    }

    @PermissionCallback
    private void locationAnswered(PluginCall call) {
        askForNotification(call);
    }

    /** Without it everything works too, only the note that he is being followed is harder to find. */
    private void askForNotification(PluginCall call) {
        boolean canAsk = Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && getPermissionState(NOTIFICATIONS) == PermissionState.PROMPT;
        if (canAsk && call.getBoolean("ask", false) && OnTheWayService.mayLook(getContext())) requestPermissionForAlias(NOTIFICATIONS, call, "notificationAnswered");
        else start(call);
    }

    @PermissionCallback
    private void notificationAnswered(PluginCall call) {
        start(call);
    }

    private void start(PluginCall call) {
        String order = call.getString("order");
        if (order == null) {
            call.reject("No order");
            return;
        }
        getActivity().runOnUiThread(() -> {
            if (!OnTheWayService.mayLook(getContext())) {
                call.resolve(now(order, Sharing.BLOCKED));
                return;
            }
            try {
                OnTheWayService.begin(getContext(), order, call.getInt("minutes"), call.getString("title"), call.getString("text"), call.getString("channel"));
                call.resolve(now(order, OnTheWayService.isLocationOn(getContext()) ? OnTheWayService.sharing() : Sharing.BLOCKED));
            } catch (IllegalStateException refused) { // the app is not on the screen any more
                Logger.error("The place cannot be shared", refused);
                OnTheWayService.end();
                call.resolve(now(order, Sharing.BLOCKED));
            }
        });
    }

    @PluginMethod
    public void takeKey(PluginCall call) {
        String order = call.getString("order");
        String url = call.getString("url");
        String key = call.getString("key");
        if (order == null || url == null || key == null) {
            call.reject("Something is missing");
            return;
        }
        getActivity().runOnUiThread(() -> call.resolve(new JSObject().put("taken", OnTheWayService.take(order, new OnTheWayService.Key(url, key)))));
    }

    @PluginMethod
    public void hurry(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            OnTheWayService.hurry(call.getBoolean("fast", false));
            call.resolve();
        });
    }

    @PluginMethod
    public void end(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            OnTheWayService.end();
            call.resolve();
        });
    }

    @PluginMethod
    public void now(PluginCall call) {
        getActivity().runOnUiThread(() -> call.resolve(now(OnTheWayService.order(), OnTheWayService.sharing()).put("hasKey", OnTheWayService.hasKey()).put("isAllowed", OnTheWayService.mayLook(getContext()))));
    }

    /** Android asks only twice. After that he has to find it himself, and this is the shortest way. */
    @PluginMethod
    public void openSettings(PluginCall call) {
        boolean isAllowed = OnTheWayService.mayLook(getContext());
        getActivity().startActivity(
            isAllowed
                ? new Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS)
                : new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getContext().getPackageName(), null))
        );
        call.resolve();
    }

    private static JSObject now(String order, Sharing sharing) {
        return new JSObject().put("order", order).put("sharing", sharing.name().toLowerCase(Locale.ROOT));
    }
}
