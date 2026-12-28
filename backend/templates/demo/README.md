# Your demo app

A complete app that shows the screens of your Panelark project.

## Run it on Android

1. Open this folder in Android Studio (File, then Open).
2. Wait for the first sync. It downloads the build tools once and takes a few minutes.
3. Choose **androidApp** and a phone or emulator, then press Run.

## Run it on iPhone

You need a Mac with Xcode, and the "Android and iPhone" download.

1. Do steps 1 and 2 above, so the shared code can be built.
2. Open `iosApp/iosApp.xcodeproj` in Xcode.
3. Choose an iPhone simulator and press Run. For a real iPhone, first choose your team under Signing.

## Where things are

| File | What it is for |
| --- | --- |
| `app/src/commonMain/kotlin/com/panelark/demo/PanelarkConfig.kt` | Your server, project ID and public key |
| `app/src/commonMain/kotlin/com/panelark/demo/DemoData.kt` | Sample data. Replace it with your own API |
| `app/src/commonMain/kotlin/com/panelark/demo/App.kt` | Starts Panelark |
| `sdk/` | The Panelark library |

A real phone cannot use `10.0.2.2`. Change `SERVER_URL` to your computer's address on the Wi-Fi, for example `http://192.168.1.20:8080`.
