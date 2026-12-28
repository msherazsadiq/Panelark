# Troubleshooting

Find what you see, then follow the steps.

## The phone cannot reach the server

**You see:** "The Panelark server could not be reached at http://10.0.2.2:8080."

| You use | The address has to be |
| --- | --- |
| Android emulator | `http://10.0.2.2:8080` |
| iPhone simulator | `http://localhost:8080` |
| A real phone | `http://` and your computer's Wi-Fi address, such as `192.168.1.20:8080` |

1. Check that the server is running: open `http://localhost:8080/v1/info` on the computer.
2. On a real phone, open the same address with your Wi-Fi address in the phone's browser.
3. If that does not load, the computer's firewall blocks it, or the Wi-Fi keeps devices apart. Guest networks often do.

### On Android 17 or newer

The app shows **Loading** for a while and then this message, although the server runs. Android blocks apps from reaching computers nearby until you allow it.

- The demo app asks when it opens. Press **Allow**.
- Pressed it away? Open the phone's **Settings**, **Apps**, your app, **Permissions**, **Nearby devices**, and choose **Allow**.
- In your own app, [declare the permission and ask for it](/docs/install#4-allow-your-own-computer-while-developing).

## "Cleartext HTTP traffic not permitted"

Android blocks `http://`. [Allow it in debug builds](/docs/install#4-allow-your-own-computer-while-developing).

## The signature does not match

The `publicKey` in the app belongs to another project. Copy both values from the project's page again.

## I published, but nothing changed

1. Close the app fully and open it again.
2. Check that the project's page shows the version you expect.
3. Check that the `projectId` in the app is this project.
4. If you used the app right after opening it, the new version waits for the next start.

## "Nothing has been published"

A project starts as a draft. Press **Publish** once.

## A list is empty

1. The name in the editor and in `PanelarkClient` have to be the same, letter for letter.
2. The path in **Repeat** has to point to an array. For `{ "items": [] }` use `data.products.items`.
3. Print events with [`onEvent`](/docs/monitoring) to see what your backend answered.

## A component is missing on the phone

The app does not have it. Update the library, or add a [fallback](/docs/app-versions).

## Gradle sync fails

| Message has | Do this |
| --- | --- |
| "requires Android Studio" or "incompatible AGP" | Update Android Studio to 2025.3 or newer |
| "compileSdk 37" | Install Android 37 in the SDK Manager |
| "Java 17" | Settings, Build Tools, Gradle, Gradle JDK: choose 21 |
| "Could not resolve com.panelark" | [Build the library](/docs/install#1-build-the-library-on-your-computer) and add `mavenLocal()` |

## Xcode: "No such module 'Shared'"

Build once with Android Studio first, so Gradle and its tools are downloaded. Then build again in Xcode.

## "Port 8080 is in use"

Another program uses it. Stop it, or choose another port with `PORT=8090 npm run dev -w backend`, and change the port in `frontend/vite.config.ts` too.

## `npm run dev` says a syntax error

Node.js is too old. Use 22.18 or newer.

## "Open it on its own computer"

You opened Panelark from another computer, and it has no password. Set `PANELARK_PASSWORD` and start it again. Phones do not need this.

## "Panelark is not running"

The website is open, but the server behind it is not. Look at the terminal where you ran `npm run dev`, and start it again.

## I forgot the password

It is in the settings of your server, as `PANELARK_PASSWORD`. Change it there and start the server again. Your projects stay.

## Still stuck?

Look in [Questions](/docs/faq) or [ask on GitHub](/contact). Say which version of the app, library and phone you use, and include the message.
