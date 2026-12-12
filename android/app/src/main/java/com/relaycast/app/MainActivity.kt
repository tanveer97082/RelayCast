package com.relaycast.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay

enum class Tab(val label: String) {
    OVERVIEW("Overview"),
    PLATFORMS("Platforms"),
    QUEUE("Queue"),
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            RelayCastTheme {
                RelayCastApp()
            }
        }
    }
}

@Composable
fun RelayCastApp() {
    var tab by rememberSaveable { mutableStateOf(Tab.OVERVIEW) }
    var jobs by remember { mutableStateOf(SAMPLE_JOBS) }
    var nextId by remember { mutableLongStateOf(100L) }

    // Simulated WorkManager progression, mirroring App.tsx in the web dashboard.
    val hasActive = jobs.any { it.status == JobStatus.QUEUED || it.status == JobStatus.UPLOADING }
    LaunchedEffect(hasActive) {
        if (!hasActive) return@LaunchedEffect
        while (true) {
            delay(900)
            jobs = jobs.map { job ->
                when (job.status) {
                    JobStatus.QUEUED -> job.copy(status = JobStatus.UPLOADING, progress = 18)
                    JobStatus.UPLOADING -> {
                        val next = (job.progress + 22).coerceAtMost(100)
                        if (next >= 100) job.copy(status = JobStatus.PUBLISHED, progress = 100)
                        else job.copy(progress = next)
                    }
                    else -> job
                }
            }
        }
    }

    val queueJob: (Platform) -> Unit = { platform ->
        jobs = listOf(
            UploadJob(
                id = nextId,
                platformName = platform.name,
                title = "Test publish — ${platform.name}",
                progress = 6,
            ),
        ) + jobs
        nextId += 1
        tab = Tab.QUEUE
    }

    Scaffold(
        containerColor = RelayCastColors.Background,
        bottomBar = {
            BottomNav(
                selected = tab,
                onSelect = { tab = it },
                activeCount = jobs.count { it.status == JobStatus.QUEUED || it.status == JobStatus.UPLOADING },
            )
        },
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding),
        ) {
            when (tab) {
                Tab.OVERVIEW -> OverviewScreen(jobs = jobs, onOpenQueue = { tab = Tab.QUEUE })
                Tab.PLATFORMS -> PlatformsScreen(onQueue = queueJob)
                Tab.QUEUE -> QueueScreen(
                    jobs = jobs,
                    onQueueTest = {
                        queueJob(
                            SAMPLE_PLATFORMS.first { it.status == TokenStatus.ACTIVE },
                        )
                    },
                    onRetry = { id ->
                        jobs = jobs.map {
                            if (it.id == id) it.copy(status = JobStatus.UPLOADING, progress = 24, retryCount = it.retryCount + 1)
                            else it
                        }
                    },
                )
            }
        }
    }
}

@Composable
private fun BottomNav(selected: Tab, onSelect: (Tab) -> Unit, activeCount: Int) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(RelayCastColors.Surface)
            .navigationBarsPadding()
            .padding(vertical = 6.dp),
        horizontalArrangement = Arrangement.SpaceEvenly,
    ) {
        Tab.entries.forEach { entry ->
            val isSelected = entry == selected
            Column(
                modifier = Modifier
                    .weight(1f)
                    .clip(RoundedCornerShape(10.dp))
                    .clickable { onSelect(entry) }
                    .padding(vertical = 6.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Text(
                    text = if (entry == Tab.QUEUE && activeCount > 0) "${entry.label} · $activeCount" else entry.label,
                    fontSize = 12.sp,
                    fontWeight = if (isSelected) FontWeight.SemiBold else FontWeight.Normal,
                    color = if (isSelected) RelayCastColors.TextPrimary else RelayCastColors.TextMuted,
                )
                Spacer(Modifier.height(4.dp))
                Box(
                    Modifier
                        .height(2.dp)
                        .width(if (isSelected) 18.dp else 0.dp)
                        .background(RelayCastColors.TextPrimary, CircleShape),
                )
            }
        }
    }
}

