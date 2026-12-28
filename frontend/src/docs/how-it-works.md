# How it works

What happens between pressing Publish and a phone showing the new screen.

<!--diagram:system-->

## When you publish

1. The server [checks](/docs/errors) every screen: broken arrows, missing data, unknown components.
2. It compares the screens with each [app version still in use](/docs/app-versions).
3. It gives the project the next version number.
4. It signs the exact bytes with the project's private key, which never leaves the server.
5. Phones get it the next time they ask.

## When the app opens

<!--diagram:start-->

A phone keeps the last good version. It shows that at once, then asks for a newer one. If someone has already started tapping, the new version waits until the app is opened again, so nothing moves under their finger.

## Why the signature matters

The app contains your public key. A version that was changed on the way, made by someone else, belongs to another project or is older than the one on the phone is refused, and the last good one stays.

<!--diagram:keys-->

## A screen is data, not code

```json title="A screen"
{
  "format": 1,
  "id": "welcome",
  "layout": {
    "id": "root",
    "type": "column",
    "children": [
      { "id": "title", "type": "text", "props": { "text": "Hello plants", "variant": "display" } }
    ]
  }
}
```

The library knows how to draw `text`. It cannot run anything that arrives from the server, and there is no way to put a formula or a script in a screen. That is also what [app store rules](/docs/app-stores) ask for.

## Your data takes another road

Screens name a source, such as `products.list`. Only your app knows its address. So a screen cannot send someone's data to a new place, and Panelark never sees products, orders or logins.
