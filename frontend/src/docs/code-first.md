# Screens from code

You can make screens with a script instead of the editor, for example one page per city or a screen that changes every night.

A draft is JSON, so any language works. This script changes a headline and publishes.

```ts title="nightly.ts"
const url = 'https://panelark.mycompany.com/v1/projects/plant-shop-x7k2';
const headers = {
  Authorization: `Bearer ${process.env.PANELARK_KEY}`,
  'Content-Type': 'application/json',
};

async function call(method: string, path = '', body?: unknown) {
  const res = await fetch(url + path, { method, headers, body: body && JSON.stringify(body) });
  const answer = await res.json();
  if (!res.ok) throw new Error(answer.error.message);
  return answer;
}

const { draft, rev } = await call('GET');

const title = draft.screens.welcome.layout.children
  .flatMap((n: any) => [n, ...(n.children ?? [])])
  .find((n: any) => n.id === 'title');
title.props.text = 'Today: 20% off ferns';

await call('PUT', '', { draft, rev });
const { version } = await call('POST', '/publish', { note: 'Nightly offer' });
console.log(`Version ${version} is live`);
```

```bash title="Terminal"
PANELARK_KEY=plk_… node nightly.ts
```

## Good to know

- The checker runs as usual. A script cannot publish a broken screen.
- The script and your team share one draft. Publishing sends everything in it, including half-finished work of others. For a job that runs by itself, use a separate project.
- For text that changes often, do not publish at all. Load it from your backend as [data](/docs/lists-data).
