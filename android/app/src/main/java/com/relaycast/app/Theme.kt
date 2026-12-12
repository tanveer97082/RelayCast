package com.relaycast.app

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

/** Pitch-black palette shared with the web dashboard. */
object RelayCastColors {
    val Background = Color(0xFF000000)
    val Surface = Color(0xFF070709)
    val SurfaceRaised = Color(0xFF0E0E11)
    val Border = Color(0xFF27272A)
    val TextPrimary = Color(0xFFFFFFFF)
    val TextSecondary = Color(0xFFA1A1AA)
    val TextMuted = Color(0xFF71717A)
    val Success = Color(0xFF34D399)
    val Warning = Color(0xFFFBBF24)
    val Danger = Color(0xFFF87171)
    val Info = Color(0xFF60A5FA)
    val Accent = Color(0xFF9AE6B4)
}

private val RelayCastScheme = darkColorScheme(
    primary = RelayCastColors.TextPrimary,
    onPrimary = RelayCastColors.Background,
    secondary = RelayCastColors.Info,
    background = RelayCastColors.Background,
    onBackground = RelayCastColors.TextPrimary,
    surface = RelayCastColors.Surface,
    onSurface = RelayCastColors.TextPrimary,
    surfaceVariant = RelayCastColors.SurfaceRaised,
    onSurfaceVariant = RelayCastColors.TextSecondary,
    outline = RelayCastColors.Border,
    error = RelayCastColors.Danger,
)

@Composable
fun RelayCastTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = RelayCastScheme, content = content)
}
