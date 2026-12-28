# Without internet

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

```kotlin
source("products.list", load { database.products().toJson() })
```

## Ship screens inside the app

There is no way yet to put a first version inside the app itself. The first start after installing needs a connection.
