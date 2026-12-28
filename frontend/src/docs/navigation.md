# Connect screens

An arrow on the canvas is the navigation in the app. Draw one and tapping that component opens the other screen.

## Draw an arrow

1. Point at a button, picture, card or any other component that can be tapped. Dots appear on its four sides.
2. Drag any dot onto another screen.
3. A small window opens on the arrow. Change what the tap does, which screen it opens or what it passes.

Drop the arrow on empty space to make a new screen there, or to choose something else, such as **Go back** or **Show a message**.

Click an arrow to open its window again. Press Delete to remove it.

## Pass a value

A details screen has to know what was tapped.

1. Select the details screen. Under **Values it needs**, add `productId`.
2. Click the arrow. Under **Pass**, set `productId` to `{{ item.id }}`.
3. On the details screen, use `{{ params.productId }}` for its data.

```json
{ "do": "navigate", "to": "product_details", "params": { "productId": "{{ item.id }}" } }
```

If a screen needs a value and an arrow does not pass it, the editor stops you before publishing.

## Go back

Turn on **Back arrow** in the [top bar](/components/top-bar), or use the action **Go back**. On Android the system back button works too.

## Tabs

Put [bottom tabs](/components/bottom-tabs) with the same items on each main screen. A tab starts fresh: going back from it leaves the app instead of returning to the last tab.

## Sheets

A [bottom sheet](/components/sheet) belongs to one screen. Add it directly to the screen, then open it with the action **Open sheet**.

## Links

**Open link** opens a web page in the browser. It accepts addresses that start with `https://`, `http://`, `mailto:` and `tel:`.
