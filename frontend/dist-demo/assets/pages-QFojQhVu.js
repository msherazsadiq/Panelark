import{m as g}from"./marked.esm-DKjyhwJX.js";import{am as x,z as j,an as N,A as E,C as $,F as R,ao as W}from"./index-CxBP5lx4.js";const O=`# Actions

An action is what happens after a tap, a change or when a screen opens. Actions run in order, from top to bottom.

\`\`\`json
"on": {
  "tap": [
    { "do": "setState", "name": "liked", "value": true },
    { "do": "toast", "text": "Saved" }
  ]
}
\`\`\`

| Event | When | On |
| --- | --- | --- |
| \`tap\` | Someone taps it | Buttons, pictures, text, icons and containers |
| \`change\` | A value changed | Inputs |
| \`screenOpen\` | The screen opens | Screens |

## All actions

<!--gen:actions-->

## If an app does not know an action

It skips that one, runs the others and reports [\`UnknownAction\`](/docs/monitoring).
`,D=`# API keys

An API key lets a script or build system read, change and publish one project.

## Make one

1. Open the project's page.
2. Under **API keys**, press **New API key** and give it a name, such as \`GitHub\`.
3. Copy it now. It is shown once.

Send it with each request:

\`\`\`bash
curl https://panelark.mycompany.com/v1/projects/$PROJECT/check \\
  -H "Authorization: Bearer $PANELARK_KEY"
\`\`\`

## What it can do

| Can | Cannot |
| --- | --- |
| Read and save the draft | Delete the project |
| Check, publish and roll back | Make or remove keys |
| List versions | Reach other projects |

:::warning Never put a key in an app
Anyone can take an app apart and read what is inside. The app needs only the project ID and public key.
:::

## Publish from GitHub

\`\`\`yaml title=".github/workflows/publish.yml"
name: Publish screens
on: workflow_dispatch
jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - run: |
          curl --fail -X POST "$URL/v1/projects/$PROJECT/publish" \\
            -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" -d '{}'
        env:
          URL: https://panelark.mycompany.com
          PROJECT: plant-shop-x7k2
          KEY: \${{ secrets.PANELARK_KEY }}
\`\`\`

## If a key leaks

Remove it on the project page. It stops working at once. Then look at **Versions**: the list shows which key published what.
`,M=`# App store rules

Both stores limit what an app may change after review. This page explains how Panelark is made to fit, and what stays your job.

:::note This is not legal advice
Rules change and reviewers decide. Read the current text yourself: [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) and [Google Play policies](https://play.google.com/about/developer-content-policy/).
:::

## The idea behind the rules

Neither store wants an app to become something else after it was reviewed. Apple's guideline 2.5.2 says apps may not download code that adds or changes features. Google Play's policy on device and network abuse says an app may not download executable code from anywhere but Google Play.

## How Panelark is made

- A published version is JSON. There is no script, formula or compiled code in it.
- Components and actions are fixed when you build your app.
- Screens can use only the sources, endpoints and functions your app registered.

## What stays your job

| Do | Do not |
| --- | --- |
| Change layout, text, offers and order | Turn a plant shop into a casino |
| Show reviewers the app as it will be | Hide a feature until review is over |
| Use the store's payment system where it is required | Publish a button that goes around it |
| Keep your privacy details correct | Add a form that asks for new kinds of data without updating them |

## For the review

Publish the version you want reviewed before you send in the app. If a reviewer asks, you can say: "The app loads its layout as data and draws it with native components that are part of the binary. It does not download code."
`,L=`# Old app versions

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

\`\`\`json
{
  "id": "map", "type": "storeMap",
  "props": { "city": "{{ data.store.city }}" },
  "fallback": {
    "id": "address", "type": "text",
    "props": { "text": "{{ data.store.address }}" }
  }
}
\`\`\`

An app without \`storeMap\` shows the address.

## When does this happen?

- You added [your own component](/docs/own-components) in a new release.
- A newer version of the library has a component the older one lacks.

An app never stops working because of an unknown part. Unknown components are left out and unknown actions are skipped.

## Screens for new apps only

If an old app cannot show a screen in any useful way, keep the old screen and make a new one. Then choose in your app which one to open with [\`PanelarkScreen\`](/docs/one-screen).
`,F=`# Backups

Two things have to be kept: the database and the secret.

## Why the secret matters

Installed apps accept only versions signed with your project's private key. That key is in the database, encrypted with \`PANELARK_SECRET\`. With only one of the two, you cannot publish to those apps. The only way out would be a new project and a new release in the store.

:::warning Keep them apart
Store the secret in a password manager, not beside the database backup. Someone with both can sign versions as you.
:::

## Back up

\`\`\`bash title="PostgreSQL" tab="PostgreSQL"
pg_dump "$DATABASE_URL" --format=custom --file=panelark-$(date +%F).dump
\`\`\`

\`\`\`bash title="Docker" tab="Docker"
docker compose exec -T db pg_dump -U panelark --format=custom panelark > panelark-$(date +%F).dump
\`\`\`

\`\`\`bash title="Built-in database" tab="Built in"
# Stop the server first.
tar -czf panelark-$(date +%F).tar.gz backend/data
\`\`\`

Run it every night. Keep a copy somewhere other than the server.

## Restore

\`\`\`bash
createdb panelark
pg_restore --dbname=panelark --no-owner panelark-2026-12-28.dump
\`\`\`

Start the server with the same \`PANELARK_SECRET\`.

## Try it once

1. Restore into an empty database on your computer.
2. Start Panelark with it and the secret.
3. Publish a project. If that works, the backup is good.
`,U=`# Set up the client

The client tells the library which project to show and where your data comes from. Make one and keep it for as long as the app runs.

## The smallest setup

\`\`\`kotlin title="MainActivity.kt"
val panelark = PanelarkClient(
    serverUrl = "https://panelark.mycompany.com",
    projectId = "plant-shop-x7k2",
    publicKey = "MFkwEwYHKoZIzj0C…",
    dataBaseUrl = "https://api.mycompany.com",
) {
    source("products.list", get("/products"))
    source("products.get", get("/products/{id}"))
    endpoint("order.create", post("/orders"))
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent { PanelarkApp(panelark) }
    }
}
\`\`\`

Your project's page has this code with your own values filled in.

## The values

| Name | What it is |
| --- | --- |
| \`serverUrl\` | Your Panelark server |
| \`projectId\` | From the project page |
| \`publicKey\` | From the project page. Every version is checked with it |
| \`dataBaseUrl\` | Your own backend. Needed for \`get\`, \`post\` and the others |
| \`authHeader\` | Returns the \`Authorization\` header for your backend |

The project ID and public key are safe to put in an app. An [API key](/docs/api-keys) is not.

## Signed-in people

\`\`\`kotlin
PanelarkClient(
    …,
    authHeader = { session.token?.let { "Bearer $it" } },
)
\`\`\`

It is called before each request to your backend, so a new token is used at once. It is never sent to the Panelark server.

## Keep one client

:::warning Do not make it inside a composable
A client made inside a composable is made again each time the screen redraws. Put it in your \`Application\`, a top-level \`val\` or your dependency injection.
:::
`,Y=`# Screens from code

You can make screens with a script instead of the editor, for example one page per city or a screen that changes every night.

A draft is JSON, so any language works. This script changes a headline and publishes.

\`\`\`ts title="nightly.ts"
const url = 'https://panelark.mycompany.com/v1/projects/plant-shop-x7k2';
const headers = {
  Authorization: \`Bearer \${process.env.PANELARK_KEY}\`,
  'Content-Type': 'application/json',
};

async function call(method: string, path = '', body?: unknown) {
  const res = await fetch(url + path, { method, headers, body: body && JSON.stringify(body) });
  const answer = await res.json();
  if (!res.ok) throw new Error(answer.message);
  return answer;
}

const { draft, rev } = await call('GET');

const title = draft.screens.welcome.layout.children
  .flatMap((n: any) => [n, ...(n.children ?? [])])
  .find((n: any) => n.id === 'title');
title.props.text = 'Today: 20% off ferns';

await call('PUT', '', { draft, rev });
const { version } = await call('POST', '/publish', { note: 'Nightly offer' });
console.log(\`Version \${version} is live\`);
\`\`\`

\`\`\`bash title="Terminal"
PANELARK_KEY=plk_… node nightly.ts
\`\`\`

## Good to know

- The checker runs as usual. A script cannot publish a broken screen.
- The script and your team share one draft. Publishing sends everything in it, including half-finished work of others. For a job that runs by itself, use a separate project.
- For text that changes often, do not publish at all. Load it from your backend as [data](/docs/lists-data).
`,B=`# Component settings

Every setting of every component, on one page. To see them working, open the [component gallery](/components).

<!--gen:components-->
`,G="# Server settings\n\nEvery setting is an environment variable.\n\n| Name | If left out | What it does |\n| --- | --- | --- |\n| `PORT` | `8080` | The port it listens on |\n| `HOST` | `0.0.0.0` | The address it listens on |\n| `DATABASE_URL` | Built-in database | A PostgreSQL address. Use one for real apps |\n| `PANELARK_SECRET` | Made for you while developing | Encrypts signing keys. At least 32 characters. Required when `NODE_ENV=production` |\n| `PANELARK_PUBLIC_URL` | Taken from the request | The address people and phones use |\n| `PANELARK_SIGNUPS` | `on` | `off` stops new accounts |\n| `PANELARK_TRUST_PROXY` | `off` | `on` when it runs behind your own web server |\n| `PANELARK_DATA_DIR` | `backend/data` | Where the built-in database and secret are kept |\n| `PANELARK_STATIC_DIR` | `frontend/dist` | The built website |\n\n## Limits\n\n| | |\n| --- | --- |\n| A draft | 5 MB |\n| A picture | 5 MB |\n| Sign-ups from one address | 20 an hour |\n| App versions remembered per project | 200 |\n\n## The built-in database\n\nWithout `DATABASE_URL` the server keeps everything in `backend/data`. It is made for trying things on your own computer. It cannot be used by two servers at once.\n",K=`# Connect your API

Show real data from your own backend and send forms to it. The phone talks to it directly.

## Name it twice

A source has the same name in two places:

| Where | What it holds |
| --- | --- |
| **Data** in the editor | The name, and an example answer to design with |
| \`PanelarkClient\` in your app | The name, and the real address |

So a screen can use only what your app allows.

\`\`\`kotlin
PanelarkClient(
    serverUrl = "https://panelark.mycompany.com",
    projectId = "plant-shop-x7k2",
    publicKey = "MFkwEwYHKoZIzj0C…",
    dataBaseUrl = "https://api.mycompany.com",
) {
    source("products.list", get("/products"))
    source("products.get", get("/products/{id}"))
    source("products.search", get("/search"))
    endpoint("order.create", post("/orders"))
    endpoint("order.cancel", delete("/orders/{id}"))
}
\`\`\`

## Where values go

| Request | \`{id}\` in the path | Other values |
| --- | --- | --- |
| \`get\`, \`delete\` | Filled in | Added to the address: \`/search?q=fern\` |
| \`post\`, \`put\`, \`patch\` | Filled in | Sent as JSON |

Values in an address are made safe, so an id with a slash or space cannot change the path.

## What your API should return

JSON with a status from 200 to 299. Any other status counts as a failure, and the person sees your error text with **Try again**. An empty answer is fine for endpoints.

## Before the API is ready

\`\`\`kotlin
source("products.list", sample("""[ { "id": "fern", "name": "Fern", "price": 12 } ]"""))
\`\`\`

## Use your own code

If you already have a repository class, a database or another HTTP library, use \`load\`:

\`\`\`kotlin
source("products.list", load {
    Json.encodeToJsonElement(repository.products())
})

endpoint("order.create", load { values ->
    repository.order(values.getValue("id").jsonPrimitive.content)
    JsonNull
})
\`\`\`

Throw an exception to report a failure.

## A new API later

A screen that needs a new source works only in app versions that have it. Release the app first, then publish the screen.
`,H=`# The demo app

A small, complete app made for your project. The server address, project ID, public key, example data and the library are already inside.

## Download it

Open your project's page, or [Downloads](/downloads), and pick one:

| Download | Opens in | For |
| --- | --- | --- |
| **Android app** | Android Studio | The quickest way to see your screens |
| **Android and iPhone app** | Android Studio, and Xcode on a Mac | Both, from the same code |

## Run it on Android

1. Unzip the file. Keep it in a folder without spaces in its path.
2. In Android Studio choose **File**, **Open**, and pick the unzipped folder.
3. Wait for the sync to finish. The first time takes a few minutes.
4. Choose **androidApp** and a device at the top, then press **Run**.

## Run it on iPhone

1. Do the first three steps above, so the build tools are ready.
2. Open \`iosApp/iosApp.xcodeproj\` in Xcode.
3. Choose a simulator and press **Run**.

For a real iPhone, first choose your team in Xcode under **Signing & Capabilities**.

## Use a real phone

The address \`10.0.2.2\` means "the computer running this emulator". A real phone needs your computer's address on the Wi-Fi.

\`\`\`kotlin title="PanelarkConfig.kt"
object PanelarkConfig {
    const val SERVER_URL = "http://192.168.1.20:8080"
    const val PROJECT_ID = "plant-shop-x7k2"
    const val PUBLIC_KEY = "MFkwEwYHKoZI…"
}
\`\`\`

On a Mac, find the address with \`ipconfig getifaddr en0\`. The phone has to be on the same Wi-Fi.

## What is inside

| File | What it is for |
| --- | --- |
| \`PanelarkConfig.kt\` | Server address, project ID and public key |
| \`DemoData.kt\` | Example data. Replace it with [your API](/docs/connect-api) |
| \`App.kt\` | Starts Panelark |
| \`sdk/\` | The library itself, as source |

## Connect it to your API

Each line in \`DemoData.kt\` has the real version above it as a comment. Swap them and pass \`dataBaseUrl\`.

\`\`\`kotlin title="DemoData.kt"
// Before
source("products.list", sample("""[ … ]"""))

// After
source("products.list", get("/products"))
\`\`\`
`,V=`# The editor

Every screen of your app sits on one canvas. Add components on the left, change them on the right, and connect screens with arrows.

## The window

| Place | What is there |
| --- | --- |
| Left, **Add** | Components, icons and pictures to drag in |
| Left, **Data** | What your app shows. Click a field to put it on the open screen |
| Left, **Layers** | All screens, and the parts of the selected one |
| Middle | The canvas |
| Right | Settings and styles of what you selected |
| Top | Theme, JSON, versions, preview and Publish |

## Add a component

Drag it from **Add** onto a screen. A blue line shows where it will land. You can also click it to put it in the selected container.

## Move things

- Drag a component inside a screen, or to another one.
- Drag a layer in the list on the left. This is easier for small or hidden parts.
- Press the arrow keys to move the selection up or down among its neighbors.

Components are placed by [rows and columns](/docs/layout), not by exact positions. That is why a screen fits every phone size.

## Change text quickly

Double-click a text or button and type.

## Add a screen

Press the plus next to **Screens**. Drag a screen by its name to move it on the canvas. Its place on the canvas has no effect on the app.

## Copy from the website

Open any [component page](/components), press **Copy for the editor**, then click a screen and paste.

## Shortcuts

| Keys | What they do |
| --- | --- |
| \`Ctrl Z\`, \`Ctrl Shift Z\` | Undo, redo |
| \`Ctrl C\`, \`Ctrl X\`, \`Ctrl V\` | Copy, cut, paste |
| \`Ctrl D\` | Duplicate |
| \`Delete\` | Remove |
| \`Shift\` and click | Select more than one |
| \`Up\`, \`Down\` | Move among neighbors |
| \`Esc\` | Select nothing |
| \`Ctrl\` and scroll | Zoom |
| \`Ctrl S\` | Save now |

On a Mac, use Command instead of Ctrl.

## First steps

The bar at the bottom walks you through your first change. Close it with the cross, and bring it back with the **i** at the top.

## Wider panels

Drag the inner edge of the left or right panel. Double-click it to go back to the usual width.

## Saving

Everything is saved by itself, as a draft. The top left shows **Saved**. If the project is open in two windows, the second one tells you to reload instead of overwriting the first.
`,z=`# Error messages

The checker looks at every screen before it is published. Each message has a code, the reason and the way to fix it.

You see these in the **Publish** window, from the [command line](/docs/testing) and in answers from the [HTTP API](/docs/http-api). Click one in the editor to go to the component.

<!--gen:errors-->
`,q=`# Questions

Short answers to what people ask first.

## Is it allowed in the app stores?

Panelark sends data, not code, and draws it with components that are already in your app. Both stores have rules about what may change after review. Read [App store rules](/docs/app-stores).

## Is it a web view?

No. Every component is drawn natively with Compose. There is no HTML on the phone.

## Is it free?

Yes. The server, the editor and the library are open source under the Apache License 2.0. You can use them in commercial apps. You pay only for your own server.

## Do you see my users' data?

No. The app gets your data straight from your backend. The Panelark server is yours too, and it only learns which app versions are in use.

## What if the Panelark server is down?

People see the last version saved on their phone. New versions wait. See [Without internet](/docs/offline).

## Does it make my app slower?

The saved version is shown at once and the check happens afterwards. Long lists draw only what is visible. As with any app, large pictures are the usual cause of slowness.

## Can I use it for only one screen?

Yes. Use [\`PanelarkScreen\`](/docs/one-screen).

## Can I add logic, such as a price calculation?

Not in a screen. Do it in your backend and send the result, or [call a function](/docs/native-functions) in your app.

## Does it work with SwiftUI, Flutter or React Native?

Not directly. The library is for Compose. Native iPhone apps can [include a Compose module](/docs/iphone).

## Can my team work on one project together?

One account owns a project for now. Teams and roles are not built yet.

## Can I test a change on 10% of people first?

Not yet. Every installed app gets the newest version.

## Which languages can my app have?

Text is written in the screen, so one project has one language. For several, load the text from your backend as data, or use a project per language. Right-to-left layouts follow the phone's setting.

## Can I export my screens?

Yes. **JSON** in the editor shows every screen, and the [HTTP API](/docs/http-api) returns the whole draft.

## Can I use my own font?

Not yet. Apps use the phone's own font.
`,J=`# See how a screen works

Flow shows one screen as connected steps. Data comes in from your API on the left. On the right you see what happens after each tap.

Press **Flow** at the top of the editor, then choose a screen on the left.

## Read it

| You see | It is |
| --- | --- |
| A yellow box on the left | A [source](/docs/lists-data) this screen loads. It shows the address and the fields |
| The tall box | The screen, with everything on it that can start something |
| A box to the right | A step, such as **Open a screen** or **Send a form** |
| A green line | What happens when your backend says yes |
| A red line | What happens when it does not |

Steps run from left to right.

## Load data

Drag a source from the left onto the screen, or press **Load data from your API**. Click its box to change the address, the values it sends and the texts people see while it loads.

To get an example answer, enter the full address of your API and press **Get**. If the browser is not allowed to read it, open the address yourself and paste the answer.

Then go to **Design** and click a field under **Data** to show it.

## Add a step

- Press a **plus** and choose what should happen.
- Or drag a step from the left onto a plus.
- Point at a line between two steps to find a plus there too.

Click a step to change it. Press Delete to remove it.

## Example: an order

1. Go to **Flow** and find your button on the screen's box.
2. Press the plus behind it and choose **Send a form**. Choose the endpoint, such as \`order.create\`.
3. Behind **Works**, add **Show a message** with "Thank you", then **Go back**.
4. Behind **Fails**, add **Show a message** with "That did not work. Try again."

Try it with **Preview** before you publish.

## Good to know

- Flow and **Actions** in Design are the same thing. Change it in either place.
- You can drag boxes around to see better. It does not change the app, and they return to their place when you open the screen again.
- There are no steps for calculations or conditions. Do that in your backend, or show and hide parts with a [show-if test](/docs/values#show-if).
`,X=`# Forms

Collect what people type, check it and send it to your backend.

## 1. Add inputs

Drag in a [text field](/components/text-field), [switch](/components/switch), [checkbox](/components/checkbox) or [select](/components/select). Each needs a **state value** to write to. Choose one, or make a new one, in the panel on the right.

## 2. Name the endpoint

Open **Data** on the left, press **Add or edit data** and add an endpoint, such as \`order.create\` with POST and \`/orders\`. Your app has to know it too:

\`\`\`kotlin
endpoint("order.create", post("/orders"))
\`\`\`

## 3. Send it

Select the button and open **Actions** and choose **Send a form**.

\`\`\`json
{
  "do": "submit",
  "endpoint": "order.create",
  "values": { "id": "{{ params.productId }}", "note": "{{ state.note }}" },
  "onSuccess": [{ "do": "toast", "text": "Order sent" }, { "do": "back" }],
  "onError": [{ "do": "toast", "text": "That did not work. Try again." }]
}
\`\`\`

Leave out \`values\` to send every state value of the screen. The button cannot be tapped again until your backend answers.

## Ask for more only when needed

Give a component a **Show if** test:

\`\`\`json
{ "id": "note", "type": "textField", "bind": "note", "showIf": { "value": "state.gift", "equals": true } }
\`\`\`

## Check what people typed

Show the button only when the field is filled:

\`\`\`json
"showIf": { "value": "state.email", "empty": false }
\`\`\`

:::warning Always check again in your backend
Anyone can send anything to an address on the internet. A screen helps honest people fill in a form. It does not protect your backend.
:::

## Passwords

Use a text field with the **password** keyboard. What is typed goes from the phone straight to your endpoint. Panelark does not see it.
`,Q=`# Words used here

Short explanations of the words in the editor and these pages.

| Word | Meaning |
| --- | --- |
| **Action** | What happens after a tap or a change, such as opening a screen |
| **App version** | A release of your app in the store, such as 2.1 |
| **Arrow** | A line in the editor from a component to a screen. It is a Go to screen action |
| **Bind** | Connects an input to a state value |
| **Component** | One piece of a screen, such as a button |
| **Container** | A component that holds others, such as a row |
| **Draft** | What you see in the editor. Phones do not get it until you publish |
| **Endpoint** | A named place in your backend that forms send to |
| **Fallback** | What an older app draws when it does not know a component |
| **Lookup** | A value between \`{{ }}\`, filled in on the phone |
| **Param** | A value passed to a screen when it opens |
| **Public key** | What the app checks signatures with. It is not a secret |
| **Rollback** | Publishing an earlier version again |
| **Source** | A named place in your backend that screens get data from |
| **State** | Values that belong to an open screen, such as typed text |
| **Theme** | The project's colors and corners |
| **Version** | A published set of screens. The number only goes up |
`,Z=`# How it works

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

\`\`\`json title="A screen"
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
\`\`\`

The library knows how to draw \`text\`. It cannot run anything that arrives from the server, and there is no way to put a formula or a script in a screen. That is also what [app store rules](/docs/app-stores) ask for.

## Your data takes another road

Screens name a source, such as \`products.list\`. Only your app knows its address. So a screen cannot send someone's data to a new place, and Panelark never sees products, orders or logins.
`,ee=`# HTTP API

The same addresses the editor and the library use. Send and receive JSON.

## Signing in

Use an [API key](/docs/api-keys): \`Authorization: Bearer plk_…\`. The addresses for phones need nothing.

## For your scripts

| Request | What it does |
| --- | --- |
| \`GET /v1/projects/:id\` | The project and its draft |
| \`PUT /v1/projects/:id\` | Saves the draft. Send \`{ "draft": …, "rev": 12 }\` |
| \`GET /v1/projects/:id/check\` | Problems, changes and app versions |
| \`POST /v1/projects/:id/publish\` | Publishes the draft. Send \`{ "note": "…" }\` |
| \`POST /v1/projects/:id/rollback\` | Goes back. Send \`{ "to": 5 }\` |
| \`GET /v1/projects/:id/versions\` | All versions |

\`rev\` goes up with each save. If yours is old, the answer is 409 and nothing is overwritten.

\`\`\`json title="Answer to publish"
{ "version": 8, "publishedAt": "2026-12-28T15:04:05.000Z" }
\`\`\`

## For phones

| Request | What it does |
| --- | --- |
| \`GET /v1/projects/:id/release\` | The newest version, signed |
| \`GET /v1/preview/:token\` | The draft, signed and marked as a draft |
| \`GET /v1/assets/:id\` | A picture |

\`\`\`json title="A signed version"
{ "keyId": "9f2c61d0a4be", "payload": "eyJwcm9qZWN0Ijoi…", "signature": "MEUCIQD…" }
\`\`\`

\`payload\` is base64 of the exact bytes that were signed. Check \`signature\` (ECDSA P-256 with SHA-256, DER) over those bytes before you read them.

Send \`If-None-Match\` with the last \`ETag\`. The answer is 304 when nothing changed.

## When something is wrong

\`\`\`json title="Status 422"
{ "error": "has-errors", "message": "2 problems have to be fixed before publishing.", "issues": [ … ] }
\`\`\`

| Status | Meaning |
| --- | --- |
| 400 | The request is not right |
| 401 | Not signed in, or the key is wrong |
| 403 | The key may not do this |
| 404 | There is nothing there, or it is not yours |
| 409 | Someone else changed it first |
| 422 | The draft has problems |
| 429 | Too many tries. Wait |
`,ne=`# Pictures and icons

Upload pictures in the editor, or use addresses from your own data. Icons come with the library.

## Upload a picture

1. Select an [image](/components/image) and press the upload button beside **Picture**.
2. Choose a PNG, JPEG, WebP or GIF of up to 5 MB.
3. Write a short **Description** for people who use a screen reader.

It gets an address like \`asset:3f9c…\`. The same picture never changes, so phones keep it.

## A picture from your data

\`\`\`json
{ "id": "photo", "type": "image", "props": { "src": "{{ item.photo }}", "alt": "{{ item.name }}" } }
\`\`\`

Your backend has to return a full address that starts with \`https://\`.

## Make them fast

- Save at about twice the size it is shown. A picture that is 180 dp high needs about 400 pixels.
- WebP is usually the smallest.
- Give the image a height, so the screen does not jump when it loads.

GIFs show their first frame only.

## Icons

Icons are lines that take any theme color.

<!--gen:icons-->
`,te=`# Add the library

Add Panelark to an app you already have. It works with Compose on Android, and with Compose Multiplatform on Android and iPhone.

## What your app needs

| | Version |
| --- | --- |
| Android | 7.0 (API 24) or newer |
| compileSdk | 37 |
| Kotlin | 2.4 |
| Compose Multiplatform | 1.11, or the matching Jetpack Compose |
| iPhone | Compose Multiplatform, 64-bit devices |

An app that still uses XML views can use it too. Put \`PanelarkScreen\` inside a \`ComposeView\`.

## 1. Build the library on your computer

:::note Until it is on Maven Central
The first public release has not been made. Until then you build the library once and Gradle finds it on your computer.
:::

\`\`\`bash title="Terminal"
git clone https://github.com/msherazsadiq/Panelark-Mobile.git
cd Panelark-Mobile
./gradlew :panelark-compose:publishToMavenLocal
\`\`\`

## 2. Add it to your app

\`\`\`kotlin title="settings.gradle.kts"
dependencyResolutionManagement {
    repositories {
        google()
        mavenCentral()
        mavenLocal()
    }
}
\`\`\`

\`\`\`kotlin title="app/build.gradle.kts" tab="Android"
dependencies {
    implementation("com.panelark:panelark-compose:0.1.0")
}
\`\`\`

\`\`\`kotlin title="shared/build.gradle.kts" tab="Multiplatform"
kotlin {
    sourceSets {
        commonMain.dependencies {
            implementation("com.panelark:panelark-compose:0.1.0")
        }
    }
}
\`\`\`

## 3. Allow the internet

\`\`\`xml title="AndroidManifest.xml"
<uses-permission android:name="android.permission.INTERNET" />
\`\`\`

## 4. Allow your own computer, while developing

Android and iOS block addresses that start with \`http://\`. Your real server uses \`https://\`, so allow it only in debug builds.

\`\`\`xml title="src/debug/AndroidManifest.xml" tab="Android"
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <application android:usesCleartextTraffic="true" />
</manifest>
\`\`\`

\`\`\`xml title="Info.plist" tab="iPhone"
<key>NSAppTransportSecurity</key>
<dict>
    <key>NSAllowsLocalNetworking</key>
    <true/>
</dict>
\`\`\`

## Next

[Set up the client](/docs/client).
`,oe=`# iPhone apps

On iPhone, Panelark works through Compose Multiplatform. The same screens and the same Kotlin setup are used on both phones.

## What you need

A Mac, Xcode, Android Studio and a Compose Multiplatform app. The quickest start is the [Android and iPhone demo app](/docs/demo-app).

## Show it from Swift

\`\`\`kotlin title="shared/src/iosMain/kotlin/Main.kt"
fun MainViewController() = ComposeUIViewController {
    PanelarkApp(panelark)
}
\`\`\`

\`\`\`swift title="ContentView.swift"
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
\`\`\`

## What is different on iPhone

| | Android | iPhone |
| --- | --- | --- |
| Going back | System back button or gesture, and the arrow | The arrow in the [top bar](/components/top-bar) |
| Your computer's address | \`10.0.2.2\` in an emulator | \`localhost\` in a simulator |
| Fonts | The phone's font | The phone's font |

:::warning Add a back arrow
There is no system back button on iPhone. Turn on **Back arrow** in the top bar of every screen that opens from another one.
:::

## An app written only in Swift

There is no SwiftUI version. You can add a Compose Multiplatform module to a Swift app and show Panelark screens with the code above.
`,ae="# Kotlin API\n\nEverything public in `com.panelark`.\n\n## PanelarkApp\n\n```kotlin\n@Composable\nfun PanelarkApp(\n    panelark: PanelarkClient,\n    modifier: Modifier = Modifier.fillMaxSize(),\n    dark: Boolean = isSystemInDarkTheme(),\n)\n```\n\nThe whole app, beginning at its start screen.\n\n## PanelarkScreen\n\n```kotlin\n@Composable\nfun PanelarkScreen(\n    panelark: PanelarkClient,\n    screen: String,\n    params: Map<String, String> = emptyMap(),\n    modifier: Modifier = Modifier.fillMaxSize(),\n    dark: Boolean = isSystemInDarkTheme(),\n)\n```\n\nOne screen, inside [your own app](/docs/one-screen).\n\n## PanelarkClient\n\n```kotlin\nclass PanelarkClient(\n    serverUrl: String,\n    projectId: String,\n    publicKey: String,\n    dataBaseUrl: String? = null,\n    authHeader: suspend () -> String? = { null },\n    previewToken: String? = null,\n    setup: PanelarkSetup.() -> Unit = {},\n)\n```\n\nThrows `IllegalArgumentException` when an address does not start with `https://`. Plain `http://` is accepted only for your own computer and addresses on a local network.\n\n## PanelarkSetup\n\n| Function | What it does |\n| --- | --- |\n| `source(name, from)` | Data that screens can show |\n| `endpoint(name, to)` | Somewhere forms can send to |\n| `native(name) { args -> }` | A function a button can call |\n| `component(name) { node -> }` | Your own component |\n| `onEvent { event -> }` | Hears about updates and problems |\n\nWhere data comes from:\n\n| Function | Request |\n| --- | --- |\n| `get(path)`, `delete(path)` | Extra values go in the address |\n| `post(path)`, `put(path)`, `patch(path)` | Extra values are sent as JSON |\n| `load { values -> }` | Your own code. Returns a `JsonElement` |\n| `sample(json)` | Always the same answer |\n\n## PanelarkNode\n\n| | |\n| --- | --- |\n| `id`, `type` | From the screen |\n| `props` | Settings as a `JsonObject`, lookups filled in |\n| `text(name)`, `number(name)` | One setting, or `null` |\n| `onTap()` | Runs the tap actions |\n\n## PanelarkEvent\n\n`Updated(version)`, `UpdateRefused(reason)`, `DataFailed(name, reason)`, `UnknownComponent(type, screen)`, `UnknownAction(action, screen)`, `ActionFailed(action, reason)`. See [Watch for problems](/docs/monitoring).\n",se=`# Lay out a screen

Screens are made of columns and rows inside each other. This page shows how to get the layout you have in mind.

<!--diagram:tree-->

## Start with columns and rows

A [column](/components/column) places things under each other. A [row](/components/row) places them side by side. Most screens are a column with a few rows in it.

## Space

| You want | Use |
| --- | --- |
| The same space between all children | **Gap** on the container |
| Space around the content | **Padding** on the container |
| More space in one place | A [spacer](/components/spacer) |

All sizes are in dp, so they look the same on every screen density.

## Width and height

| Value | Meaning |
| --- | --- |
| **Fill** | As wide or tall as the container |
| **Fit** (\`wrap\`) | As big as its content |
| A number | Exactly that many dp |

Containers, pictures and inputs fill the width by themselves. Text, icons, badges and buttons fit their content. Set a button to **Fill** to make it as wide as the screen.

## Share a row

Give children a **weight**. Two children with a weight of 1 each get half. With weights 1 and 2, they get a third and two thirds.

\`\`\`json
{ "id": "actions", "type": "row", "style": { "gap": 10 }, "children": [
  { "id": "save", "type": "button", "props": { "text": "Save" }, "style": { "weight": 1 } },
  { "id": "buy", "type": "button", "props": { "text": "Buy" }, "style": { "weight": 1 } }
] }
\`\`\`

## Line things up

- **Align** moves children across: left, middle or right in a column; top, middle or bottom in a row.
- **Spread** moves them along: at the start, middle or end, or pushed apart.

## Put something on top

Use a [stack](/components/stack) for a badge on a picture or text over a photo. It is the only place where x and y work.

:::warning Free positions do not adapt
A label placed 300 dp from the left can fall off a small phone. Pick the nearest corner in **Position**, then move it a little with x and y.
:::

## Things that stay in place

A top bar, bottom tabs and a bottom sheet stay in place when they are directly in the screen. Everything else scrolls.
`,re=`# Lists and data

Show products, messages or anything else from your backend.

## 1. Name the source

Open **Data** on the left, press **Add or edit data**, then **Add source**, and enter a name such as \`products.list\`, and its path. Then press **Example** and paste a real response from your API. The editor draws your screens with it. It is never published.

## 2. Put it on a screen

Select a screen, then click **Add as a list** in **Data**, or click one field. The editor loads the data on that screen and adds the components for you. The next two steps show what it did, so you can also do it by hand.

## Load it by hand

Select the screen. Under **Data**, add \`products\` and choose \`products.list\`. The answer is now \`data.products\` on this screen.

## Show a list by hand

Drag in a [list](/components/list) and choose \`data.products\` under **Repeat**. Everything inside it is drawn once per item, and \`item\` is the current one:

\`\`\`json
{
  "id": "plants", "type": "list",
  "props": { "columns": 2 },
  "repeat": { "items": "data.products", "as": "item", "key": "id" },
  "children": [
    { "id": "name", "type": "text", "props": { "text": "{{ item.name }}" } },
    { "id": "price", "type": "text", "props": { "text": "\${{ item.price }}" } }
  ]
}
\`\`\`

\`key\` is a field that is different for each item. It helps the phone keep its place when the list changes.

## Show one thing

A details screen loads one item with a param:

\`\`\`json
"data": { "product": { "source": "products.get", "params": { "id": "{{ params.productId }}" } } }
\`\`\`

## While it loads, when it is empty, when it fails

Set a text for each on the screen's data. If you leave them out, people see "Loading…", "Nothing here yet." and "This could not be loaded." with a **Try again** button.

## Load it again

Use the action **Reload data**, for example after a form was sent. If it fails, what was on the screen stays.

## If your data has another shape

A list needs an array. If your API answers with \`{ "items": [ … ] }\`, use \`data.products.items\`. For anything more, change the shape in the app:

\`\`\`kotlin
source("products.list", load { api.products().toPanelarkJson() })
\`\`\`

## Long lists

A list placed directly in the screen draws only what is visible, so thousands of rows are fine. Loading page by page is not supported yet.
`,ie=`# Watch for problems

Hear about updates and failures from inside the app, and send them to the tools you already use.

\`\`\`kotlin
PanelarkClient(…) {
    onEvent { event ->
        when (event) {
            is PanelarkEvent.Updated -> log("Screens version \${event.version}")
            is PanelarkEvent.UpdateRefused -> report("Refused: \${event.reason}")
            is PanelarkEvent.DataFailed -> report("\${event.name}: \${event.reason}")
            is PanelarkEvent.UnknownComponent -> report("\${event.type} on \${event.screen}")
            is PanelarkEvent.UnknownAction -> report("\${event.action} on \${event.screen}")
            is PanelarkEvent.ActionFailed -> report("\${event.action}: \${event.reason}")
        }
    }
}
\`\`\`

| Event | Do something? |
| --- | --- |
| \`Updated\` | No. Good to add to your crash reports |
| \`UpdateRefused\` | Yes. The app does not trust what it got. Check the public key |
| \`DataFailed\` | If there are many. Your backend may be down |
| \`UnknownComponent\` | An old app met something new. Add a fallback |
| \`UnknownAction\` | The same, for a button |
| \`ActionFailed\` | A link or one of your functions did not work |

## On the server

The server prints one line per error. \`GET /v1/info\` answers with status 200 when it is running, which is useful for an uptime check.

:::note No tracking
The library sends no analytics. The server learns the app version, library version, platform and which components the app can draw. Nothing about the person or phone.
:::
`,he=`# Call your own functions

Let a button in Panelark do something only your app can do: open the camera, start a payment, go to one of your own screens.

## Register it

\`\`\`kotlin
PanelarkClient(…) {
    native("startCheckout") { args ->
        val cart = args.getValue("cartId").jsonPrimitive.content
        checkout.start(cart)
    }
}
\`\`\`

The function can be \`suspend\`. The next action waits until it is done.

## Use it

1. In the editor open **Data**, press **Add or edit data** and, under **From your app**, add \`startCheckout\`.
2. Select a button, open **Actions** and choose **Run app code**.
3. Add the values to pass.

\`\`\`json
{ "do": "native", "name": "startCheckout", "args": { "cartId": "{{ data.cart.id }}" } }
\`\`\`

## If it fails

An exception does not stop the app. You hear about it in [\`onEvent\`](/docs/monitoring). In an app that does not have the function, the button skips it.

:::warning Treat the values as input
They come from a screen that your team publishes, not from your code. Check them like any other input, and do not register functions that could do harm if called at the wrong time.
:::
`,de=`# Connect screens

An arrow on the canvas is the navigation in the app. Draw one and tapping that component opens the other screen.

## Draw an arrow

1. Point at a button, picture, card or any other component that can be tapped. Dots appear on its four sides.
2. Drag any dot onto another screen.
3. A small window opens on the arrow. Change what the tap does, which screen it opens or what it passes.

Drop the arrow on empty space to make a new screen there, or to choose something else, such as **Go back** or **Show a message**.

Click an arrow to open its window again. Press Delete to remove it.

## Pass a value

A details screen has to know what was tapped.

1. Select the details screen. Under **Values it needs**, add \`productId\`.
2. Click the arrow. Under **Pass**, set \`productId\` to \`{{ item.id }}\`.
3. On the details screen, use \`{{ params.productId }}\` for its data.

\`\`\`json
{ "do": "navigate", "to": "product_details", "params": { "productId": "{{ item.id }}" } }
\`\`\`

If a screen needs a value and an arrow does not pass it, the editor stops you before publishing.

## Go back

Turn on **Back arrow** in the [top bar](/components/top-bar), or use the action **Go back**. On Android the system back button works too.

## Tabs

Put [bottom tabs](/components/bottom-tabs) with the same items on each main screen. A tab starts fresh: going back from it leaves the app instead of returning to the last tab.

## Sheets

A [bottom sheet](/components/sheet) belongs to one screen. Add it directly to the screen, then open it with the action **Open sheet**.

## Links

**Open link** opens a web page in the browser. It accepts addresses that start with \`https://\`, \`http://\`, \`mailto:\` and \`tel:\`.
`,le=`# Without internet

The app opens with the last version it got, even with no network.

| Situation | What people see |
| --- | --- |
| Opened before, no network | The last screens at once. Data shows your error text and **Try again** |
| First time, no network | A message and **Try again** |
| Panelark server is down | The same as no network. Nothing breaks |
| Your backend is down | The screens, with your error text where the data would be |

## What is kept on the phone

- The last published version, with its signature. It is checked again each time.
- Pictures, only while the app is open.

Your data is not saved by Panelark. If it has to work offline, load it from your own database:

\`\`\`kotlin
source("products.list", load { database.products().toJson() })
\`\`\`

## Ship screens inside the app

There is no way yet to put a first version inside the app itself. The first start after installing needs a connection.
`,pe=`# Use it for one screen

You do not have to give Panelark the whole app. Show one of its screens inside an app you wrote yourself.

\`\`\`kotlin
composable("offers") {
    PanelarkScreen(panelark, screen = "offers")
}
\`\`\`

\`screen\` is the screen's id. You can see it under the name when you select a screen in the editor.

## Pass values in

\`\`\`kotlin
PanelarkScreen(
    panelark,
    screen = "product_details",
    params = mapOf("productId" to product.id),
)
\`\`\`

The screen reads it as \`{{ params.productId }}\`.

## Go back to your own screens

Give Panelark a function to call, then choose it as the action of a button.

\`\`\`kotlin title="Your app"
PanelarkClient(…) {
    native("openCheckout") { args ->
        navigator.navigate("checkout")
    }
}
\`\`\`

In the editor, select the button, open **Actions**, choose **Run app code** and enter \`openCheckout\`. See [Call your own functions](/docs/native-functions).

## Inside XML views

\`\`\`kotlin
findViewById<ComposeView>(R.id.offers).setContent {
    PanelarkScreen(panelark, "offers")
}
\`\`\`

## Good to know

- Arrows still work. They open screens inside the same area.
- The back button first goes back inside Panelark, then to your app.
- Use the same client for every screen, so they share pictures.
`,ce=`# What Panelark is

Panelark lets your team design app screens on the web and publish them to an Android or iPhone app that people already have, without a new store release.

You add one library to your app and release it once. After that, layouts, text, colors, pictures and navigation can change whenever you press Publish.

<!--diagram:system-->

## The three parts

| Part | What it does |
| --- | --- |
| **Web editor** | Your team places components, connects screens with arrows and presses Publish. |
| **Panelark server** | Checks each version, gives it a number, signs it and hands it to phones. |
| **Library** | Lives in your app. Checks the signature, draws native Compose components and fills them with data from your own backend. |

## What you can change without a release

| Without a release | Needs a release |
| --- | --- |
| Layout, text, colors, pictures | New Kotlin or Swift code |
| Which screens exist and how they connect | A new source or endpoint the app has not registered |
| Forms, sheets, tabs, conditions | A new component of your own |
| Going back to an earlier version | New app permissions |

## Is it a good fit?

It works well for screens that change often: home pages, offers, onboarding, catalogs, forms, settings and help. It is not made for games, video editors, maps with heavy interaction or anything that needs its own drawing. You can mix both, because [one screen](/docs/one-screen) can live inside an app you wrote yourself.

:::note Where the project stands
Panelark is new, at version 0.1. The library is not on Maven Central yet, and there is no hosted service, so you [run the server yourself](/docs/self-host). Try it on something small first.
:::

## Where to go next

- [Quickstart](/docs/quickstart): from nothing to a change on a phone
- [How it works](/docs/how-it-works): what happens after Publish
- [Components](/components): all 20, live
`,ue=`# Your own components

Draw something Panelark does not have, such as a map or a chart, and place it from the editor.

## 1. Register it in your app

\`\`\`kotlin
PanelarkClient(…) {
    component("storeMap") { node ->
        StoreMap(
            city = node.text("city") ?: "",
            zoom = node.number("zoom") ?: 12.0,
            onPinClick = { node.onTap() },
        )
    }
}
\`\`\`

\`node\` gives you the settings, with every lookup already filled in.

| | |
| --- | --- |
| \`node.text("city")\` | A setting as text |
| \`node.number("zoom")\` | A setting as a number |
| \`node.props\` | All settings, as JSON |
| \`node.onTap()\` | Runs the actions chosen in the editor |

## 2. Add it to the project

In the editor open **Data**, press **Add or edit data** and, under **From your app**, add \`storeMap\` to your components. It now appears under **Add**.

## 3. Place it

Drag it in like any other component. The canvas shows a box with its name, because the editor cannot run your Kotlin code. Size, padding and background work as usual.

## Older apps do not have it

Give it a [fallback](/docs/app-versions#add-a-fallback), so people who have not updated see something useful.

:::tip Keep it small
Register the map, not the whole page with a map on it. Then the rest of the page can still change without a release.
:::
`,me=`# Preview on a phone

See your draft on a real phone while you edit it, before anyone else does.

## In the browser

Press **Preview**. The phone picture works: taps, forms, sheets and tabs, with your example data. The moon shows dark mode.

## On a phone

1. Run the [demo app](/docs/demo-app) on the phone once.
2. In the editor press **Preview**.
3. Scan the code with the phone's camera and open the link.

The app now follows every edit within about a second. It uses your example data, so your API is not needed.

If the camera does not offer to open the link, copy it and paste it into the demo app's first screen. Some Android camera apps only open web addresses.

## In your own app

\`\`\`kotlin
PanelarkClient(…, previewToken = BuildConfig.PREVIEW_TOKEN)
\`\`\`

Use this only in test builds. A client with a preview token shows drafts.

## Who can see a preview

Anyone who has the code can see the draft and its example data. Press **Make a new code** to turn the old one off.

## Next

[Publish](/docs/publish) when it looks right.
`,we=`# Publish

Publishing sends the draft to every installed app, as a new version.

## Before you press it

Press **Publish** and look at the three lists.

| List | What it tells you |
| --- | --- |
| **Ready to publish** | Problems that stop you, and warnings that do not. Click one to go to it |
| **What changes** | Screens that were added, changed or removed since the last version |
| **Installed apps** | Each app version in use, and what it will show |

Write a short note for your team. It appears in the list of versions.

## When people get it

A phone asks when the app opens. If it has the last version it shows that, gets the new one and switches at once, unless the person has already started using the app. Then the new version waits for the next time.

## Two people at once

If someone else changed the draft after you opened the Publish window, the server asks you to check again. It never publishes something you have not seen.

## From a build system

Use an [API key](/docs/api-keys) to publish without the editor.

\`\`\`bash
curl -X POST https://panelark.mycompany.com/v1/projects/$PROJECT/publish \\
  -H "Authorization: Bearer $PANELARK_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{ "note": "New winter offers" }'
\`\`\`

:::tip Something is wrong
[Go back to an earlier version](/docs/rollback). It takes two clicks.
:::
`,ye=`# Quickstart

Run Panelark on your computer, open the demo app on a phone and change it without building it again. It takes about 20 minutes, most of it Gradle's first download.

<!--diagram:journey-->

## Before you begin

- Node.js 22.18 or newer. Check with \`node -v\`.
- Android Studio 2025.3 or newer, with an emulator or an Android phone.

## 1. Start the server and the website

\`\`\`bash title="Terminal"
git clone https://github.com/msherazsadiq/Panelark.git
cd Panelark
npm install
npm run dev
\`\`\`

Open \`http://localhost:5173\`. The database is built in, so there is nothing else to install.

## 2. Create a project

1. Choose **Sign in**, then create an account. It is stored on your computer.
2. Press **New project** and keep **Plant shop**. You get three connected screens with example data.
3. Press **Publish**, then **Publish** again. This is version 1.

## 3. Get the demo app

1. Open the project's page and choose **Android app** under **Try it on a phone**.
2. Unzip it and open the folder in Android Studio.
3. Wait for the sync, choose an emulator and press **Run**.

The plant shop opens. Your project ID and public key were already inside the zip.

## 4. Change it

1. In the editor, click the headline and type something else.
2. Press **Publish**.
3. Close the app and open it again.

The new headline is there, and you did not build anything.

:::tip See edits as you make them
Press **Preview** in the editor and scan the code with the phone. The app follows every edit before you publish. See [Preview on a phone](/docs/preview).
:::

## If it did not work

| What you see | What to do |
| --- | --- |
| "The Panelark server could not be reached" | Keep \`npm run dev\` running. On a real phone, use [your computer's address](/docs/troubleshooting#the-phone-cannot-reach-the-server). |
| "Nothing has been published" | Press Publish in the editor once. |
| Gradle sync fails | Check that Android Studio is 2025.3 or newer. See [Troubleshooting](/docs/troubleshooting). |

## Next

- [Add Panelark to your own app](/docs/install)
- [Show data from your API](/docs/connect-api)
`,ge=`# Release notes

What changed in each version.

## 0.1.0

The first version. It is not on Maven Central yet.

**Editor and server**

- Canvas with drag and drop, arrows, layers, undo, copy and paste
- A Flow view that shows data and taps as connected steps
- 20 components and 10 actions, with live examples to copy
- Themes with light and dark colors
- Checks before publishing, including installed app versions
- Signed versions, notes and going back
- Preview in the browser and on a phone
- API keys and an HTTP API
- Runs with a built-in database or PostgreSQL

**Library**

- Android 7 and newer, and iPhone through Compose Multiplatform
- Works without internet after the first start
- Your own components, functions and data sources

**Known limits**

- No teams or roles
- No custom fonts
- No loading of lists page by page
- On iPhone, going back needs the arrow in the top bar
`,fe=`# Go back to an earlier version

If a version has a mistake, put the last good one back.

1. Open the project and press **Versions**.
2. Find the version you want and press **Go back to this**.
3. Confirm.

Phones get it the next time they open the app, the same as any other version.

## It is a new version

Going back from 7 to 5 makes version 8 with the content of 5. Numbers only go up, and a phone refuses a number lower than the one it has. This way nobody can trick a phone into showing an old version.

## Your draft stays

Going back changes what phones show, not what is in the editor. Fix the mistake in the draft, then publish it.

## From a script

\`\`\`bash
curl -X POST https://panelark.mycompany.com/v1/projects/$PROJECT/rollback \\
  -H "Authorization: Bearer $PANELARK_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{ "to": 5 }'
\`\`\`
`,be=`# Screen format

A screen is a JSON file. The editor writes it for you. Use this page when you write or read one yourself.

## A screen

\`\`\`json title="products.json"
{
  "format": 1,
  "id": "products",
  "title": "Products",
  "params": [],
  "data": {
    "products": { "source": "products.list", "empty": "No plants yet." }
  },
  "state": { "filter": "All" },
  "layout": { "id": "root", "type": "column", "children": [] }
}
\`\`\`

| Field | Needed | What it is |
| --- | --- | --- |
| \`format\` | Yes | Always \`1\` |
| \`id\` | Yes | Small letters, numbers and \`_\`. Arrows use it |
| \`title\` | No | Its name in the editor |
| \`params\` | No | Names of values that must be passed in |
| \`data\` | No | What to load, by name |
| \`state\` | No | Values people can change, with their first value |
| \`layout\` | Yes | The outermost component, a column |
| \`on.screenOpen\` | No | Actions to run when it opens |

## Data

| Field | What it is |
| --- | --- |
| \`source\` | The name your app registered |
| \`params\` | Values to send with it |
| \`loading\`, \`empty\`, \`error\` | Texts to show |

## A component

| Field | Needed | What it is |
| --- | --- | --- |
| \`id\` | Yes | Different for each component on the screen |
| \`type\` | Yes | [Which component](/docs/components) |
| \`props\` | No | Its settings |
| \`style\` | No | [How it looks](/docs/styles) |
| \`children\` | No | Components inside a container |
| \`repeat\` | No | For lists: \`items\`, \`as\` and \`key\` |
| \`bind\` | No | For inputs: the state value |
| \`showIf\` | No | [When to show it](/docs/values#show-if) |
| \`on\` | No | [Actions](/docs/actions) for \`tap\` and \`change\` |
| \`fallback\` | No | What [older apps](/docs/app-versions) draw instead |

## The app file

\`\`\`json title="app.json"
{
  "format": 1,
  "id": "plant-shop",
  "name": "Plant shop",
  "start": "welcome",
  "screens": ["welcome", "products", "product_details"],
  "theme": { "colors": { "primary": "#18181B" }, "dark": { "primary": "#FFFFFF" }, "radius": 14 },
  "sources": ["products.list", "products.get"],
  "endpoints": ["order.create"]
}
\`\`\`

## Help while you type

The repository has JSON schemas in \`format/schema\`. Point your code editor at them to get suggestions and errors:

\`\`\`json title=".vscode/settings.json"
{
  "json.schemas": [
    { "fileMatch": ["screens/*.json"], "url": "./format/schema/screen.schema.json" },
    { "fileMatch": ["app.json"], "url": "./format/schema/app.schema.json" }
  ]
}
\`\`\`
`,ke=`# Security

What protects your app and your data, and what you have to do yourself.

## Published versions

- Each project has its own key pair (ECDSA, P-256).
- The private key is encrypted in the database with \`PANELARK_SECRET\`.
- The app checks the signature over the exact bytes before it reads anything in them.
- It refuses a version for another project, a draft and an older number.

## Screens cannot run code

They are data. The library has a fixed list of components and actions. Links open only \`https\`, \`http\`, \`mailto\` and \`tel\` addresses. Screens name sources; the app holds the addresses.

## Accounts

- Passwords are stored as scrypt hashes.
- Sessions use a cookie that scripts cannot read, and last 30 days.
- Repeated wrong passwords are slowed down.
- API keys are stored as hashes and belong to one project.

## What you have to do

| Do this | Why |
| --- | --- |
| Use HTTPS | Without it, passwords can be read on the way |
| Turn sign-ups off | So that only your team has accounts |
| Protect your own backend | Panelark cannot check who may see which order |
| Keep \`PANELARK_SECRET\` out of the repository | It opens every signing key |
| Review who can publish | A published screen reaches everyone who has your app |

## What is not there yet

Teams with roles, two-step sign-in, changing a signing key in installed apps, and a password reset by email. For now, share a project through one account or an API key.

## Report a problem

Please do not open a public issue. See [Security reports](/security).
`,ve=`# Run your own server

Panelark is one Node.js program. It serves this website, the editor and your apps.

## What you need

- A small server. One processor and 512 MB of memory are enough to begin.
- PostgreSQL 14 or newer
- A domain name with HTTPS

## With Docker

\`\`\`bash title="Terminal"
git clone https://github.com/msherazsadiq/Panelark.git
cd Panelark
cp .env.example .env
\`\`\`

Fill in \`.env\`:

\`\`\`ini title=".env"
PANELARK_SECRET=       # openssl rand -hex 32
PANELARK_PUBLIC_URL=https://panelark.mycompany.com
POSTGRES_PASSWORD=     # openssl rand -hex 16
\`\`\`

\`\`\`bash title="Terminal"
docker compose up -d
\`\`\`

It listens on port 8080 of the same machine. Put a web server with HTTPS in front of it.

## Without Docker

\`\`\`bash title="Terminal"
npm ci
npm run build
NODE_ENV=production \\
DATABASE_URL=postgres://user:password@localhost/panelark \\
PANELARK_SECRET=… \\
PANELARK_PUBLIC_URL=https://panelark.mycompany.com \\
npm start
\`\`\`

Tables are created and updated by themselves when it starts.

## HTTPS

Caddy gets and renews a certificate for you:

\`\`\`text title="Caddyfile"
panelark.mycompany.com {
    reverse_proxy localhost:8080
}
\`\`\`

Then set \`PANELARK_TRUST_PROXY=on\`, so limits count each visitor and not the web server.

## After the first account

New accounts are open by default. Create yours, then turn them off:

\`\`\`ini
PANELARK_SIGNUPS=off
\`\`\`

:::warning Keep PANELARK_SECRET safe
Private signing keys are encrypted with it. If you lose it, you cannot publish to apps that are already installed. Read [Backups](/docs/backups) before you go live.
:::
`,Ae='# Styles\n\nStyles change size, space, color and position. Every component accepts them.\n\n## Size\n\n| Name | Accepts | What it does |\n| --- | --- | --- |\n| `width` | `"fill"`, `"wrap"`, number | Width |\n| `height` | `"fill"`, `"wrap"`, number | Height |\n| `weight` | Number | Share of the free space in a row or column |\n\n## Space\n\n| Name | Accepts | What it does |\n| --- | --- | --- |\n| `padding` | Number | Space inside, on all sides |\n| `paddingX`, `paddingY` | Number | Only the sides, or only top and bottom |\n| `gap` | Number | Space between children |\n\n## Color and shape\n\n| Name | Accepts | What it does |\n| --- | --- | --- |\n| `background` | Color | Behind the component |\n| `color` | Color | Text or line color |\n| `radius` | Number | Rounded corners |\n| `borderColor`, `borderWidth` | Color, number | A line around it |\n| `shadow` | `true` | A soft shadow |\n\nA color is a [theme name](/docs/theme) such as `"$primary"`, or `"#RRGGBB"`, or `"#RRGGBBAA"` with transparency.\n\n## Line up children\n\n| Name | Accepts | In a column | In a row |\n| --- | --- | --- | --- |\n| `align` | `start`, `center`, `end` | Left, middle, right | Top, middle, bottom |\n| `justify` | `start`, `center`, `end`, `between` | From top to bottom | From left to right |\n\n## Text\n\n| Name | Accepts |\n| --- | --- |\n| `fontSize` | Number, in sp |\n| `fontWeight` | `regular`, `medium`, `bold` |\n| `textAlign` | `start`, `center`, `end` |\n\n## Inside a stack\n\n| Name | Accepts |\n| --- | --- |\n| `position` | `topStart`, `topCenter`, `topEnd`, `centerStart`, `center`, `centerEnd`, `bottomStart`, `bottomCenter`, `bottomEnd` |\n| `x`, `y` | Number, from that position. Can be negative |\n\nNumbers are in dp unless noted.\n',Pe=`# Test your screens

Find mistakes before people do.

## The checker

It runs in the editor, when you publish, and from the command line:

\`\`\`bash
npm run check -w format -- ./my-project
\`\`\`

\`my-project\` holds \`app.json\` and a \`screens\` folder, or is one JSON file with both. It exits with 1 when something has to be fixed, so a build system can use it.

\`\`\`text
Error   products / order
        The arrow goes to "checkout", which does not exist.
        Connect it to another screen, or remove the arrow.  [broken-arrow]
\`\`\`

## In an app test

Give the client example data and test it like any Compose screen:

\`\`\`kotlin
@Test
fun showsProducts() {
    compose.setContent {
        PanelarkScreen(testClient, "products")
    }
    compose.waitUntilExactlyOneExists(hasText("Monstera"))
}
\`\`\`

\`\`\`kotlin
val testClient = PanelarkClient(serverUrl = "http://localhost:8080", projectId = "…", publicKey = "…") {
    source("products.list", sample(File("products.json").readText()))
}
\`\`\`

## By hand

1. Open **Preview** and tap through every arrow.
2. Turn on dark mode.
3. On a phone, set the text size to the largest and look again.
4. Turn on airplane mode and open the app.
`,Te=`# Colors and theme

The theme holds your colors for light and dark. Change one there and every screen changes with it.

## Theme colors

Open **Theme** at the top of the editor. Every project has these nine:

<!--gen:colors-->

Use them by name with a dollar sign: \`$primary\`. You can also write a fixed color such as \`#2F6BF2\`, but it will not change in dark mode.

## Your own colors

Add a name at the bottom of the Theme window, for example \`accent\`, then use \`$accent\` anywhere.

## Dark mode

Each color has a dark version. The app follows the phone's setting. To decide yourself:

\`\`\`kotlin
PanelarkApp(panelark, dark = settings.isDark)
\`\`\`

Check it before publishing with the moon button in **Preview**.

## Corners

The corner size applies to buttons and fields. A **Radius** style on one component wins over it.

## Text that can be read

:::tip Keep enough contrast
Text needs a contrast of at least 4.5 to 1 with what is behind it. The colors a new project starts with already have that. Check yours when you change them, in light and dark.
:::
`,_e=`# Troubleshooting

Find what you see, then follow the steps.

## The phone cannot reach the server

**You see:** "The Panelark server could not be reached at http://10.0.2.2:8080."

| You use | The address has to be |
| --- | --- |
| Android emulator | \`http://10.0.2.2:8080\` |
| iPhone simulator | \`http://localhost:8080\` |
| A real phone | \`http://\` and your computer's Wi-Fi address, such as \`192.168.1.20:8080\` |

1. Check that the server is running: open \`http://localhost:8080/v1/info\` on the computer.
2. On a real phone, open the same address with your Wi-Fi address in the phone's browser.
3. If that does not load, the computer's firewall blocks it, or the Wi-Fi keeps devices apart. Guest networks often do.

## "Cleartext HTTP traffic not permitted"

Android blocks \`http://\`. [Allow it in debug builds](/docs/install#4-allow-your-own-computer-while-developing).

## The signature does not match

The \`publicKey\` in the app belongs to another project. Copy both values from the project's page again.

## I published, but nothing changed

1. Close the app fully and open it again.
2. Check that the project's page shows the version you expect.
3. Check that the \`projectId\` in the app is this project.
4. If you used the app right after opening it, the new version waits for the next start.

## "Nothing has been published"

A project starts as a draft. Press **Publish** once.

## A list is empty

1. The name in the editor and in \`PanelarkClient\` have to be the same, letter for letter.
2. The path in **Repeat** has to point to an array. For \`{ "items": [] }\` use \`data.products.items\`.
3. Print events with [\`onEvent\`](/docs/monitoring) to see what your backend answered.

## A component is missing on the phone

The app does not have it. Update the library, or add a [fallback](/docs/app-versions).

## Gradle sync fails

| Message has | Do this |
| --- | --- |
| "requires Android Studio" or "incompatible AGP" | Update Android Studio to 2025.3 or newer |
| "compileSdk 37" | Install Android 37 in the SDK Manager |
| "Java 17" | Settings, Build Tools, Gradle, Gradle JDK: choose 21 |
| "Could not resolve com.panelark" | [Build the library](/docs/install#1-build-the-library-on-your-computer) and add \`mavenLocal()\` |

## Xcode: "No such module 'Shared'"

Build once with Android Studio first, so Gradle and its tools are downloaded. Then build again in Xcode.

## "Port 8080 is in use"

Another program uses it. Stop it, or choose another port with \`PORT=8090 npm run dev -w backend\`, and change the port in \`frontend/vite.config.ts\` too.

## \`npm run dev\` says a syntax error

Node.js is too old. Use 22.18 or newer.

## Still stuck?

Look in [Questions](/docs/faq) or [ask on GitHub](/contact). Say which version of the app, library and phone you use, and include the message.
`,Se=`# Values and conditions

Show data inside text and settings, and show or hide components.

## Lookups

Put a path between double braces: \`{{ item.name }}\`.

| Starts with | What it reads | Where |
| --- | --- | --- |
| \`data.\` | What the screen loaded | Everywhere on the screen |
| \`state.\` | What people typed or chose | Everywhere on the screen |
| \`params.\` | Values passed to the screen | Everywhere on the screen |
| \`item.\` | The current item, or the name you gave in \`as\` | Inside a list |

\`\`\`json
{ "text": "Hello {{ state.name }}, you have {{ data.account.points }} points" }
\`\`\`

## What it shows

| Value | Shown as |
| --- | --- |
| \`35.0\` | 35 |
| \`1.50\` | 1.5 |
| Missing or \`null\` | Nothing |

A setting that is only a lookup keeps its type. \`"value": "{{ item.id }}"\` stays a number if the id is one.

## No formulas

\`{{ price * 2 }}\` finds nothing, on purpose. Screens hold no logic, so they are safe to load and easy to check. Work things out in your backend and send the result, for example \`priceText: "$24.00"\`.

## Show if

\`\`\`json
"showIf": { "value": "state.gift", "equals": true }
\`\`\`

| Test | Passes when the value |
| --- | --- |
| \`equals\` | Is the same |
| \`notEquals\` | Is different |
| \`greater\` | Is a larger number |
| \`less\` | Is a smaller number |
| \`empty: true\` | Is missing, empty text or an empty list |
| \`empty: false\` | Has something in it |

Use one test per component. To need two at once, put the component inside a column and give each a test.
`,Ie='font-family="Inter, sans-serif" font-size="13.500"',P="var(--ink)",v="var(--quiet)",u="var(--blue)",k="var(--line-strong)",c=(e,t,n,o)=>`<svg viewBox="0 0 ${e} ${t}" role="img" aria-label="${n}" ${Ie}><defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${u}"/></marker></defs>${o}</svg>`,d=(e,t,n,o,a,r=[],s=!1)=>`<rect x="${e}" y="${t}" width="${n}" height="${o}" rx="13" fill="${s?"var(--blue-soft)":"var(--paper)"}" stroke="${s?u:k}" stroke-width="1.500"/><text x="${e+17}" y="${t+28}" font-weight="600" font-size="15" fill="${P}">${a}</text>${r.map((i,l)=>`<text x="${e+17}" y="${t+50+l*19}" fill="${v}">${i}</text>`).join("")}`,p=e=>`<path d="${e}" fill="none" stroke="${u}" stroke-width="2.500" marker-end="url(#ar)"/>`,w=(e,t,n,o="middle")=>`<text x="${e}" y="${t}" text-anchor="${o}" fill="${v}">${n}</text>`,Ce={system:c(820,380,"Screens come from Panelark, data comes from your own backend",d(20,30,270,112,"Web editor",["Your team designs screens,","draws arrows and publishes"])+d(530,30,270,112,"Panelark server",["Checks, numbers and signs","each published version"])+d(530,238,270,112,"Your app, with the library",["Checks the signature, then","draws native components"],!0)+d(20,238,270,112,"Your own backend",["Products, orders, accounts.","Panelark never sees them"])+p("M290 86H526")+w(410,75,"Publish")+p("M665 142V234")+w(677,194,"Signed screens","start")+`<path d="M294 294H526" fill="none" stroke="${u}" stroke-width="2.500" marker-end="url(#ar)" marker-start="url(#ar)"/>`+w(410,283,"Data and forms")),start:c(860,210,"What the library does when the app opens",[["Show saved","The last good","version, at once"],["Ask","Is there a","newer version?"],["Check","Is the signature","really yours?"],["Draw","Native","components"],["Fill","Data from your","own backend"]].map(([e,t,n],o)=>d(10+o*172,50,150,104,e,[t,n],o===3)+(o?p(`M${10+o*172-22} 102H${10+o*172-4}`):"")).join("")+w(430,192,"If there is no network, the first step is all people see, and the app still works.")),journey:c(860,170,"From sign up to a change on the phone",[["1. Project","Get an ID and key"],["2. Publish","In the web editor"],["3. App","Demo or your own"],["4. Change","Publish again"]].map(([e,t],n)=>d(10+n*214,40,184,84,e,[t],n===3)+(n?p(`M${10+n*214-30} 82H${10+n*214-4}`):"")).join("")),versions:c(820,300,"One published screen on three app versions",d(290,20,240,66,"New screen, with a switch",[])+[["App 2.1","Knows the switch","Shows everything","var(--good)"],["App 1.9","Does not. The screen has","a fallback: simpler version",u],["App 1.8","Does not, and there is","no fallback: it is left out","var(--bad)"]].map(([e,t,n,o],a)=>{const r=20+a*270;return`<rect x="${r}" y="170" width="240" height="106" rx="13" fill="var(--paper)" stroke="${k}" stroke-width="1.500"/><text x="${r+17}" y="198" font-weight="600" font-size="15" fill="${P}">${e}</text><text x="${r+17}" y="222" fill="${v}">${t}</text><text x="${r+17}" y="243" fill="${o}" font-weight="600">${n}</text>`+p(a===1?"M410 86V166":a?"M410 118H680V166":"M410 118H140V166")}).join("")),tree:c(760,330,"A screen is a tree of components",[[300,14,"column","the whole screen",1],[40,118,"topBar","stays at the top",0],[300,118,"image","",0],[560,118,"column","text and button",1],[420,232,"text","the headline",0],[600,232,"button","has an arrow",0]].map(([e,t,n,o,a])=>`<rect x="${e}" y="${t}" width="150" height="${o?62:44}" rx="12" fill="${a?"var(--blue-soft)":"var(--paper)"}" stroke="${a?u:k}" stroke-width="1.500"/><text x="${e+15}" y="${t+27}" font-weight="600" fill="${P}">${n}</text><text x="${e+15}" y="${t+47}" fill="${v}" font-size="12.500">${o}</text>`).join("")+`<path d="M375 76V97H115V118M375 97V118M375 97H635V118M635 180V206H495V232M635 206H675V232" fill="none" stroke="${k}" stroke-width="1.500"/>`),keys:c(820,250,"Which key lives where",d(20,40,240,128,"Your app",["Project ID","Public key","Safe for anyone to read"],!0)+d(290,40,240,128,"Panelark server",["Private signing key","Encrypted, never sent out"])+d(560,40,240,128,"Your build system",["API key","Publishes from scripts"])+p("M290 104H264")+p("M560 104H534")+w(410,206,"The private key signs. The public key can only check, so it is useless to an attacker."))},xe=[{title:"Get started",groups:[{title:"Start here",pages:["overview","quickstart","demo-app"]},{title:"Your own app",pages:["install","client","one-screen","iphone"]},{title:"Ideas",pages:["how-it-works","glossary"]}]},{title:"Guides",groups:[{title:"Design",pages:["editor","layout","navigation","flow","theme","images-icons","forms","lists-data","preview"]},{title:"Publish",pages:["publish","rollback","app-versions","api-keys"]},{title:"Build",pages:["connect-api","own-components","native-functions","offline","monitoring","testing"]},{title:"Your server",pages:["self-host","configuration","security","backups"]}]},{title:"Reference",groups:[{title:"Format",pages:["screen-format","components","actions","values","styles"]},{title:"Code",pages:["kotlin-api","http-api","code-first"]}]},{title:"Help",groups:[{title:"Fix a problem",pages:["troubleshooting","errors"]},{title:"Know more",pages:["faq","app-stores","release-notes"]}]}],S=Object.assign({"./actions.md":O,"./api-keys.md":D,"./app-stores.md":M,"./app-versions.md":L,"./backups.md":F,"./client.md":U,"./code-first.md":Y,"./components.md":B,"./configuration.md":G,"./connect-api.md":K,"./demo-app.md":H,"./editor.md":V,"./errors.md":z,"./faq.md":q,"./flow.md":J,"./forms.md":X,"./glossary.md":Q,"./how-it-works.md":Z,"./http-api.md":ee,"./images-icons.md":ne,"./install.md":te,"./iphone.md":oe,"./kotlin-api.md":ae,"./layout.md":se,"./lists-data.md":re,"./monitoring.md":ie,"./native-functions.md":he,"./navigation.md":de,"./offline.md":le,"./one-screen.md":pe,"./overview.md":ce,"./own-components.md":ue,"./preview.md":me,"./publish.md":we,"./quickstart.md":ye,"./release-notes.md":ge,"./rollback.md":fe,"./screen-format.md":be,"./security.md":ke,"./self-host.md":ve,"./styles.md":Ae,"./testing.md":Pe,"./theme.md":Te,"./troubleshooting.md":_e,"./values.md":Se}),f=e=>String(e??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;"),T=e=>e.toLowerCase().replace(/<[^>]+>|&[a-z]+;|`/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""),y=e=>`<tr>${e.map(t=>`<td>${t}</td>`).join("")}</tr>`,b=(e,t)=>`<div class="tw"><table><thead><tr>${e.map(n=>`<th>${n}</th>`).join("")}</tr></thead><tbody>${t.join("")}</tbody></table></div>`,h=e=>`<code>${f(e)}</code>`,je={components:()=>["Layout","Content","Input","App frame"].map(e=>`## ${e}

`+Object.entries($).filter(([,t])=>t.group===e).map(([t,n])=>`### ${n.label}

${n.help}

${b(["In JSON","Holds others","Can be tapped","Width in a column"],[y([h(t),n.container?"Yes":"No",n.tappable?"Yes":"No",R.includes(t)?"Fills it":"Fits its content"])])}

${Object.keys(n.props).length?b(["Setting","Accepts","If left out","What it does"],Object.entries(n.props).map(([o,a])=>y([h(o),a.choices?a.choices.map(h).join(" "):{text:"Text",number:"Number",bool:"true or false",icon:'<a href="/docs/images-icons">Icon name</a>',image:"Address or upload",options:"List of text",tabs:"List of tabs",choice:""}[a.type],a.required?"Required":a.default===""||a.default===void 0?"Nothing":h(Array.isArray(a.default)?JSON.stringify(a.default):a.default),f(a.help)]))):""}`).join(`

`)).join(`

`),actions:()=>Object.entries(E).map(([e,t])=>`### ${t.label}

${t.help}

${b(["In JSON","Field","Needed","What it is"],t.fields.length?t.fields.map((n,o)=>y([o?"":h(e),h(n.name),n.required?"Yes":"No",f(n.help)])):[y([h(e),"None","",""])])}`).join(`

`),errors:()=>["error","warning"].map(e=>`## ${e==="error"?"Problems that stop publishing":"Warnings"}

`+Object.entries(N).filter(([,t])=>t.level===e).map(([t,n])=>`### ${n.title}

${h(t)}

${n.why}

**Fix:** ${n.fix}`).join(`

`)).join(`

`),icons:()=>`<div class="icongrid">${Object.entries(j).map(([e,t])=>`<div><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${t}"/></svg><code>${e}</code></div>`).join("")}</div>`,colors:()=>b(["Name","Light","Dark","Used for"],Object.entries(x).map(([e,t])=>y([h("$"+e),`<i class="chip" style="background:${t.light}"></i>${h(t.light)}`,`<i class="chip" style="background:${t.dark}"></i>${h(t.dark)}`,t.help])))};let Ne=0;const Ee=e=>{var r,s;const[,t="",n=""]=/^(\S*)\s*(.*)$/.exec(e.lang??"")??[],o=((r=/title="([^"]*)"/.exec(n))==null?void 0:r[1])??"";return{tab:(s=/tab="([^"]*)"/.exec(n))==null?void 0:s[1],html:`<figure class="code"><figcaption><span>${f(o)}</span><button type="button" class="copy" data-copy>Copy</button></figcaption><pre tabindex="0"><code>${W(e.text,t)}</code></pre></figure>`}};function $e(e){const t=[],n=new Set;e=e.replace(/<!--gen:(\w+)-->/g,(r,s)=>je[s]()).replace(/<!--diagram:([\w-]+)-->/g,(r,s)=>`<figure class="diagram">${Ce[s]}</figure>`),e=e.replace(/^:::(note|tip|warning) ?(.*)\n([\s\S]*?)^:::$/gm,(r,s,i,l)=>`<aside class="call ${s}"><b>${i||{note:"Note",tip:"Tip",warning:"Careful"}[s]}</b>${g.parse(l,{async:!1})}</aside>
`);const o=new g.Renderer;o.heading=function(r){const s=this.parser.parseInline(r.tokens);let i=T(s),l=2;for(;n.has(i);)i=`${T(s)}-${l++}`;return n.add(i),t.push({id:i,text:s.replace(/<[^>]+>/g,"").replace(/&#39;/g,"’").replace(/&amp;/g,"&").replace(/&quot;/g,'"'),level:r.depth}),`<h${r.depth} id="${i}">${s}<a class="anchor" href="#${i}" aria-label="Link to this part">#</a></h${r.depth}>`},o.code=r=>{const s=Ee(r);return s.tab?`<!--tab:${f(s.tab)}-->${s.html}<!--/tab-->`:s.html},o.table=function(r){return`<div class="tw">${g.Renderer.prototype.table.call(this,r)}</div>`};let a=g.parse(e,{async:!1,renderer:o});return a=a.replace(/(?:<!--tab:[^>]*-->[\s\S]*?<!--\/tab-->\s*)+/g,r=>{const s=`t${++Ne}`,i=[...r.matchAll(/<!--tab:([^>]*?)-->([\s\S]*?)<!--\/tab-->/g)];return`<div class="ctabs"><div role="tablist">${i.map((l,m)=>`<button type="button" role="tab" aria-selected="${!m}" data-tab="${s}-${m}">${l[1]}</button>`).join("")}</div>${i.map((l,m)=>`<div role="tabpanel" id="${s}-${m}"${m?" hidden":""}>${l[2]}</div>`).join("")}</div>`}),{html:a,heads:t,text:a.replace(/<svg[\s\S]*?<\/svg>/g," ").replace(/<[^>]+>/g," ").replace(/&quot;/g,'"').replace(/&lt;/g,"<").replace(/&amp;/g,"&").replace(/&#39;/g,"'").replace(/\s+/g," ")}}const _=xe.flatMap(e=>e.groups.flatMap(t=>t.pages.map(n=>({slug:n,group:t.title,section:e.title})))),I=e=>{const t=S[`./${e}.md`]??"",n=/^# (.+)\n+([^\n]+)\n/.exec(t);return{title:(n==null?void 0:n[1])??e,lead:(n==null?void 0:n[2])??"",body:t.slice((n==null?void 0:n[0].length)??0)}},Re=e=>I(e).title,A=new Map;function C(e){const t=_.find(n=>n.slug===e);if(!(!t||!S[`./${e}.md`])){if(!A.has(e)){const n=I(e);A.set(e,{...t,title:n.title,lead:n.lead,...$e(n.body)})}return A.get(e)}}const We=()=>_.map(e=>C(e.slug)).filter(Boolean),Oe=e=>g.parseInline(e,{async:!1}),Le=Object.freeze(Object.defineProperty({__proto__:null,ORDER:_,headId:T,inline:Oe,page:C,searchIndex:We,titleOf:Re},Symbol.toStringTag,{value:"Module"}));export{xe as N,_ as O,Le as a,Oe as i,C as p,Re as t};
