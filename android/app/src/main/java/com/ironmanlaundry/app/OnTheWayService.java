package com.ironmanlaundry.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.location.LocationManager;
import android.os.Build;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import androidx.annotation.NonNull;
import androidx.core.app.NotificationChannelCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;
import androidx.core.location.LocationListenerCompat;
import androidx.core.location.LocationManagerCompat;
import androidx.core.location.LocationRequestCompat;
import com.getcapacitor.Logger;
import java.io.IOException;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.List;

/**
 * Goes on while the phone is in the pocket or shows another app: tells the shop where the delivery man is, from "I am on my
 * way" until he is there. Android shows a notification all the time, and it can only begin while the app is on the screen.
 *
 * It begins with the tap. The key of the shop comes afterwards, because without internet that can take a while, and by then
 * he may already look at a map.
 */
public class OnTheWayService extends Service implements LocationListenerCompat {

    /** What the page shows. OFF also means: no place has reached the shop yet. */
    enum Sharing {
        OFF,
        ON,
        BLOCKED
    }

    interface Watcher {
        void changed(String order, Sharing sharing);
    }

    record Key(String url, String key) {}

    private static final String ORDER = "order";
    private static final String TITLE = "title";
    private static final String TEXT = "text";
    private static final String CHANNEL_NAME = "channel";
    private static final String CHANNEL = "on-the-way";
    private static final int NOTIFICATION = 1;
    private static final long LOOK_EVERY = 5_000;
    /** If nobody ever says that the visit is over. The key of the shop is good for the same time. */
    private static final long LONGEST_WAY = 3 * 60 * 60 * 1000L;
    private static final int PATIENCE = 10_000;

    /** All of these are only changed on the main thread. */
    private static volatile String wanted;
    private static volatile Key key;
    private static volatile Sharing sharing = Sharing.OFF;
    private static OnTheWayService running;
    private static Watcher watcher;

    private final Handler main = new Handler(Looper.getMainLooper());
    private final Runnable tooLong = OnTheWayService::end;
    private HandlerThread thread;
    /** Everything about places and the internet happens one after the other in here. */
    private Handler work;
    private LocationManager locations;
    private PowerManager.WakeLock awake;
    private PlacesToSend places = new PlacesToSend();

    // ---- For the plugin, on the main thread

    static void begin(Context context, String order, String title, String text, String channel) {
        if (!order.equals(wanted)) sharing = Sharing.OFF;
        wanted = order;
        key = null;
        ContextCompat.startForegroundService(
            context,
            new Intent(context, OnTheWayService.class).putExtra(ORDER, order).putExtra(TITLE, title).putExtra(TEXT, text).putExtra(CHANNEL_NAME, channel)
        );
    }

    static void end() {
        wanted = null;
        key = null;
        show(Sharing.OFF);
        // Not before it stands in front: Android ends an app that was promised a notification and gets none
        if (running != null) running.stopSelf();
    }

    /** False: this way is over, or has never begun. */
    static boolean take(String order, Key brought) {
        if (!order.equals(wanted)) return false;
        key = brought;
        if (running != null) running.work.post(running::send);
        return true;
    }

    static String order() {
        return wanted;
    }

    static boolean hasKey() {
        return key != null;
    }

    static Sharing sharing() {
        return sharing;
    }

    static void watch(Watcher other) {
        watcher = other;
    }

    static boolean mayLook(Context context) {
        return ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    static boolean isLocationOn(Context context) {
        return LocationManagerCompat.isLocationEnabled(context.getSystemService(LocationManager.class));
    }

    private static void show(Sharing now) {
        if (sharing == now) return;
        sharing = now;
        if (watcher != null) watcher.changed(wanted, now);
    }

    // ---- The service

    private static final Object AGAIN = new Object();

    @Override
    public void onCreate() {
        super.onCreate();
        locations = getSystemService(LocationManager.class);
        awake = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "ironman:on-the-way");
        awake.setReferenceCounted(false);
        thread = new HandlerThread("on-the-way");
        thread.start();
        work = new Handler(thread.getLooper());
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        // Without an order Android has started it by itself, and then it may not see the place
        if (intent == null || !standInFront(intent)) {
            show(Sharing.BLOCKED);
            wanted = null;
            key = null;
            stopSelf();
            return START_NOT_STICKY;
        }
        String order = intent.getStringExtra(ORDER);
        if (order == null || !order.equals(wanted)) { // taken back before it began
            if (wanted == null) stopSelf();
            return START_NOT_STICKY;
        }
        boolean isLooking = running == this;
        running = this;
        work.post(() -> places = new PlacesToSend());
        main.removeCallbacks(tooLong);
        main.postDelayed(tooLong, LONGEST_WAY);
        if (!isLooking) look();
        if (!isLocationOn(this)) show(Sharing.BLOCKED);
        return START_NOT_STICKY;
    }

