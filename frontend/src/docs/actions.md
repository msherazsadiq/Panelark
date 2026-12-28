# Actions

An action is what happens after a tap, a change or when a screen opens. Actions run in order, from top to bottom.

```json
"on": {
  "tap": [
    { "do": "setState", "name": "liked", "value": true },
    { "do": "toast", "text": "Saved" }
  ]
}
```

| Event | When | On |
| --- | --- | --- |
| `tap` | Someone taps it | Buttons, pictures, text, icons and containers |
| `change` | A value changed | Inputs |
| `screenOpen` | The screen opens | Screens |

## All actions

<!--gen:actions-->

## If an app does not know an action

It skips that one, runs the others and reports [`UnknownAction`](/docs/monitoring).
