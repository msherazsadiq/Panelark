# Colors and theme

The theme holds your colors for light and dark. Change one there and every screen changes with it.

## Theme colors

Open **Theme** at the top of the editor. Every project has these nine:

<!--gen:colors-->

Use them by name with a dollar sign: `$primary`. You can also write a fixed color such as `#2F6BF2`, but it will not change in dark mode.

## Your own colors

Add a name at the bottom of the Theme window, for example `accent`, then use `$accent` anywhere.

## Dark mode

Each color has a dark version. The app follows the phone's setting. To decide yourself:

```kotlin
PanelarkApp(panelark, dark = settings.isDark)
```

Check it before publishing with the moon button in **Preview**.

## Corners

The corner size applies to buttons and fields. A **Radius** style on one component wins over it.

## Text that can be read

:::tip Keep enough contrast
Text needs a contrast of at least 4.5 to 1 with what is behind it. The colors a new project starts with already have that. Check yours when you change them, in light and dark.
:::
