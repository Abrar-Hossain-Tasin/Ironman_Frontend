package com.ironmanlaundry.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class ReleaseTest {

    @Test
    public void readsOnlyWhatIsAVersion() {
        assertEquals("0.2.0", Release.versionIn("{\n  \"version\": \"0.2.0\",\n  \"size\": 8131026\n}"));
        assertNull(Release.versionIn("<html>Please sign in to the Wi-Fi</html>"));
        assertNull(Release.versionIn("{\"version\":\"new\"}"));
    }

    @Test
    public void comparesNumbersAndNotLetters() {
        assertTrue(Release.isNewer("0.10.0", "0.9.9"));
        assertTrue(Release.isNewer("1.0.0", "0.99.99"));
        assertFalse(Release.isNewer("0.2.0", "0.2.0"));
        assertFalse(Release.isNewer("0.1.9", "0.2.0"));
    }
}
