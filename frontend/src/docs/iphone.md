# iPhone apps

On iPhone, Panelark works through Compose Multiplatform. The same screens and the same Kotlin setup are used on both phones.

## What you need

A Mac, Xcode, Android Studio and a Compose Multiplatform app. The quickest start is the [Android and iPhone demo app](/docs/demo-app).

## Show it from Swift

```kotlin title="shared/src/iosMain/kotlin/Main.kt"
fun MainViewController() = ComposeUIViewController {
    PanelarkApp(panelark)
}
```

```swift title="ContentView.swift"
import SwiftUI
import Shared

struct PanelarkView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> UIViewController {
        MainKt.MainViewController()
    }
    func updateUIViewController(_ c: UIViewController, context: Context) {}
}

struct ContentView: View {
    var body: some View {
        PanelarkView().ignoresSafeArea()
    }
}
```

## What is different on iPhone

| | Android | iPhone |
| --- | --- | --- |
| Going back | System back button or gesture, and the arrow | The arrow in the [top bar](/components/top-bar) |
| Your computer's address | `10.0.2.2` in an emulator | `localhost` in a simulator |
| Fonts | The phone's font | The phone's font |

:::warning Add a back arrow
There is no system back button on iPhone. Turn on **Back arrow** in the top bar of every screen that opens from another one.
:::

## An app written only in Swift

There is no SwiftUI version. You can add a Compose Multiplatform module to a Swift app and show Panelark screens with the code above.
