# See how a screen works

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
2. Press the plus behind it and choose **Send a form**. Choose the endpoint, such as `order.create`.
3. Behind **Works**, add **Show a message** with "Thank you", then **Go back**.
4. Behind **Fails**, add **Show a message** with "That did not work. Try again."

Try it with **Preview** before you publish.

## Good to know

- Flow and **Actions** in Design are the same thing. Change it in either place.
- You can drag boxes around to see better. It does not change the app, and they return to their place when you open the screen again.
- There are no steps for calculations or conditions. Do that in your backend, or show and hide parts with a [show-if test](/docs/values#show-if).
