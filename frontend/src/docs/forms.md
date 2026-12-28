# Forms

Collect what people type, check it and send it to your backend.

## 1. Add inputs

Drag in a [text field](/components/text-field), [switch](/components/switch), [checkbox](/components/checkbox) or [select](/components/select). Each needs a **state value** to write to. Choose one, or make a new one, in the panel on the right.

## 2. Name the endpoint

Open **Data** on the left, press **Add or edit data** and add an endpoint, such as `order.create` with POST and `/orders`. Your app has to know it too:

```kotlin
endpoint("order.create", post("/orders"))
```

## 3. Send it

Select the button and open **Actions** and choose **Send a form**.

```json
{
  "do": "submit",
  "endpoint": "order.create",
  "values": { "id": "{{ params.productId }}", "note": "{{ state.note }}" },
  "onSuccess": [{ "do": "toast", "text": "Order sent" }, { "do": "back" }],
  "onError": [{ "do": "toast", "text": "That did not work. Try again." }]
}
```

Leave out `values` to send every state value of the screen. The button cannot be tapped again until your backend answers.

## Ask for more only when needed

Give a component a **Show if** test:

```json
{ "id": "note", "type": "textField", "bind": "note", "showIf": { "value": "state.gift", "equals": true } }
```

## Check what people typed

Show the button only when the field is filled:

```json
"showIf": { "value": "state.email", "empty": false }
```

:::warning Always check again in your backend
Anyone can send anything to an address on the internet. A screen helps honest people fill in a form. It does not protect your backend.
:::

## Passwords

Use a text field with the **password** keyboard. What is typed goes from the phone straight to your endpoint. Panelark does not see it.
