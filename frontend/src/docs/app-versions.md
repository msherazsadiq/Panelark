# Old app versions

People keep old versions of your app for months. Panelark tells you what each one will show before you publish.

<!--diagram:versions-->

## How it knows

When an app asks for screens, it says which components it can draw. The server keeps the list for each app version, without anything about the person. You see it in the **Publish** window.

| Result | Meaning |
| --- | --- |
| **Shows everything** | Nothing is lost |
| **Shows a simpler version** | A fallback is used somewhere |
| **Something is missing** | A component is unknown and has no fallback, so it is left out |

## Add a fallback

A fallback is another component that older apps draw instead. Select the component, open **JSON** and add it:

```json
{
  "id": "map", "type": "storeMap",
  "props": { "city": "{{ data.store.city }}" },
  "fallback": {
    "id": "address", "type": "text",
    "props": { "text": "{{ data.store.address }}" }
  }
}
```

An app without `storeMap` shows the address.

## When does this happen?

- You added [your own component](/docs/own-components) in a new release.
- A newer version of the library has a component the older one lacks.

An app never stops working because of an unknown part. Unknown components are left out and unknown actions are skipped.

## Screens for new apps only

If an old app cannot show a screen in any useful way, keep the old screen and make a new one. Then choose in your app which one to open with [`PanelarkScreen`](/docs/one-screen).
