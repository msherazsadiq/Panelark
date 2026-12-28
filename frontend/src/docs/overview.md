# What Panelark is

Panelark lets your team design app screens on the web and publish them to an Android or iPhone app that people already have, without a new store release.

You add one library to your app and release it once. After that, layouts, text, colors, pictures and navigation can change whenever you press Publish.

<!--diagram:system-->

You run Panelark yourself, on your computer or your own server. It is free, and there is no account to make.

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
Panelark is new, at version 0.1. The library is not on Maven Central yet. Try it on something small first.
:::

## Where to go next

- [Quickstart](/docs/quickstart): from nothing to a change on a phone
- [How it works](/docs/how-it-works): what happens after Publish
- [Components](/components): all 20, live