@Composable
private fun OverviewScreen(jobs: List<UploadJob>, onOpenQueue: () -> Unit) {
    val published = jobs.count { it.status == JobStatus.PUBLISHED }
    val active = jobs.count { it.status == JobStatus.QUEUED || it.status == JobStatus.UPLOADING }
    val failed = jobs.count { it.status == JobStatus.FAILED }
    val (views, likes, followers) = SAMPLE_AGGREGATED_STATS
    val connected = SAMPLE_PLATFORMS.count {
        it.status == TokenStatus.ACTIVE || it.status == TokenStatus.EXPIRING_SOON || it.status == TokenStatus.SESSION_COOKIE
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(20.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item { Header() }

        item {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                KpiCard("Views", compact(views), "YouTube · Meta APIs", Modifier.weight(1f))
                KpiCard("Likes", compact(likes), "$published published", Modifier.weight(1f))
            }
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                KpiCard("Audience", compact(followers), "$connected of ${SAMPLE_PLATFORMS.size} linked", Modifier.weight(1f))
                KpiCard(
                    "Queue",
                    "$active active",
                    if (failed > 0) "$failed failed" else "All healthy",
                    Modifier.weight(1f),
                    valueColor = if (failed > 0) RelayCastColors.Danger else RelayCastColors.Success,
                )
            }
        }

        item {
            SectionHeader("Recent jobs", action = "View queue", onAction = onOpenQueue)
        }
        items(jobs.take(3)) { job -> JobCard(job, onRetry = {}) }

        item {
            SectionHeader("Platform health")
        }
        items(SAMPLE_PLATFORMS) { platform -> PlatformCard(platform) }
    }
}

@Composable
private fun PlatformsScreen(onQueue: (Platform) -> Unit) {
    var showFallbacks by rememberSaveable { mutableStateOf(true) }
    val visible = SAMPLE_PLATFORMS.filter { showFallbacks || it.method == ConnectionMethod.OAUTH_API || it.method == ConnectionMethod.BOT_API }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(20.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item { Header(subtitle = "Connected accounts · OAuth, Bot API, WebView and Share Intent fallbacks") }
        item {
            Box(
                Modifier
                    .clip(RoundedCornerShape(8.dp))
                    .border(1.dp, RelayCastColors.Border, RoundedCornerShape(8.dp))
                    .clickable { showFallbacks = !showFallbacks }
                    .padding(horizontal = 12.dp, vertical = 8.dp),
            ) {
                Text(
                    if (showFallbacks) "Showing official + fallback platforms" else "Showing official APIs only",
                    fontSize = 12.sp,
                    color = RelayCastColors.TextSecondary,
                )
            }
        }
        items(visible) { platform ->
            PlatformCard(platform, onQueue = { onQueue(platform) })
        }
    }
}

@Composable
private fun QueueScreen(jobs: List<UploadJob>, onQueueTest: () -> Unit, onRetry: (Long) -> Unit) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(20.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            Header(subtitle = "WorkManager-style background queue preview. Real dispatch arrives with blueprint Step 5.")
        }
        item {
            Button(
                onClick = onQueueTest,
                colors = ButtonDefaults.buttonColors(
                    containerColor = RelayCastColors.TextPrimary,
                    contentColor = RelayCastColors.Background,
                ),
                modifier = Modifier.fillMaxWidth().height(48.dp),
                shape = RoundedCornerShape(10.dp),
            ) { Text("Queue a test upload job", fontWeight = FontWeight.SemiBold, fontSize = 13.sp) }
        }
        if (jobs.isEmpty()) {
            item {
                Text(
                    "No jobs yet — queue one above to see the live progress strips.",
                    fontSize = 13.sp,
                    color = RelayCastColors.TextSecondary,
                )
            }
        } else {
            items(jobs) { job -> JobCard(job, onRetry = onRetry) }
        }
    }
}

@Composable
private fun Header(subtitle: String? = null) {
    Column(Modifier.padding(bottom = 4.dp)) {
        Text(
            "RelayCast",
            fontSize = 30.sp,
            fontWeight = FontWeight.Bold,
            color = RelayCastColors.TextPrimary,
        )
        Text(
            subtitle ?: "One publish command, every platform.",
            fontSize = 13.sp,
            color = RelayCastColors.TextSecondary,
            modifier = Modifier.padding(top = 6.dp),
        )
    }
}

@Composable
private fun SectionHeader(title: String, action: String? = null, onAction: () -> Unit = {}) {
    Row(
        modifier = Modifier.fillMaxWidth().padding(top = 4.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(title, fontSize = 15.sp, fontWeight = FontWeight.SemiBold, color = RelayCastColors.TextPrimary)
        if (action != null) {
            Text(
                action,
                fontSize = 12.sp,
                color = RelayCastColors.TextSecondary,
                modifier = Modifier.clickable(onClick = onAction),
            )
        }
    }
}

@Composable
private fun KpiCard(
    label: String,
    value: String,
    note: String,
    modifier: Modifier = Modifier,
    valueColor: Color = RelayCastColors.TextPrimary,
) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(12.dp))
            .background(RelayCastColors.Surface)
            .border(1.dp, RelayCastColors.Border, RoundedCornerShape(12.dp))
            .padding(14.dp),
    ) {
        Text(label, fontSize = 11.sp, color = RelayCastColors.TextSecondary)
        Text(
            value,
            fontSize = 22.sp,
            fontWeight = FontWeight.SemiBold,
            color = valueColor,
            fontFamily = FontFamily.Monospace,
            modifier = Modifier.padding(top = 4.dp),
        )
        Text(note, fontSize = 11.sp, color = RelayCastColors.TextMuted, modifier = Modifier.padding(top = 4.dp))
    }
}