    private boolean standInFront(Intent intent) {
        try {
            ServiceCompat.startForeground(
                this,
                NOTIFICATION,
                notification(intent),
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q ? ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION : 0
            );
            return true;
        } catch (SecurityException | IllegalStateException refused) { // not allowed, or the app is not on the screen any more
            Logger.error("The place cannot be shared", refused);
            return false;
        }
    }

    private Notification notification(Intent intent) {
        String name = intent.getStringExtra(CHANNEL_NAME);
        NotificationManagerCompat.from(this).createNotificationChannel(
            new NotificationChannelCompat.Builder(CHANNEL, NotificationManagerCompat.IMPORTANCE_LOW).setName(name == null ? "On the way" : name).setShowBadge(false).build()
        );
        String text = intent.getStringExtra(TEXT);
        // The same as a tap on the icon: the app comes back as he left it
        Intent open = new Intent(this, MainActivity.class).setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return new NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.ic_on_the_way)
            .setColor(ContextCompat.getColor(this, R.color.brand))
            .setContentTitle(intent.getStringExtra(TITLE))
            .setContentText(text)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(text))
            .setContentIntent(PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_IMMUTABLE))
            .setCategory(NotificationCompat.CATEGORY_NAVIGATION)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .setOngoing(true)
            .setSilent(true)
            .build();
    }

    @SuppressLint("MissingPermission") // whoever has no permission does not come to stand in front
    private void look() {
        LocationRequestCompat request = new LocationRequestCompat.Builder(LOOK_EVERY).setQuality(LocationRequestCompat.QUALITY_HIGH_ACCURACY).build();
        List<String> all = locations.getAllProviders();
        boolean isFused = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && all.contains(LocationManager.FUSED_PROVIDER);
        // Satellites and Wi-Fi, together if the phone can put them together itself
        for (String provider : isFused ? List.of(LocationManager.FUSED_PROVIDER) : List.of(LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER)) {
            if (all.contains(provider)) LocationManagerCompat.requestLocationUpdates(locations, provider, request, this, thread.getLooper());
        }
    }

    @Override
    public void onLocationChanged(@NonNull Location found) {
        places.found(
            new PlacesToSend.Place(found.getLatitude(), found.getLongitude(), found.hasAccuracy() ? found.getAccuracy() : null, found.getElapsedRealtimeNanos() / 1_000_000)
        );
        send();
    }

    @Override
    public void onProviderDisabled(@NonNull String provider) {
        if (!isLocationOn(this)) tell(Sharing.BLOCKED);
    }

    @Override
    public void onProviderEnabled(@NonNull String provider) {
        if (sharing == Sharing.BLOCKED) tell(Sharing.OFF); // until the first place has arrived
    }

    private void send() {
        Key mine = key;
        PlacesToSend.Place place = mine == null ? null : places.next(SystemClock.elapsedRealtime());
        if (place == null) return;
        awake.acquire(3L * PATIENCE);
        try {
            int status = post(mine, place.json());
            PlacesToSend.Then then = places.answered(status, SystemClock.elapsedRealtime());
            if (mine != key) return; // he goes to somebody else meanwhile
            if (then == PlacesToSend.Then.ARRIVED) tell(Sharing.ON);
            if (then == PlacesToSend.Then.STOP) {
                main.post(() -> {
                    if (mine == key) end();
                });
            }
            if (then == PlacesToSend.Then.AGAIN) {
                work.removeCallbacksAndMessages(AGAIN);
                work.postAtTime(this::send, AGAIN, SystemClock.uptimeMillis() + PlacesToSend.AGAIN_AFTER + 100);
            }
        } finally {
            awake.release();
        }
    }

    /** @return the number of the answer, 0 if there was none */
    private static int post(Key key, String body) {
        HttpURLConnection connection = null;
        try {
            connection = (HttpURLConnection) new URL(key.url()).openConnection();
            connection.setRequestMethod("POST");
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(PATIENCE);
            connection.setReadTimeout(PATIENCE);
            connection.setRequestProperty("Authorization", "Bearer " + key.key());
            connection.setRequestProperty("Content-Type", "application/json");
            connection.setDoOutput(true);
            byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
            connection.setFixedLengthStreamingMode(bytes.length);
            try (OutputStream out = connection.getOutputStream()) {
                out.write(bytes);
            }
            return connection.getResponseCode();
        } catch (IOException noInternet) {
            return 0;
        } finally {
            if (connection != null) connection.disconnect();
        }
    }

    /** From the thread of the work. */
    private void tell(Sharing now) {
        main.post(() -> {
            if (running == this && wanted != null) show(now);
        });
    }

    @Override
    public void onDestroy() {
        if (running == this) running = null;
        main.removeCallbacks(tooLong);
        locations.removeUpdates(this);
        thread.quitSafely();
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
