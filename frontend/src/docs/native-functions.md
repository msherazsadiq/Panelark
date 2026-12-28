# Call your own functions

Let a button in Panelark do something only your app can do: open the camera, start a payment, go to one of your own screens.

## Register it

```kotlin
PanelarkClient(…) {
    native("startCheckout") { args ->
        val cart = args.getValue("cartId").jsonPrimitive.content
        checkout.start(cart)
    }
}
```

The function can be `suspend`. The next action waits until it is done.

## Use it

1. In the editor open **Data**, press **Add or edit data** and, under **From your app**, add `startCheckout`.
2. Select a button, open **Actions** and choose **Run app code**.
3. Add the values to pass.

```json
{ "do": "native", "name": "startCheckout", "args": { "cartId": "{{ data.cart.id }}" } }
```

## If it fails

An exception does not stop the app. You hear about it in [`onEvent`](/docs/monitoring). In an app that does not have the function, the button skips it.

:::warning Treat the values as input
They come from a screen that your team publishes, not from your code. Check them like any other input, and do not register functions that could do harm if called at the wrong time.
:::
