# Preview on a phone

See your draft on a real phone while you edit it, before anyone else does.

## In the browser

Press **Preview**. The phone picture works: taps, forms, sheets and tabs, with your example data. The moon shows dark mode.

## On a phone

1. Run the [demo app](/docs/demo-app) on the phone once.
2. In the editor press **Preview**.
3. Scan the code with the phone's camera and open the link.

The app now follows every edit within about a second. It uses your example data, so your API is not needed.

If the camera does not offer to open the link, or you use an emulator, press **Copy the link** and paste it into the first screen of the [example app](/docs/demo-app#or-run-the-library-s-own-example). Some Android camera apps only open web addresses.

## In your own app

```kotlin
PanelarkClient(…, previewToken = BuildConfig.PREVIEW_TOKEN)
```

Use this only in test builds. A client with a preview token shows drafts.

## Who can see a preview

Anyone who has the code can see the draft and its example data. Press **Make a new code** to turn the old one off.

## Next

[Publish](/docs/publish) when it looks right.
