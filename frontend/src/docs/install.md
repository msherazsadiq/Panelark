# Add the library

Add Panelark to an app you already have. It works with Compose on Android, and with Compose Multiplatform on Android and iPhone.

## What your app needs

| | Version |
| --- | --- |
| Android | 7.0 (API 24) or newer |
| compileSdk | 37 |
| Kotlin | 2.4 |
| Compose Multiplatform | 1.11, or the matching Jetpack Compose |
| iPhone | Compose Multiplatform, 64-bit devices |

An app that still uses XML views can use it too. Put `PanelarkScreen` inside a `ComposeView`.

## 1. Build the library on your computer

:::note Until it is on Maven Central
The first public release has not been made. Until then you build the library once, from the Panelark folder you already have, and Gradle finds it on your computer. It needs Android Studio, or the Android SDK with `ANDROID_HOME` set.
:::

```bash title="Terminal"
cd Panelark/backend/templates/demo
./gradlew :panelark-compose:publishToMavenLocal
```

## 2. Add it to your app

```kotlin title="settings.gradle.kts"
dependencyResolutionManagement {
    repositories {
        google()
        mavenCentral()
        mavenLocal()
    }
}
```

```kotlin title="app/build.gradle.kts" tab="Android"
dependencies {
    implementation("com.panelark:panelark-compose:0.1.0")
}
```

```kotlin title="shared/build.gradle.kts" tab="Multiplatform"
kotlin {
    sourceSets {
        commonMain.dependencies {
            implementation("com.panelark:panelark-compose:0.1.0")
        }
    }
}
```

## 3. Allow the internet

```xml title="AndroidManifest.xml"
<uses-permission android:name="android.permission.INTERNET" />
```

## 4. Allow your own computer, while developing

Android and iOS block addresses that start with `http://`. Your real server uses `https://`, so allow it only in debug builds.

```xml title="src/debug/AndroidManifest.xml" tab="Android"
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-permission android:name="android.permission.ACCESS_LOCAL_NETWORK" />
    <application android:usesCleartextTraffic="true" />
</manifest>
```

```xml title="Info.plist" tab="iPhone"
<key>NSAppTransportSecurity</key>
<dict>
    <key>NSAllowsLocalNetworking</key>
    <true/>
</dict>
```

From Android 17 on, people also have to allow an app to reach computers nearby. That includes the emulator reaching yours at `10.0.2.2`. Ask once, in a debug build:

```kotlin title="MainActivity.kt"
private val ask = registerForActivityResult(ActivityResultContracts.RequestPermission()) { }

override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    if (Build.VERSION.SDK_INT >= 37) ask.launch("android.permission.ACCESS_LOCAL_NETWORK")
    setContent { PanelarkApp(panelark) }
}
```

Your released app talks to an `https://` address on the internet and needs none of this.

## Next

[Set up the client](/docs/client).
