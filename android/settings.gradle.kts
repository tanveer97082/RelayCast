pluginManagement {
    repositories {
        google {
            content {
                includeGroupByRegex("com\\.android.*")
                includeGroupByRegex("com\\.google.*")
                includeGroupByRegex("androidx.*")
            }
        }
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

include(":app")

// Core infrastructure & shared domain modules
include(":core:model")
include(":core:security")
include(":core:network")
include(":core:data")
include(":core:ui")

// Feature modules (MVVM + Clean Architecture vertical slices)
include(":feature:auth")
include(":feature:accounts")
include(":feature:upload")
include(":feature:analytics")
