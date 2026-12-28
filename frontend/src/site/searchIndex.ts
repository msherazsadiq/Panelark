import { COMPONENTS } from '@panelark/format';
import { BLOCKS } from '../docs/examples.ts';
import { searchIndex } from '../docs/pages.ts';

const ICON: Record<string, string> = { quickstart: 'play', install: 'plus', 'connect-api': 'data', 'self-host': 'braces', troubleshooting: 'warn', 'demo-app': 'phone', preview: 'phone', publish: 'bolt', rollback: 'history', theme: 'theme', navigation: 'arrow', flow: 'arrow', security: 'lock', 'api-keys': 'key', forms: 'textField', 'images-icons': 'image', layout: 'column', 'lists-data': 'list' };
/** Every documentation page, component and ready-made part, for the search box. */
export const entries = () => [
  ...searchIndex().map((p) => ({ to: `/docs/${p.slug}`, title: p.title, where: p.group, icon: ICON[p.slug] ?? 'text', text: `${p.lead} ${p.text}`, heads: p.heads })),
  ...Object.entries(COMPONENTS).map(([t, c]) => ({ to: `/components/${t.replace(/[A-Z]/g, (x) => '-' + x.toLowerCase())}`, title: c.label, where: c.group, icon: c.icon, text: c.help, heads: [] })),
  ...Object.entries(BLOCKS).map(([k, b]) => ({ to: `/components/${k}`, title: b.title, where: 'Ready-made part', icon: 'card', text: b.about, heads: [] })),
];
