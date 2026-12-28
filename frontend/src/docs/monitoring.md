# Watch for problems

Hear about updates and failures from inside the app, and send them to the tools you already use.

```kotlin
PanelarkClient(…) {
    onEvent { event ->
        when (event) {
            is PanelarkEvent.Updated -> log("Screens version ${event.version}")
            is PanelarkEvent.UpdateRefused -> report("Refused: ${event.reason}")
            is PanelarkEvent.DataFailed -> report("${event.name}: ${event.reason}")
            is PanelarkEvent.UnknownComponent -> report("${event.type} on ${event.screen}")
            is PanelarkEvent.UnknownAction -> report("${event.action} on ${event.screen}")
            is PanelarkEvent.ActionFailed -> report("${event.action}: ${event.reason}")
        }
    }
}
```

| Event | Do something? |
| --- | --- |
| `Updated` | No. Good to add to your crash reports |
| `UpdateRefused` | Yes. The app does not trust what it got. Check the public key |
| `DataFailed` | If there are many. Your backend may be down |
| `UnknownComponent` | An old app met something new. Add a fallback |
| `UnknownAction` | The same, for a button |
| `ActionFailed` | A link or one of your functions did not work |

## On the server

The server prints one line per error. `GET /v1/info` answers with status 200 when it is running, which is useful for an uptime check.

:::note No tracking
The library sends no analytics. The server learns the app version, library version, platform and which components the app can draw. Nothing about the person or phone.
:::
