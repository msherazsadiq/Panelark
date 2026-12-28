# Values and conditions

Show data inside text and settings, and show or hide components.

## Lookups

Put a path between double braces: `{{ item.name }}`.

| Starts with | What it reads | Where |
| --- | --- | --- |
| `data.` | What the screen loaded | Everywhere on the screen |
| `state.` | What people typed or chose | Everywhere on the screen |
| `params.` | Values passed to the screen | Everywhere on the screen |
| `item.` | The current item, or the name you gave in `as` | Inside a list |

```json
{ "text": "Hello {{ state.name }}, you have {{ data.account.points }} points" }
```

## What it shows

| Value | Shown as |
| --- | --- |
| `35.0` | 35 |
| `1.50` | 1.5 |
| Missing or `null` | Nothing |

A setting that is only a lookup keeps its type. `"value": "{{ item.id }}"` stays a number if the id is one.

## No formulas

`{{ price * 2 }}` finds nothing, on purpose. Screens hold no logic, so they are safe to load and easy to check. Work things out in your backend and send the result, for example `priceText: "$24.00"`.

## Show if

```json
"showIf": { "value": "state.gift", "equals": true }
```

| Test | Passes when the value |
| --- | --- |
| `equals` | Is the same |
| `notEquals` | Is different |
| `greater` | Is a larger number |
| `less` | Is a smaller number |
| `empty: true` | Is missing, empty text or an empty list |
| `empty: false` | Has something in it |

Use one test per component. To need two at once, put the component inside a column and give each a test.
