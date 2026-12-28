# The demo app

A small, complete app made for your project. The server address, project ID, public key, example data and the library are already inside.

## Download it

Open your project's page and pick one under **Try it on a phone**:

| Download | Opens in | For |
| --- | --- | --- |
| **Android app** | Android Studio | The quickest way to see your screens |
| **Android and iPhone app** | Android Studio, and Xcode on a Mac | Both, from the same code |

## Run it on Android

1. Unzip the file. Keep it in a folder without spaces in its path.
2. In Android Studio choose **File**, **Open**, and pick the unzipped folder.
3. Wait for the sync to finish. The first time takes a few minutes.
4. Choose **androidApp** and a device at the top, then press **Run**.
5. Android 17 and newer ask whether the app may find devices nearby. Press **Allow**, because your computer is one.

## Run it on iPhone

1. Do the first three steps above, so the build tools are ready.
2. Open `iosApp/iosApp.xcodeproj` in Xcode.
3. Choose a simulator and press **Run**.

For a real iPhone, first choose your team in Xcode under **Signing & Capabilities**.

## Or run the library's own example

The same app, without a project inside, is in the Panelark folder under `backend/templates/demo`. Open that folder in Android Studio, choose **androidApp** and press **Run**. Then paste a preview link from the editor, or fill in `PanelarkConfig.kt`. Use it when you want to change the library.

## Use a real phone

The address `10.0.2.2` means "the computer running this emulator". A real phone needs your computer's address on the Wi-Fi.

```kotlin title="PanelarkConfig.kt"
object PanelarkConfig {
    const val SERVER_URL = "http://192.168.1.20:8080"
    const val PROJECT_ID = "plant-shop-x7k2"
    const val PUBLIC_KEY = "MFkwEwYHKoZI…"
}
```

On a Mac, find the address with `ipconfig getifaddr en0`. The phone has to be on the same Wi-Fi.

## What is inside

| File | What it is for |
| --- | --- |
| `PanelarkConfig.kt` | Server address, project ID and public key |
| `DemoData.kt` | Example data. Replace it with [your API](/docs/connect-api) |
| `App.kt` | Starts Panelark |
| `sdk/` | The library itself, as source |

## Connect it to your API

Each line in `DemoData.kt` has the real version above it as a comment. Swap them and pass `dataBaseUrl`.

```kotlin title="DemoData.kt"
// Before
source("products.list", sample("""[ … ]"""))

// After
source("products.list", get("/products"))
```
