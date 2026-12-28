# Questions

Short answers to what people ask first.

## Is it allowed in the app stores?

Panelark sends data, not code, and draws it with components that are already in your app. Both stores have rules about what may change after review. Read [App store rules](/docs/app-stores).

## Is it a web view?

No. Every component is drawn natively with Compose. There is no HTML on the phone.

## Is it free?

Yes. The server, the editor and the library are open source under the Apache License 2.0. You can use them in commercial apps. There is nothing to sign up for. You pay only if you rent a server.

## Do you see my users' data?

No. The app gets your data straight from your backend. The Panelark server is yours too. The Panelark project receives nothing from it.

## What if the Panelark server is down?

People see the last version saved on their phone. New versions wait. See [Without internet](/docs/offline).

## Does it make my app slower?

The saved version is shown at once and the check happens afterwards. Long lists draw only what is visible. As with any app, large pictures are the usual cause of slowness.

## Can I use it for only one screen?

Yes. Use [`PanelarkScreen`](/docs/one-screen).

## Can I add logic, such as a price calculation?

Not in a screen. Do it in your backend and send the result, or [call a function](/docs/native-functions) in your app.

## Does it work with SwiftUI, Flutter or React Native?

Not directly. The library is for Compose. Native iPhone apps can [include a Compose module](/docs/iphone).

## Can my team work on one project together?

Yes, if they take turns. Put Panelark on [a server](/docs/self-host), and everyone with the password can open every project. If two people change one project at the same time, the second is told to reload. Names and roles are not built yet.

## Can I test a change on 10% of people first?

Not yet. Every installed app gets the newest version.

## Which languages can my app have?

Text is written in the screen, so one project has one language. For several, load the text from your backend as data, or use a project per language. Right-to-left layouts follow the phone's setting.

## Do I need a server?

Not to design and test: your own computer is enough. When real people use your app, their phones must reach the published screens. Use [your own server](/docs/self-host), or put the [published files](/docs/static-files) on any web hosting.

## Can I move a project to another computer or server?

Yes. On the project's page press **Download the project**. On the other Panelark choose **New project**, then **From a file**. It gets a new ID and key there, so do it before you release your app.

## Is there a website where I can use the editor?

No. Panelark runs on your own computer or server, so your work stays with you.

## Can I export my screens?

Yes. **JSON** in the editor shows every screen, and the [HTTP API](/docs/http-api) returns the whole draft.

## Can I use my own font?

Not yet. Apps use the phone's own font.
