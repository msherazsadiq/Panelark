# App store rules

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
