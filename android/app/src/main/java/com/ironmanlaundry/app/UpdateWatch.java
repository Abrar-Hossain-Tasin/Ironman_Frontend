package com.ironmanlaundry.app;

import android.Manifest;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import androidx.core.app.NotificationChannelCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.Logger;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.TimeUnit;

/**
 * Looks once a day whether a newer app lies on the website, also when the app is closed, and says so once for each version.
 * Android chooses the moment, and a phone that saves its battery can take longer. No Firebase is needed for it.
 */
public class UpdateWatch extends JobService {

    static final String FILE = "file", PAGE = "page", VERSION = "version", TITLE = "title", TEXT = "text", CHANNEL_NAME = "channel";
    private static final String TOLD = "told";
    private static final String CHANNEL = "updates";
    private static final int ID = 7001;
    private static final int LONGEST_ANSWER = 2000;

    static SharedPreferences kept(Context context) {
        return context.getSharedPreferences("update-watch", Context.MODE_PRIVATE);
    }

    static void begin(Context context) {
        // This version is open now, so what was said about it is over
        NotificationManagerCompat.from(context).cancel(ID);
        JobScheduler jobs = context.getSystemService(JobScheduler.class);
        // Made anew at every start the day would never be over
        if (jobs.getPendingJob(ID) != null) return;
        jobs.schedule(
            new JobInfo.Builder(ID, new ComponentName(context, UpdateWatch.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPeriodic(TimeUnit.DAYS.toMillis(1))
                .setPersisted(true)
                .build()
        );
    }

    @Override
    public boolean onStartJob(JobParameters job) {
        new Thread(() -> {
            try {
                look();
            } catch (IOException | RuntimeException failed) { // tomorrow again
                Logger.error("Could not look for a new version", failed);
            }
            jobFinished(job, false);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters job) {
        return false;
    }

    private void look() throws IOException {
        SharedPreferences kept = kept(this);
        String file = kept.getString(FILE, null), mine = kept.getString(VERSION, null);
        if (file == null || mine == null) return;
        String newest = Release.versionIn(read(file));
        if (newest == null || !Release.isNewer(newest, mine) || newest.equals(kept.getString(TOLD, null))) return;
        if (tell(kept)) kept.edit().putString(TOLD, newest).apply();
    }

    private static String read(String address) throws IOException {
        HttpURLConnection line = (HttpURLConnection) new URL(address).openConnection();
        try {
            line.setConnectTimeout(15_000);
            line.setReadTimeout(15_000);
            line.setUseCaches(false);
            if (line.getResponseCode() != 200) return "";
            byte[] answer = new byte[LONGEST_ANSWER];
            int length = 0;
            try (InputStream in = line.getInputStream()) {
                for (int more; length < answer.length && (more = in.read(answer, length, answer.length - length)) > 0; ) length += more;
            }
            return new String(answer, 0, length, StandardCharsets.UTF_8);
        } finally {
            line.disconnect();
        }
    }

    /** False, if the person does not want notifications. The app says it itself when it is opened. */
    private boolean tell(SharedPreferences words) {
        NotificationManagerCompat notifications = NotificationManagerCompat.from(this);
        boolean mayTell = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU
            || ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
        if (!mayTell || !notifications.areNotificationsEnabled()) return false;
        notifications.createNotificationChannel(
            new NotificationChannelCompat.Builder(CHANNEL, NotificationManagerCompat.IMPORTANCE_DEFAULT).setName(words.getString(CHANNEL_NAME, "New versions of the app")).build()
        );
        String text = words.getString(TEXT, "");
        Intent page = new Intent(Intent.ACTION_VIEW, Uri.parse(words.getString(PAGE, ""))).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        notifications.notify(
            ID,
            new NotificationCompat.Builder(this, CHANNEL)
                .setSmallIcon(R.drawable.ic_update)
                .setColor(ContextCompat.getColor(this, R.color.brand))
                .setContentTitle(words.getString(TITLE, ""))
                .setContentText(text)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(text))
                .setContentIntent(PendingIntent.getActivity(this, ID, page, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT))
                .setAutoCancel(true)
                .build()
        );
        return true;
    }
}
