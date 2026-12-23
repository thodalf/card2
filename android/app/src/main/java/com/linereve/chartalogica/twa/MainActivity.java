package com.linereve.chartalogica.twa;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // installSplashScreen() MUST run before super.onCreate() (Android's own
        // splash-screen migration guide) — it hooks into window creation to
        // manage the Android 12+ native splash overlay's show/dismiss lifecycle.
        // Without it, and with EdgeToEdge.enable() called first (as this used
        // to), that overlay — showing our launcher icon, since
        // AppTheme.NoActionBarLaunch never set windowSplashScreenAnimatedIcon —
        // never received the signal to dismiss and stayed stuck on screen
        // permanently instead of disappearing once the first frame drew.
        SplashScreen.installSplashScreen(this);
        super.onCreate(savedInstanceState);
        // EdgeToEdge.enable() belongs AFTER super.onCreate(), not before —
        // calling it earlier is a documented source of exactly this kind of
        // splash-screen-never-dismisses bug (issuetracker.google.com/issues/301794909).
        EdgeToEdge.enable(this);
    }
}
