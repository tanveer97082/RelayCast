package com.relaycast.app

/**
 * Static sample data mirroring the web dashboard seed
 * (src/data/seedData.ts) so the native shell previews the same story.
 */
enum class ConnectionMethod(val label: String) {
    OAUTH_API("OAuth API"),
    BOT_API("Bot API"),
    WEBVIEW_FALLBACK("Persistent WebView"),
    SHARE_INTENT("Share Intent"),
}

enum class TokenStatus(val label: String) {
    ACTIVE("Active"),
    EXPIRING_SOON("Expiring soon"),
    EXPIRED("Expired"),
    DISCONNECTED("Disconnected"),
    REVOKED("Revoked"),
    SESSION_COOKIE("Session cookie"),
}

data class Platform(
    val name: String,
    val handle: String,
    val method: ConnectionMethod,
    val status: TokenStatus,
    val followers: Long,
    val directMetrics: Boolean,
)

data class UploadJob(
    val id: Long,
    val platformName: String,
    val title: String,
    val progress: Int,
    val status: JobStatus = JobStatus.QUEUED,
    val retryCount: Int = 0,
)

enum class JobStatus(val label: String) {
    QUEUED("Queued"),
    UPLOADING("Uploading"),
    PUBLISHED("Published"),
    FAILED("Failed"),
    CANCELLED("Cancelled"),
}

val SAMPLE_PLATFORMS: List<Platform> = listOf(
    Platform("YouTube Shorts", "@aaravfilms", ConnectionMethod.OAUTH_API, TokenStatus.ACTIVE, 84_200, true),
    Platform("YouTube Long Video", "@aaravfilms", ConnectionMethod.OAUTH_API, TokenStatus.ACTIVE, 0, true),
    Platform("Instagram Reels", "@aarav.visuals", ConnectionMethod.OAUTH_API, TokenStatus.ACTIVE, 61_800, true),
    Platform("Facebook Reels", "Aarav Visual Studio", ConnectionMethod.OAUTH_API, TokenStatus.EXPIRING_SOON, 29_400, true),
    Platform("X (Twitter)", "@aarav_mehta", ConnectionMethod.OAUTH_API, TokenStatus.ACTIVE, 19_300, true),
    Platform("LinkedIn", "in/aarav-mehta", ConnectionMethod.OAUTH_API, TokenStatus.DISCONNECTED, 11_200, true),
    Platform("Telegram Channel", "t.me/aarav_bts", ConnectionMethod.BOT_API, TokenStatus.ACTIVE, 8_650, true),
    Platform("Snapchat Spotlight", "@aarav.snap", ConnectionMethod.WEBVIEW_FALLBACK, TokenStatus.SESSION_COOKIE, 14_100, false),
    Platform("Moj", "@aarav_moj", ConnectionMethod.SHARE_INTENT, TokenStatus.SESSION_COOKIE, 6_400, false),
    Platform("Josh", "@aarav.josh", ConnectionMethod.SHARE_INTENT, TokenStatus.SESSION_COOKIE, 3_800, false),
    Platform("WhatsApp Channels", "Studio Drops", ConnectionMethod.SHARE_INTENT, TokenStatus.SESSION_COOKIE, 4_250, false),
)

val SAMPLE_JOBS: List<UploadJob> = listOf(
    UploadJob(1, "X (Twitter)", "Concrete Light Geometry — Brutalist Stairs", 58, JobStatus.UPLOADING),
    UploadJob(2, "Instagram Reels", "Single Key Light Cinema Setup", 68, JobStatus.FAILED, retryCount = 2),
    UploadJob(3, "YouTube Shorts", "Single Key Light Cinema Setup", 100, JobStatus.PUBLISHED),
    UploadJob(4, "Facebook Reels", "Studio Tour: Acoustic Treatment", 34, JobStatus.UPLOADING),
)

val SAMPLE_AGGREGATED_STATS = Triple(48_200L, 4_120L, 12_540L) // views, likes, followers
