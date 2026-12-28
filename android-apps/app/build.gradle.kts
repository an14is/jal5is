plugins {
    id("com.android.application")
}

android {
    namespace = "io.jal5is.app"
    compileSdk = 34

    defaultConfig {
        minSdk = 24
        targetSdk = 34
        versionCode = 1
        versionName = "1.0.0"
    }

    flavorDimensions += "edition"

    productFlavors {
        create("user") {
            dimension = "edition"
            applicationId = "io.jal5is.app"
            buildConfigField(
                "String",
                "START_URL",
                "\"https://jalisalkulayni-maker.github.io/jal5is/?appVersion=1.0.0\""
            )
        }

        create("admin") {
            dimension = "edition"
            applicationId = "io.jal5is.admin"
            buildConfigField(
                "String",
                "START_URL",
                "\"https://jalisalkulayni-maker.github.io/jal5is/admin-panel/\""
            )
        }
    }

    buildFeatures {
        buildConfig = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}
