package com.relaycast.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp

// Native RelayCast shell mirroring the web dashboard (src/data/seedData.ts):
// destination platforms, connection methods, and the single-command upload
// queue counter. Real OAuth/WorkManager uploads land with blueprint Steps 3-5.
private data class PlatformPreview(val name: String, val method: String, val status: String)

private val PLATFORMS = listOf(
    PlatformPreview("YouTube Shorts", "OAuth API", "Active"),
    PlatformPreview("YouTube Long Video", "OAuth API", "Active"),
    PlatformPreview("Instagram Reels", "OAuth API", "Active"),
    PlatformPreview("Facebook Reels", "OAuth API", "Expiring"),
    PlatformPreview("X (Twitter)", "OAuth API", "Active"),
    PlatformPreview("Telegram Channel", "Bot API", "Active"),
    PlatformPreview("Snapchat Spotlight", "WebView", "Fallback"),
    PlatformPreview("Moj", "Share Intent", "Fallback"),
    PlatformPreview("Josh", "Share Intent", "Fallback"),
    PlatformPreview("WhatsApp Channels", "Share Intent", "Fallback"),
)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            MaterialTheme(colorScheme = darkColorScheme(background = Color(0xFF000000))) {
                Scaffold(containerColor = Color.Black) { padding ->
                    RelayCastHome(Modifier.padding(padding))
                }
            }
        }
    }
}

@Composable
fun RelayCastHome(modifier: Modifier = Modifier) {
    var queuedJobs by rememberSaveable { mutableIntStateOf(0) }
    val supabaseConfigured = BuildConfig.SUPABASE_URL.isNotBlank()

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(Color.Black)
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        Text("RelayCast", style = MaterialTheme.typography.headlineMedium, color = Color.White)
        Text(
            "One publish command, every platform. Background WorkManager queue " +
                "(native upload workers land in blueprint Steps 3-5).",
            style = MaterialTheme.typography.bodyMedium,
            color = Color(0xFFA1A1AA),
        )
        Text(
            if (supabaseConfigured) "Supabase: configured" else "Supabase: not configured (local.properties)",
            style = MaterialTheme.typography.bodySmall,
            color = if (supabaseConfigured) Color(0xFF34D399) else Color(0xFFFBBF24),
        )

        PLATFORMS.forEach { platform ->
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, Color(0xFF27272A), RoundedCornerShape(12.dp))
                    .background(Color(0xFF070709), RoundedCornerShape(12.dp))
                    .padding(14.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Text(platform.name, color = Color.White, style = MaterialTheme.typography.bodyMedium)
                    Text(platform.method, color = Color(0xFF71717A), style = MaterialTheme.typography.bodySmall)
                }
                Text(
                    platform.status,
                    color = if (platform.status == "Active") Color(0xFF34D399)
                    else if (platform.status == "Expiring") Color(0xFFFBBF24)
                    else Color(0xFF60A5FA),
                    style = MaterialTheme.typography.bodySmall,
                )
            }
        }

        Button(
            onClick = { queuedJobs++ },
            colors = ButtonDefaults.buttonColors(containerColor = Color.White, contentColor = Color.Black),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Text(if (queuedJobs == 0) "Queue a test upload job" else "Queue another ($queuedJobs queued)")
        }
        if (queuedJobs > 0) {
            Text(
                "$queuedJobs background job(s) queued locally. Real dispatch arrives with Step 5.",
                color = Color(0xFFA1A1AA),
                style = MaterialTheme.typography.bodySmall,
            )
        }
    }
}

@Preview(showBackground = true)
@Composable
fun RelayCastHomePreview() {
    MaterialTheme(colorScheme = darkColorScheme(background = Color.Black)) {
        RelayCastHome()
    }
}
