# Your own components

Draw something Panelark does not have, such as a map or a chart, and place it from the editor.

## 1. Register it in your app

```kotlin
PanelarkClient(…) {
    component("storeMap") { node ->
        StoreMap(
            city = node.text("city") ?: "",
            zoom = node.number("zoom") ?: 12.0,
            onPinClick = { node.onTap() },
        )
    }
}
```

`node` gives you the settings, with every lookup already filled in.

| | |
| --- | --- |
| `node.text("city")` | A setting as text |
| `node.number("zoom")` | A setting as a number |
| `node.props` | All settings, as JSON |
| `node.onTap()` | Runs the actions chosen in the editor |

## 2. Add it to the project

In the editor open **Data**, press **Add or edit data** and, under **From your app**, add `storeMap` to your components. It now appears under **Add**.

## 3. Place it

Drag it in like any other component. The canvas shows a box with its name, because the editor cannot run your Kotlin code. Size, padding and background work as usual.

## Older apps do not have it

Give it a [fallback](/docs/app-versions#add-a-fallback), so people who have not updated see something useful.

:::tip Keep it small
Register the map, not the whole page with a map on it. Then the rest of the page can still change without a release.
:::
