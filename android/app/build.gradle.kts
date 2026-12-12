import java.util.Properties

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.compose)
}

// Read secrets strictly from gitignored local.properties (never hardcoded in source).
// Absent locally (e.g. CI) every value falls back to "" so the APK still builds.
val localProps = Properties().apply {
    val file = rootProject.file("local.properties")
    if (file.exists()) {
        file.inputStream().use { load(it) }
    }
}

fun localProp(key: String, fallback: String = ""): String =
    localProps.getProperty(key)?.trim()?.removeSurrounding("\"") ?: fallback

// Release signing. CI decodes the RELEASE_KEYSTORE_BASE64 secret into a temp
// keystore and passes RELEASE_* env vars; locally, drop
// android/relaycast-release.keystore (gitignored) and export the same vars.
// Without them the release build falls back to the debug key so plain local
// builds still work — the keystore itself is never committed.
val releaseStoreFile = System.getenv("RELEASE_KEYSTORE_PATH")?.let { rootProject.file(it) }
    ?: rootProject.file("relaycast-release.keystore")
val releaseStorePassword = System.getenv("RELEASE_STORE_PASSWORD").orEmpty()
val releaseKeyPassword = System.getenv("RELEASE_KEY_PASSWORD").orEmpty()
val releaseKeyAlias = System.getenv("RELEASE_KEY_ALIAS").orEmpty()
val hasReleaseSigning = releaseStoreFile.exists() &&
    releaseStorePassword.isNotBlank() && releaseKeyAlias.isNotBlank()

android {
    namespace = "com.relaycast.app"
    compileSdk = 37

    defaultConfig {
        applicationId = "com.relaycast.app"
        minSdk = 26 // Android 8.0+ (Android Keystore StrongBox / AES-256-GCM + WorkManager)
        targetSdk = 37
        versionCode = 1
        versionName = "1.0.0"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        vectorDrawables.useSupportLibrary = true

        // BuildConfig placeholders injected at compile time from local.properties
        buildConfigField("String", "SUPABASE_URL", "\"${localProp("SUPABASE_URL")}\"")
        buildConfigField("String", "SUPABASE_ANON_KEY", "\"${localProp("SUPABASE_ANON_KEY")}\"")
        buildConfigField("String", "GOOGLE_WEB_CLIENT_ID", "\"${localProp("GOOGLE_WEB_CLIENT_ID")}\"")
        buildConfigField("String", "YOUTUBE_OAUTH_CLIENT_ID", "\"${localProp("YOUTUBE_OAUTH_CLIENT_ID")}\"")
        buildConfigField("String", "META_APP_ID", "\"${localProp("META_APP_ID")}\"")
        buildConfigField("String", "X_OAUTH_CLIENT_ID", "\"${localProp("X_OAUTH_CLIENT_ID")}\"")
        buildConfigField("String", "LINKEDIN_CLIENT_ID", "\"${localProp("LINKEDIN_CLIENT_ID")}\"")

        // OAuth redirect URI scheme for Custom Tabs PKCE callback (overridden in debug buildType)
        manifestPlaceholders["appAuthRedirectScheme"] = "com.relaycast.app"
    }

    signingConfigs {
        if (hasReleaseSigning) {
            create("release") {
                storeFile = releaseStoreFile
                storePassword = releaseStorePassword
                keyAlias = releaseKeyAlias
                keyPassword = releaseKeyPassword.ifBlank { releaseStorePassword }
            }
        }
    }

    buildTypes {
        debug {
            applicationIdSuffix = ".debug"
            manifestPlaceholders["appAuthRedirectScheme"] = "com.relaycast.app.debug"
            isMinifyEnabled = false
        }
        release {
            isMinifyEnabled = false
            // Properly signed with the release keystore when RELEASE_* env vars
            // are present (CI); falls back to the debug key for local builds.
            signingConfig = if (hasReleaseSigning) {
                signingConfigs.getByName("release")
            } else {
                signingConfigs.getByName("debug")
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}

dependencies {
    // Core AndroidX
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.activity.compose)

    // Jetpack Compose Material 3
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.ui.graphics)
    implementation(libs.androidx.compose.ui.tooling.preview)
    implementation(libs.androidx.compose.material3)
    debugImplementation(libs.androidx.compose.ui.tooling)

    // Unit Tests
    testImplementation(libs.junit)

    // Planned (blueprint Steps 3-5, added when their modules land):
    // :core:model/:security/:network/:data/:ui, :feature:auth/:accounts/:upload/:analytics,
    // Supabase-kt + Ktor, Hilt + WorkManager, Media3/Coil. Kept out of the build
    // until the modules exist so the :app APK stays buildable in CI today.
}
