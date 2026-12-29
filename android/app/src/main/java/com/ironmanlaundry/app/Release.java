package com.ironmanlaundry.app;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** The version of the app that lies on the website, in ironman.json. The pages read it too, see lib/app-release.ts. */
final class Release {

    private static final Pattern VERSION = Pattern.compile("\"version\"\\s*:\\s*\"(\\d{1,4}\\.\\d{1,4}\\.\\d{1,4})\"");

    private Release() {}

    /** Null, if the answer is something else, for example the sign-in page of a public Wi-Fi. */
    static String versionIn(String answer) {
        Matcher found = VERSION.matcher(answer);
        return found.find() ? found.group(1) : null;
    }

    /** By numbers: 0.10.0 is newer than 0.9.0. */
    static boolean isNewer(String one, String than) {
        String[] a = one.split("\\."), b = than.split("\\.");
        for (int i = 0; i < 3; i++) {
            int difference = Integer.parseInt(a[i]) - Integer.parseInt(b[i]);
            if (difference != 0) return difference > 0;
        }
        return false;
    }
}
