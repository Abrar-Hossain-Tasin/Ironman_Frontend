package com.ironmanlaundry.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;

import com.ironmanlaundry.app.PlacesToSend.Place;
import com.ironmanlaundry.app.PlacesToSend.Then;
import java.util.Locale;
import org.junit.Test;

public class PlacesToSendTest {

    private final PlacesToSend places = new PlacesToSend();

    private static Place place(double latitude, Float accuracy, long at) {
        return new Place(latitude, 90.41, accuracy, at, false);
    }

    @Test
    public void theNewestPlaceGoesOutEveryTenSeconds() {
        assertNull(places.next(0));
        places.found(place(23.71, 8f, 0));
        assertEquals(23.71, places.next(0).latitude(), 0);
        places.found(place(23.72, 12f, 5_000));
        assertNull(places.next(5_000));
        places.found(place(23.73, 9f, 10_000));
        assertEquals(23.73, places.next(10_000).latitude(), 0);
    }

    @Test
    public void aRoughGuessDoesNotMakeThePinJump() {
        places.found(place(23.71, 8f, 0));
        places.found(place(23.99, 900f, 5_000));
        places.found(place(23.99, null, 6_000));
        assertEquals(23.71, places.next(6_000).latitude(), 0);
        places.found(place(23.98, 900f, 21_000)); // in a house for longer: better than nothing
        assertEquals(23.98, places.next(21_000).latitude(), 0);
        places.found(place(23.97, 1_500f, 15_000)); // arrives late
        assertEquals(23.98, places.next(31_000).latitude(), 0);
    }

    @Test
    public void anOldPlaceIsNotSentAsIfItWereNew() {
        places.found(place(23.71, 8f, 0));
        assertNotNull(places.next(PlacesToSend.TOO_OLD));
        assertNull(places.next(PlacesToSend.TOO_OLD + PlacesToSend.EVERY));
    }

    @Test
    public void withoutInternetItTriesSoonAgain() {
        places.found(place(23.71, 8f, 0));
        for (int status : new int[] { 0, 502 }) {
            long now = status * 40L;
            places.found(place(23.71, 8f, now));
            assertNotNull(places.next(now));
            assertEquals(Then.AGAIN, places.answered(status, now + 1_000));
            assertNull(places.next(now + 3_999));
            assertNotNull(places.next(now + 4_000));
        }
    }

    @Test
    public void onTheWayToNobodyItSavesTheBattery() {
        places.hurry(false);
        places.found(place(23.71, 8f, 0));
        assertNotNull(places.next(0));
        assertNull(places.next(PlacesToSend.EVERY));
        assertNotNull(places.next(PlacesToSend.SLOWLY));
        places.answered(0, PlacesToSend.SLOWLY);
        assertNull(places.next(PlacesToSend.SLOWLY + PlacesToSend.AGAIN_AFTER));
        places.hurry(true); // he taps "I am on my way"
        assertNotNull(places.next(PlacesToSend.SLOWLY + 1));
    }

    @Test
    public void aMadeUpPlaceSaysSo() {
        assertEquals("{\"latitude\":23.71,\"longitude\":90.41,\"fake\":true}", new Place(23.71, 90.41, null, 0, true).json());
    }

    @Test
    public void onlyTheShopEndsIt() {
        assertEquals(Then.STOP, places.answered(401, 0));
        assertEquals(Then.ARRIVED, places.answered(204, 0));
        // A Wi-Fi with a page of its own, a busy or an older backend
        for (int status : new int[] { 302, 400, 404, 429, 500 }) assertEquals(Then.AGAIN, places.answered(status, 0));
    }

    @Test
    public void aPhoneInBanglaWritesTheSameNumbers() {
        Locale before = Locale.getDefault();
        try {
            Locale.setDefault(Locale.forLanguageTag("bn-BD-u-nu-beng"));
            assertEquals("{\"latitude\":23.71,\"longitude\":90.41,\"accuracy\":8.5}", place(23.71, 8.5f, 0).json());
            assertEquals("{\"latitude\":23.71,\"longitude\":90.41}", place(23.71, null, 0).json());
        } finally {
            Locale.setDefault(before);
        }
    }
}
