# Use it for one screen

You do not have to give Panelark the whole app. Show one of its screens inside an app you wrote yourself.

```kotlin
composable("offers") {
    PanelarkScreen(panelark, screen = "offers")
}
```

`screen` is the screen's id. You can see it under the name when you select a screen in the editor.

## Pass values in

```kotlin
PanelarkScreen(
    panelark,
    screen = "product_details",
    params = mapOf("productId" to product.id),
)
```

The screen reads it as `{{ params.productId }}`.

## Go back to your own screens

Give Panelark a function to call, then choose it as the action of a button.

```kotlin title="Your app"
PanelarkClient(…) {
    native("openCheckout") { args ->
        navigator.navigate("checkout")
    }
}
```

In the editor, select the button, open **Actions**, choose **Run app code** and enter `openCheckout`. See [Call your own functions](/docs/native-functions).

## Inside XML views

```kotlin
findViewById<ComposeView>(R.id.offers).setContent {
    PanelarkScreen(panelark, "offers")
}
```

## Good to know

- Arrows still work. They open screens inside the same area.
- The back button first goes back inside Panelark, then to your app.
- Use the same client for every screen, so they share pictures.
