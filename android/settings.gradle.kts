pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "RelayCast"

// Buildable single-module app (:app). The :core:* / :feature:* modules from the
// architecture blueprint are planned (see web Blueprint view, Steps 3-5) and
// will be included here as they land.
include(":app")
