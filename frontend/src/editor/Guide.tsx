import { walk } from '@panelark/format';
import { useEffect, useState } from 'react';
import { Button, I, IconButton } from '../lib/ui.tsx';
import { did, useGuide, useStore } from '../lib/store.ts';

const say = (name: string, detail?: string) => window.dispatchEvent(new CustomEvent(name, { detail }));

/** Five steps for someone who opens the editor for the first time. Each has a button that takes them there. */
export function Guide() {
  const done = useGuide((s) => s.done), live = useStore((s) => s.info?.live), edited = useStore((s) => s.past.length > 0), draft = useStore((s) => s.draft)!, [at, setAt] = useState<number>();
  const first = (type: string) => { for (const s of [draft.screens[draft.app.start], ...Object.values(draft.screens)]) { let hit: string | undefined; walk(s.layout, (n) => { if (n.type === type) hit ??= n.id; }); if (hit) return { screen: s.id, nodes: [hit] }; } };
  const show = (type: string) => { const p = first(type); if (p) { useStore.getState().select(p); say('panelark-fit', p.screen); } };
  const steps = [
    { id: 'edit', name: 'Change something', about: 'Click any text on a screen and type in the panel on the right. New components are under Add on the left.', go: 'Show me', run: () => { show('text'); setTimeout(() => say('panelark-edit-text'), 450); }, ok: edited || done.edit },
    { id: 'connect', name: 'Connect two screens', about: 'Point at a button. Dots appear on its sides. Drag one to another screen, and tapping the button opens it.', go: 'Show me', run: () => show('button'), ok: done.connect },
    { id: 'data', name: 'Show your data', about: 'Open Data on the left and click a field to put it on the screen. Paste an answer from your own API as the example.', go: 'Open Data', run: () => say('panelark-left', 'data'), ok: done.data },
    { id: 'preview', name: 'Try it', about: 'Tap through the app here, or scan the code to see it on your phone.', go: 'Open Preview', run: () => say('panelark-open', 'preview'), ok: done.preview },
    { id: 'publish', name: 'Publish', about: 'Everyone who has your app gets the new screens the next time they open it.', go: 'Open Publish', run: () => say('panelark-open', 'publish'), ok: !!live },
  ], n = steps.findIndex((s) => !s.ok), i = at ?? (n < 0 ? steps.length - 1 : n), s = steps[i], left = steps.filter((x) => !x.ok).length;
  useEffect(() => setAt(undefined), [left]);
  if (done.closed || (!left && at === undefined && done.finished)) return null;
  if (!left && at === undefined) return <aside className="guide" aria-label="First steps"><i className="tick"><I n="check" s={15} w={3} /></i><div><b>That is everything</b><p>You changed, connected, tried and published. The documentation has the rest.</p></div><Button kind="ink" onClick={() => did('finished')}>Close</Button></aside>;
  return <aside className="guide" aria-label="First steps"><div className="guide-n"><IconButton icon="up" label="Step before" disabled={!i} onClick={() => setAt(i - 1)} /><span>{i + 1}/{steps.length}</span><IconButton icon="down" label="Next step" disabled={i === steps.length - 1} onClick={() => setAt(i + 1)} /></div>
    <div><b>{s.name}{s.ok ? <I n="check" s={15} w={3} /> : null}</b><p>{s.about}</p></div><Button kind={s.ok ? 'line' : 'ink'} onClick={s.run}>{s.go}</Button><IconButton icon="close" label="Close the guide" onClick={() => did('closed')} /></aside>;
}
