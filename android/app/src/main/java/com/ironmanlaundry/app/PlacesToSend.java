package com.ironmanlaundry.app;

/** Which place the shop is told, and when. It only calculates, so it is tested without a phone. Times are in milliseconds. */
final class PlacesToSend {
    static final long EVERY = 9_000;
    /** While he is on the way to nobody. It saves the battery. */
    static final long SLOWLY = 28_000;
    static final long AGAIN_AFTER = 3_000;
    /** An older one would show him where he is not any more. */
    static final long TOO_OLD = 30_000;
    /** A worse place is better than none for so long. */
    private static final long KEEP_THE_BETTER = 20_000;
    private static final float GOOD_ENOUGH = 50;

    /**
     * @param accuracy in metres, null if the phone does not know it
     * @param isFake   another app makes it up
     */
    record Place(double latitude, double longitude, Float accuracy, long at, boolean isFake) {
        /** Written by hand, because a phone set to Bangla would format the numbers with Bangla digits. */
        String json() {
            return "{\"latitude\":" + latitude + ",\"longitude\":" + longitude + (accuracy == null ? "" : ",\"accuracy\":" + accuracy) + (isFake ? ",\"fake\":true" : "") + "}";
        }
    }

    enum Then {
        ARRIVED,
        AGAIN,
        /** The shop says that the way is over: he is there, somebody else goes, or he has signed out. */
        STOP
    }

    private Place place;
    private long nextAt;
    private long every = EVERY;

    /** Fast on the way to a customer, who looks at the map. */
    void hurry(boolean isFast) {
        every = isFast ? EVERY : SLOWLY;
        if (isFast) nextAt = 0;
    }

    /** Satellites and Wi-Fi both report. A rough guess must not make the pin jump while a good place is fresh. */
    void found(Place other) {
        if (place != null && other.at() < place.at()) return;
        boolean isGood = other.accuracy() != null && other.accuracy() <= GOOD_ENOUGH;
        boolean isBetter = place == null || (place.accuracy() == null ? other.accuracy() != null : other.accuracy() != null && other.accuracy() <= place.accuracy());
        if (isGood || isBetter || other.at() - place.at() > KEEP_THE_BETTER) place = other;
    }

    /** Null: nothing now. */
    Place next(long now) {
        if (place == null || now < nextAt || now - place.at() > TOO_OLD + every - EVERY) return null;
        nextAt = now + every;
        return place;
    }

    /** @param status the number of the answer, 0 if there was none */
    Then answered(int status, long now) {
        if (status == 401) return Then.STOP;
        if (status >= 200 && status < 300) return Then.ARRIVED;
        // What it refuses as wrong would be wrong again. The next place comes at its usual time
        if (status == 0 || status >= 500) nextAt = now + (every == EVERY ? AGAIN_AFTER : every);
        return Then.AGAIN;
    }
}
