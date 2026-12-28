import { passes, resolve } from '@panelark/format';
import type { Action, Draft, Json } from '@panelark/format';
import { useCallback, useEffect, useRef, useState } from 'react';
import { sampleScope } from '../lib/tree.ts';
import { ScreenView } from './ScreenView.tsx';

interface Entry { screen: string; params: Record<string, unknown>; state: Record<string, unknown>; key: number }
type Bundle = Pick<Draft, 'app' | 'screens' | 'sources'>;
let keys = 0;
const enter = (d: Bundle, id: string, params: Record<string, unknown> = {}): Entry => ({ screen: id, params, state: structuredClone(d.screens[id]?.state ?? {}) as Record<string, unknown>, key: ++keys });

/** Runs the app in the browser: taps, arrows, forms and sheets work, with example data. */
export function Player({ draft, start, dark, grow, onScreen }: { draft: Bundle; start?: string; dark?: boolean; grow?: boolean; onScreen?(id: string): void }) {
  const [stack, setStack] = useState<Entry[]>(() => [enter(draft, start ?? draft.app.start)]);
  const [sheet, setSheet] = useState<string>(), [toast, setToast] = useState<string>(), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const top = stack.at(-1)!, view = draft.screens[top.screen], say = useCallback((t: string) => { setToast(t); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(undefined), 2600); }, []);
  useEffect(() => { onScreen?.(top.screen); }, [top.screen]);
  useEffect(() => { if (!draft.screens[top.screen]) setStack([enter(draft, draft.app.start)]); }, [draft]);
  if (!view) return null;
  const scope: Record<string, any> = { ...sampleScope(draft as Draft, view, top.params), state: top.state, params: top.params, $info: view.data };
  // Show the item that was tapped, when example data has it.
  for (const [k, d] of Object.entries(view.data ?? {})) { const id = (resolve(d.params ?? {}, scope) as any)?.id; if (id !== undefined && scope.data[k] && !Array.isArray(scope.data[k])) for (const s of draft.sources) if (Array.isArray(s.sample)) { const hit = (s.sample as any[]).find((x) => x?.id === id); if (hit) scope.data[k] = { ...scope.data[k], ...hit }; } }

  const setState = (name: string, value: Json) => setStack((s) => s.map((e, i) => (i === s.length - 1 ? { ...e, state: { ...e.state, [name]: value } } : e)));
  const run = (actions: Action[] | undefined, sc: Record<string, unknown>) => {
    for (const a of actions ?? []) {
      const v = (x: unknown) => resolve(x as Json, sc);
      switch (a.do) {
        case 'navigate': if (draft.screens[a.to]) { setSheet(undefined); const e = enter(draft, a.to, v(a.params ?? {}) as Record<string, unknown>); setStack((s) => ((a as any).tab ? [e] : [...s, e])); } break;
        case 'back': setSheet(undefined); setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)); break;
        case 'setState': setState(a.name, v(a.value) as Json); break;
        case 'submit': say(`Example only: sent to ${a.endpoint}`); run(a.onSuccess, sc); break;
        case 'openSheet': setSheet(a.sheet); break;
        case 'closeSheet': setSheet(undefined); break;
        case 'openUrl': { const u = String(v(a.url)); if (/^https?:\/\//i.test(u)) window.open(u, '_blank', 'noopener'); break; }
        case 'toast': say(String(v(a.text))); break;
        case 'native': say(`Runs ${a.name} in your app`); break;
        case 'refresh': say('Loads the data again'); break;
      }
    }
  };
  void passes;
  return (
    <div className="player" key={top.key}>
      <ScreenView grow={grow} screen={view} scope={scope} ctx={{ theme: draft.app.theme, dark, screen: view.id, run, setState, sheet, closeSheet: () => setSheet(undefined) }} />
      {toast ? <div className="pv-toast" role="status">{toast}</div> : null}
    </div>
  );
}
