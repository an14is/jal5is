plugins {
    id("com.android.application")
}

// The admin app never consumes the reader's Firebase project.
val hasPush = file("src/user/google-services.json").isFile
if (hasPush) {
    apply(plugin = "com.google.gms.google-services")
    tasks.matching { it.name.startsWith("processAdmin") && it.name.endsWith("GoogleServices") }
        .configureEach { enabled = false }
}

android {
    namespace = "io.jal5is.app"
    compileSdk = 34

    defaultConfig {
        manifestPlaceholders["launcherActivity"] = ".MainActivity"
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
            manifestPlaceholders["launcherActivity"] = if (hasPush) ".PushActivity" else ".ReaderActivity"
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

    if (hasPush) {
        sourceSets.getByName("user").java.srcDir("src/fcm/java")
        sourceSets.getByName("testUser").java.srcDir("src/testFcm/java")
        // Layer optional FCM components over the reader's playback manifest.
        listOf("userDebug", "userRelease").forEach {
            sourceSets.maybeCreate(it).manifest.srcFile("src/fcm/AndroidManifest.xml")
        }
    }

    buildFeatures {
        buildConfig = true
    }

    testOptions.unitTests.isIncludeAndroidResources = true

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    add("userImplementation", "androidx.webkit:webkit:1.11.0")
    if (hasPush) add("userImplementation", "com.google.firebase:firebase-messaging:24.0.3")
    add("testUserImplementation", "junit:junit:4.13.2")
    add("testUserImplementation", "org.robolectric:robolectric:4.14.1")
}
