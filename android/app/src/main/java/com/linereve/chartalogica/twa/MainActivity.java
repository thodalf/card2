package com.linereve.chartalogica.twa;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Targeting SDK 35+ already defaults to edge-to-edge, but Play Console's
        // Android vitals flagged that we don't explicitly opt in — this is
        // Google's own documented fix for that finding, and is also what makes
        // edge-to-edge work consistently pre-15 (down to whatever minSdk allows).
        EdgeToEdge.enable(this);
        super.onCreate(savedInstanceState);
    }
}
