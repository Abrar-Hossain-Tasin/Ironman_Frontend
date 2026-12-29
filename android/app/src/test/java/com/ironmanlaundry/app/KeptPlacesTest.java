package com.ironmanlaundry.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import com.ironmanlaundry.app.PlacesToSend.Place;
import org.junit.Test;

public class KeptPlacesTest {

    private final KeptPlaces kept = new KeptPlaces();

    @Test
    public void oneAMinuteWithItsAge() {
        assertTrue(kept.isEmpty());
        kept.keep(new Place(23.71, 90.41, 8f, 0, false));
        kept.keep(new Place(23.72, 90.41, 8f, 30_000, false));
        kept.keep(new Place(23.73, 90.41, null, 60_000, false));
        assertEquals("{\"places\":[{\"latitude\":23.71,\"longitude\":90.41,\"accuracy\":8.0,\"secondsAgo\":90},{\"latitude\":23.73,\"longitude\":90.41,\"secondsAgo\":30}]}", kept.json(90_000));
        kept.clear();
        assertTrue(kept.isEmpty());
    }

    @Test
    public void afterALongTimeTheOldestOnesGo() {
        for (int minute = 0; minute <= KeptPlaces.MOST; minute++) kept.keep(new Place(minute, 90, null, minute * KeptPlaces.ONE_A_MINUTE, false));
        String all = kept.json(KeptPlaces.MOST * KeptPlaces.ONE_A_MINUTE);
        assertFalse(all.contains("\"latitude\":0.0,"));
        assertTrue(all.contains("\"latitude\":1.0,"));
        assertTrue(all.contains("\"secondsAgo\":0}"));
    }
}
