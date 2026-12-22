package social.impro.twa;

import android.content.Intent;
import android.net.Uri;
import android.util.Log;
import com.google.androidbrowserhelper.trusted.LauncherActivity;
import java.util.Locale;

public class ImproLauncherActivity extends LauncherActivity {
    private static final String TAG = "ImproLauncherActivity";

    @Override
    protected Uri getLaunchingUrl() {
        Intent intent = getIntent();
        Uri data = intent != null ? intent.getData() : null;
        if (data != null && data.getHost() != null) {
            String host = data.getHost().toLowerCase(Locale.US);
            if ("bsky.app".equals(host) || "www.bsky.app".equals(host)) {
                Uri rewritten = data.buildUpon()
                        .scheme("https")
                        .authority(getString(R.string.host_name))
                        .build();
                Log.d(TAG, "Rewrote bsky.app URL to: " + rewritten);
                return rewritten;
            }
        }
        return super.getLaunchingUrl();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        launchTwa();
    }
}
