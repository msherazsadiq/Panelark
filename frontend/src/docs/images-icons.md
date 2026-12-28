# Pictures and icons

Upload pictures in the editor, or use addresses from your own data. Icons come with the library.

## Upload a picture

1. Select an [image](/components/image) and press the upload button beside **Picture**.
2. Choose a PNG, JPEG, WebP or GIF of up to 5 MB.
3. Write a short **Description** for people who use a screen reader.

It gets an address like `asset:3f9c…`. The same picture never changes, so phones keep it.

## A picture from your data

```json
{ "id": "photo", "type": "image", "props": { "src": "{{ item.photo }}", "alt": "{{ item.name }}" } }
```

Your backend has to return a full address that starts with `https://`.

## Make them fast

- Save at about twice the size it is shown. A picture that is 180 dp high needs about 400 pixels.
- WebP is usually the smallest.
- Give the image a height, so the screen does not jump when it loads.

GIFs show their first frame only.

## Icons

Icons are lines that take any theme color.

<!--gen:icons-->