@Composable
private fun JobCard(job: UploadJob, onRetry: (Long) -> Unit) {
    val statusColor = when (job.status) {
        JobStatus.PUBLISHED -> RelayCastColors.Success
        JobStatus.FAILED -> RelayCastColors.Danger
        JobStatus.CANCELLED -> RelayCastColors.TextMuted
        else -> RelayCastColors.Info
    }
    val progress by animateFloatAsState(
        targetValue = job.progress / 100f,
        animationSpec = tween(durationMillis = 300),
        label = "upload-progress",
    )

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .background(RelayCastColors.Surface)
            .border(1.dp, RelayCastColors.Border, RoundedCornerShape(12.dp))
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Column(Modifier.weight(1f)) {
                Text(job.title, fontSize = 13.sp, color = RelayCastColors.TextPrimary, maxLines = 1)
                Text(job.platformName, fontSize = 11.sp, color = RelayCastColors.TextSecondary)
            }
            Text(
                if (job.status == JobStatus.UPLOADING) "${job.progress}%" else job.status.label,
                fontSize = 11.sp,
                fontWeight = FontWeight.Medium,
                color = statusColor,
                fontFamily = FontFamily.Monospace,
            )
        }
        Box(
            Modifier
                .fillMaxWidth()
                .height(5.dp)
                .clip(RoundedCornerShape(3.dp))
                .background(RelayCastColors.SurfaceRaised),
        ) {
            Box(
                Modifier
                    .fillMaxWidth(progress.coerceIn(0f, 1f))
                    .height(5.dp)
                    .background(
                        when (job.status) {
                            JobStatus.FAILED -> RelayCastColors.Danger
                            JobStatus.PUBLISHED -> RelayCastColors.Success
                            JobStatus.CANCELLED -> RelayCastColors.TextMuted
                            else -> RelayCastColors.Info
                        },
                    ),
            )
        }
        if (job.status == JobStatus.FAILED) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text(
                    "HTTP 503 during chunk ${(job.progress / 20).coerceAtLeast(1)}/${(100 / 20)} — retry #${job.retryCount}",
                    fontSize = 11.sp,
                    color = RelayCastColors.Danger,
                )
                Text(
                    "Retry",
                    fontSize = 11.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = RelayCastColors.TextPrimary,
                    modifier = Modifier.clickable { onRetry(job.id) },
                )
            }
        }
    }
}

@Composable
private fun PlatformCard(platform: Platform, onQueue: (() -> Unit)? = null) {
    val (statusLabel, statusColor) = when (platform.status) {
        TokenStatus.ACTIVE -> "Active" to RelayCastColors.Success
        TokenStatus.EXPIRING_SOON -> "Expiring" to RelayCastColors.Warning
        TokenStatus.EXPIRED -> "Expired" to RelayCastColors.Danger
        TokenStatus.REVOKED -> "Revoked" to RelayCastColors.Danger
        TokenStatus.DISCONNECTED -> "Disconnected" to RelayCastColors.TextMuted
        TokenStatus.SESSION_COOKIE -> "Fallback" to RelayCastColors.Info
    }

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .background(RelayCastColors.Surface)
            .border(1.dp, RelayCastColors.Border, RoundedCornerShape(12.dp))
            .padding(horizontal = 14.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Column(Modifier.weight(1f)) {
            Text(platform.name, fontSize = 13.sp, fontWeight = FontWeight.Medium, color = RelayCastColors.TextPrimary)
            Text(
                "${platform.method.label} · ${platform.handle}",
                fontSize = 11.sp,
                color = RelayCastColors.TextMuted,
                maxLines = 1,
            )
        }
        if (platform.followers > 0) {
            Text(compact(platform.followers), fontSize = 11.sp, color = RelayCastColors.TextSecondary)
        }
        Text(statusLabel, fontSize = 11.sp, fontWeight = FontWeight.Medium, color = statusColor)
        if (onQueue != null) {
            OutlinedButton(
                onClick = onQueue,
                shape = RoundedCornerShape(8.dp),
                contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
            ) {
                Text("Queue", fontSize = 11.sp, color = RelayCastColors.TextPrimary)
            }
        }
    }
}

/** 84_200 -> "84.2K", 2_000_000 -> "2M" (same rules as uploaderLogic.ts). */
private fun compact(value: Long): String = when {
    value >= 1_000_000 -> "${(value / 100_000) / 10.0}".trimEnd('0').trimEnd('.') + "M"
    value >= 1_000 -> "${(value / 100) / 10.0}".trimEnd('0').trimEnd('.') + "K"
    else -> value.toString()
}

@Preview(showBackground = true, backgroundColor = 0xFF000000)
@Composable
private fun RelayCastAppPreview() {
    RelayCastTheme { RelayCastApp() }
}
