package com.ironmanlaundry.app;

import com.ironmanlaundry.app.PlacesToSend.Place;
import java.util.ArrayDeque;
import java.util.Deque;

/** Where he was while there was no internet, so that nobody thinks he has switched it off. It only calculates. Times are in milliseconds. */
final class KeptPlaces {
    static final long ONE_A_MINUTE = 60_000;
    /** More than eight hours, and as many as the shop takes at once. */
    static final int MOST = 500;

    private final Deque<Place> kept = new ArrayDeque<>();

    void keep(Place place) {
        if (!kept.isEmpty() && place.at() - kept.getLast().at() < ONE_A_MINUTE) return;
        if (kept.size() == MOST) kept.removeFirst();
        kept.addLast(place);
    }

    boolean isEmpty() {
        return kept.isEmpty();
    }

    void clear() {
        kept.clear();
    }

    /** How long ago, and not when: the clock of the phone can be set. */
    String json(long now) {
        StringBuilder all = new StringBuilder("{\"places\":[");
        for (Place place : kept) {
            if (all.charAt(all.length() - 1) == '}') all.append(',');
            all.append("{\"latitude\":").append(place.latitude()).append(",\"longitude\":").append(place.longitude());
            if (place.accuracy() != null) all.append(",\"accuracy\":").append(place.accuracy());
            all.append(",\"secondsAgo\":").append(Math.max(0, (now - place.at()) / 1000)).append('}');
        }
        return all.append("]}").toString();
    }
}
