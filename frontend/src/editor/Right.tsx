import { ACTIONS, COMPONENTS, FILLS, ICONS, arrows } from '@panelark/format';
import type { Action, ActionName, Condition, Draft, Json, Node, PropDef, Screen, Style } from '@panelark/format';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { api } from '../lib/api.ts';
import { arrowId, changeNode, nudge, removeArrow, removeScreen, removeSelected, renameNode, renameScreen, setProp, setStyle, useStore, wrapIn, duplicate } from '../lib/store.ts';
import { arraysIn, atPath, find, lookupsFor, parentOf } from '../lib/tree.ts';
import { Button, I, IconButton } from '../lib/ui.tsx';
import { Icon } from './ScreenView.tsx';

const MOD = /Mac/.test(navigator.platform) ? '⌘ ' : 'Ctrl ';
export const Row = ({ label, children, tall }: { label: string; children: ReactNode; tall?: boolean }) => <div className={`prow${tall ? ' tall' : ''}`}><span>{label}</span><div>{children}</div></div>;
const Seg = ({ value, options, onChange, label }: { value?: string; options: [string, string][]; onChange(v: string): void; label: string }) => <div className="seg" role="radiogroup" aria-label={label}>{options.map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}>{l}</button>)}</div>;
export const Pick = ({ value, options, onChange, label, none }: { value?: string; options: [string, string][]; onChange(v: string | undefined): void; label: string; none?: string }) => <select aria-label={label} value={value ?? ''} onChange={(e) => onChange(e.target.value || undefined)}>{none !== undefined || !value ? <option value="">{none ?? 'Choose…'}</option> : null}{value && !options.some(([v]) => v === value) ? <option value={value}>{value} (missing)</option> : null}{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;
export const Num = ({ value, onChange, label, min = 0, max = 2000, hint }: { value?: number; onChange(v?: number): void; label: string; min?: number; max?: number; hint?: string }) => <input type="number" aria-label={label} title={label} min={min} max={max} value={value ?? ''} placeholder={hint ?? '0'} onChange={(e) => onChange(e.target.value === '' ? undefined : Math.max(min, Math.min(max, Number(e.target.value))))} />;
const Flip = ({ on, onChange, label }: { on: boolean; onChange(v: boolean): void; label: string }) => <button type="button" role="switch" aria-checked={on} aria-label={label} className="flip" onClick={() => onChange(!on)}><i /></button>;

/** Text that can also show a value from data. */
export function Text({ value, onChange, label, area, look, auto }: { value: string; onChange(v: string): void; label: string; area?: boolean; look?: { path: string; sample: string }[]; auto?: boolean }) {
  const [open, setOpen] = useState(false), ref = useRef<HTMLTextAreaElement & HTMLInputElement>(null);
  useEffect(() => { if (!auto) return; const go = () => { ref.current?.focus(); ref.current?.select(); }; window.addEventListener('panelark-edit-text', go); return () => window.removeEventListener('panelark-edit-text', go); }, [auto]);
  const put = (p: string) => { const el = ref.current, a = el?.selectionStart ?? value.length, b = el?.selectionEnd ?? a, all = a === 0 && b === value.length; onChange(all ? `{{ ${p} }}` : value.slice(0, a) + `{{ ${p} }}` + value.slice(b)); setOpen(false); };
  return <div className="textin">{area ? <textarea ref={ref} aria-label={label} rows={Math.min(5, value.split('\n').length + Math.floor(value.length / 30))} value={value} onChange={(e) => onChange(e.target.value)} /> : <input ref={ref} aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} />}
    {look ? auto || area ? <button type="button" className="usedata" aria-expanded={open} onClick={() => setOpen(!open)}><I n="data" s={14} />Use data</button> : <IconButton icon="data" label="Use data" on={open} onClick={() => setOpen(!open)} /> : null}
    {open ? <div className="menu">{look!.length ? look!.map((f) => <button key={f.path} type="button" onClick={() => put(f.path)}><b>{f.path}</b><span>{f.sample}</span></button>) : <p>This screen has no data yet. <button type="button" className="linkish" onClick={() => { setOpen(false); window.dispatchEvent(new CustomEvent('panelark-left', { detail: 'data' })); }}>Add some</button></p>}</div> : null}</div>;
}

function Color({ value, onChange, label }: { value?: string; onChange(v?: string): void; label: string }) {
  const theme = useStore((s) => s.draft!.app.theme), [open, setOpen] = useState(false), shown = value?.startsWith('$') ? theme.colors[value.slice(1)] : value;
  return <div className="textin"><button type="button" className="colorbtn" aria-label={label} onClick={() => setOpen(!open)}><i style={{ background: shown ?? 'transparent' }} className={shown ? '' : 'none'} />{value ? (value.startsWith('$') ? value.slice(1) : value) : 'None'}</button>
    {open ? <div className="menu colors">{Object.entries(theme.colors).map(([k, v]) => <button key={k} type="button" onClick={() => { onChange(`$${k}`); setOpen(false); }}><i style={{ background: v }} /><b>{k}</b></button>)}<label className="own"><input type="color" value={/^#[0-9a-f]{6}$/i.test(shown ?? '') ? shown : '#2F6BF2'} onChange={(e) => onChange(e.target.value.toUpperCase())} /><b>Own color</b></label><button type="button" onClick={() => { onChange(undefined); setOpen(false); }}><i className="none" /><b>None</b></button></div> : null}</div>;
}
function Icons({ value, onChange }: { value?: string; onChange(v?: string): void }) {
  const [open, setOpen] = useState(false);
  return <div className="textin"><button type="button" className="colorbtn" aria-label="Icon" onClick={() => setOpen(!open)}>{value ? <Icon name={value} size={18} /> : null}{value || 'None'}</button>{open ? <div className="menu icons">{Object.keys(ICONS).map((k) => <button key={k} type="button" title={k} aria-label={k} onClick={() => { onChange(k); setOpen(false); }}><Icon name={k} size={20} /></button>)}<button type="button" className="text" onClick={() => { onChange(undefined); setOpen(false); }}>None</button></div> : null}</div>;
}
function Picture({ value, onChange, look }: { value: string; onChange(v: string): void; look: { path: string; sample: string }[] }) {
  const { info, say } = useStore.getState(), [busy, setBusy] = useState(false), [list, setList] = useState<string[]>([]), input = useRef<HTMLInputElement>(null);
  useEffect(() => { api.pictures(info!.id).then((l) => setList(l.map((x) => x.src)), () => {}); }, []);
  const up = async (f?: File) => { if (!f) return; setBusy(true); try { const { src } = await api.upload(info!.id, f); setList((l) => [src, ...l.filter((x) => x !== src)]); onChange(src); } catch (e) { say((e as Error).message); } setBusy(false); };
  return <><Text label="Picture address" value={value} onChange={onChange} look={look} /><div className="pics">{[...list, 'asset:monstera', 'asset:cactus', 'asset:snake', 'asset:coin'].map((s) => <button key={s} type="button" aria-label="Use this picture" aria-pressed={value === s} onClick={() => onChange(s)}><img src={api.assetUrl(s)} alt="" /></button>)}<button type="button" aria-label="Upload a picture" onClick={() => input.current!.click()}>{busy ? <span className="spin" /> : <I n="plus" />}</button><input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(e) => { void up(e.target.files?.[0]); e.target.value = ''; }} /></div></>;
}

function Prop({ screen, n, name, def, look, first }: { screen: Screen; n: Node; name: string; def: PropDef; look: { path: string; sample: string }[]; first: boolean }) {
  const v = n.props?.[name], set = (x?: Json) => setProp(screen.id, n.id, name, x), draft = useStore((s) => s.draft)!;
  const screens = Object.values(draft.screens).map((s) => [s.id, s.title || s.id] as [string, string]);
  switch (def.type) {
    case 'text': return <Row label={def.label} tall><Text area={n.type === 'text'} label={def.label} value={String(v ?? '')} onChange={(x) => set(x || (def.required ? '' : undefined))} look={look} auto={first} /></Row>;
    case 'number': return <Row label={def.label}><Num label={def.label} value={v as number} hint={String(def.default)} onChange={set} max={name === 'columns' ? 3 : 2000} min={name === 'columns' ? 1 : 0} /></Row>;
    case 'bool': return <Row label={def.label}><Flip label={def.label} on={v === true} onChange={set} /></Row>;
    case 'choice': return <Row label={def.label}>{def.choices!.length <= 3 ? <Seg label={def.label} value={String(v ?? def.default)} options={def.choices!.map((c) => [c, c[0].toUpperCase() + c.slice(1)])} onChange={set} /> : <Pick label={def.label} value={String(v ?? def.default)} options={def.choices!.map((c) => [c, c[0].toUpperCase() + c.slice(1)])} onChange={set} />}</Row>;
    case 'icon': return <Row label={def.label}><Icons value={v as string} onChange={set} /></Row>;
    case 'image': return <Row label={def.label} tall><Picture value={String(v ?? '')} onChange={set} look={look} /></Row>;
    case 'options': return <Row label={def.label} tall><textarea aria-label="One option per line" rows={4} value={(v as string[] ?? []).join('\n')} onChange={(e) => set(e.target.value.split('\n'))} /></Row>;
    case 'tabs': { const items = (v as { label: string; icon: string; to: string }[] | undefined) ?? [], put = (i: number, p: object) => set(items.map((t, j) => (j === i ? { ...t, ...p } : t)) as never);
      return <Row label={def.label} tall><div className="stackrows">{items.map((t, i) => <div key={i} className="card3"><Text label="Tab label" value={t.label} onChange={(x) => put(i, { label: x })} /><Icons value={t.icon} onChange={(x) => put(i, { icon: x ?? 'star' })} /><Pick label="Tab screen" value={t.to} options={screens} onChange={(x) => put(i, { to: x ?? '' })} /><IconButton icon="trash" label="Remove tab" onClick={() => set(items.filter((_, j) => j !== i) as never)} /></div>)}{items.length < 5 ? <Button icon="plus" kind="plain" onClick={() => set([...items, { label: 'Tab', icon: 'star', to: screen.id }] as never)}>Add tab</Button> : null}</div></Row>; }
  }
}

function Styles({ screen, ids }: { screen: Screen; ids: string[] }) {
  const nodes = ids.map((i) => find(screen, i)!).filter(Boolean), n = nodes[0], root = n.id === screen.layout.id, s: Style = n.style ?? {}, put = (p: Partial<Style>) => setStyle(screen.id, ids, p);
  const parent = parentOf(screen, n.id)?.parent, def = COMPONENTS[n.type], box = !!def?.container, words = ['text', 'button', 'badge'].includes(n.type), across = n.type === 'row', inRow = parent?.type === 'row';
  const width = s.width ?? (parent?.type !== 'row' && parent?.type !== 'stack' && FILLS.includes(n.type) ? 'fill' : 'wrap');
  const size = (label: string, k: 'width' | 'height', v: Style['width']) => <Row label={label} tall={typeof v === 'number'}><Seg label={label} value={typeof v === 'number' ? 'fixed' : v} options={[['fill', 'Fill'], ['wrap', 'Fit'], ['fixed', 'Fixed']]} onChange={(x) => put({ [k]: x === 'fixed' ? (typeof v === 'number' ? v : 120) : x })} />{typeof v === 'number' ? <Num label={label} value={v} onChange={(x) => put({ [k]: x ?? 0 })} hint="dp" /> : null}</Row>;
  return <>
    {box ? <section><h3>Layout</h3>
      <Row label="Gap"><Num label="Gap" value={s.gap} onChange={(x) => put({ gap: x })} /></Row>
      {n.type === 'list' || n.type === 'stack' ? null : <><Row label={across ? 'Up and down' : 'Align'}><Seg label="Align" value={s.align ?? (across ? 'center' : 'start')} options={[['start', across ? 'Top' : 'Left'], ['center', 'Middle'], ['end', across ? 'Bottom' : 'Right']]} onChange={(x) => put({ align: x as never })} /></Row>
        <Row label="Spread"><Pick label="Spread" value={s.justify ?? 'start'} options={[['start', 'At the start'], ['center', 'In the middle'], ['end', 'At the end'], ['between', 'Space between']]} onChange={(x) => put({ justify: x as never })} /></Row></>}
    </section> : null}
    {root ? null : <section><h3>Size</h3>{size('Width', 'width', width)}{n.type === 'divider' || n.type === 'spacer' ? null : size('Height', 'height', s.height ?? 'wrap')}{inRow ? <Row label="Share of row"><Num label="Share of the free space in the row" value={s.weight} max={20} hint="none" onChange={(x) => put({ weight: x || undefined })} /></Row> : null}</section>}
    {parent?.type === 'stack' ? <section><h3>Place in stack</h3><Row label="Corner"><Pick label="Corner" value={s.position ?? 'topStart'} options={['topStart', 'topCenter', 'topEnd', 'centerStart', 'center', 'centerEnd', 'bottomStart', 'bottomCenter', 'bottomEnd'].map((p) => [p, p.replace(/([A-Z])/g, ' $1').toLowerCase()])} onChange={(x) => put({ position: x as never })} /></Row><Row label="Move by"><Num label="Right" min={-1000} value={s.x} onChange={(x) => put({ x })} /><Num label="Down" min={-1000} value={s.y} onChange={(x) => put({ y: x })} /></Row></section> : null}
    <section><h3>Look</h3>
      {n.type === 'divider' ? null : <Row label="Background"><Color label="Background" value={s.background} onChange={(x) => put({ background: x })} /></Row>}
      {words || ['icon', 'divider', 'topBar'].includes(n.type) ? <Row label="Color"><Color label="Color" value={s.color} onChange={(x) => put({ color: x })} /></Row> : null}
      {words ? <Row label="Text"><Num label="Text size" value={s.fontSize} hint="auto" max={120} onChange={(x) => put({ fontSize: x || undefined })} /><Pick label="Weight" value={s.fontWeight} none="Auto" options={[['regular', 'Regular'], ['medium', 'Medium'], ['bold', 'Bold']]} onChange={(x) => put({ fontWeight: x as never })} /></Row> : null}
      {n.type === 'text' ? <Row label="Lines"><Seg label="Text alignment" value={s.textAlign ?? 'start'} options={[['start', 'Left'], ['center', 'Center'], ['end', 'Right']]} onChange={(x) => put({ textAlign: x as never, ...(x !== 'start' && !s.width ? { width: 'fill' } : {}) })} /></Row> : null}
      <Row label="Padding"><Num label="Left and right" value={s.paddingX ?? s.padding} onChange={(x) => put({ paddingX: x, paddingY: s.paddingY ?? s.padding, padding: undefined })} /><Num label="Top and bottom" value={s.paddingY ?? s.padding} onChange={(x) => put({ paddingY: x, paddingX: s.paddingX ?? s.padding, padding: undefined })} /></Row>
      {root ? null : <><Row label="Corners"><Num label="Corners" value={s.radius} max={200} onChange={(x) => put({ radius: x })} /></Row><Row label="Border"><Num label="Border width" value={s.borderWidth} max={20} onChange={(x) => put({ borderWidth: x || undefined, borderColor: x ? s.borderColor ?? '$line' : undefined })} />{s.borderWidth ? <Color label="Border color" value={s.borderColor} onChange={(x) => put({ borderColor: x })} /> : null}</Row><Row label="Shadow"><Flip label="Shadow" on={!!s.shadow} onChange={(x) => put({ shadow: x || undefined })} /></Row></>}
    </section>
  </>;
}

export function Values({ value, onChange, look, names }: { value: Record<string, Json>; onChange(v?: Record<string, Json>): void; look: { path: string; sample: string }[]; names?: string[] }) {
  const list = Object.entries(value), put = (e: [string, Json][]) => onChange(e.length ? Object.fromEntries(e) : undefined);
  return <div className="stackrows">{list.map(([k, v], i) => <div key={i} className="pairrow"><input aria-label="Name" value={k} readOnly={names?.includes(k)} onChange={(e) => put(list.map((x, j) => (j === i ? [e.target.value, v] : x)))} /><Text label={`Value of ${k}`} value={typeof v === 'string' ? v : JSON.stringify(v)} onChange={(x) => put(list.map((y, j) => (j === i ? [k, x] : y)))} look={look} /><IconButton icon="close" label="Remove value" onClick={() => put(list.filter((_, j) => j !== i))} /></div>)}<Button kind="plain" icon="plus" onClick={() => { let n = 'name', i = 2; while (n in value) n = `name${i++}`; put([...list, [n, '']]); }}>Add value</Button></div>;
}

/** Turns what was typed into true, false or a number where that is clearly meant. */
const typed = (s: string): Json => (s === 'true' ? true : s === 'false' ? false : /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : s);

export const KINDS: { do: ActionName; icon: string; name: string; about: string }[] = [
  { do: 'navigate', icon: 'phone', name: 'Open a screen', about: 'The same as drawing an arrow' }, { do: 'back', icon: 'undo', name: 'Go back', about: 'To the screen before' },
  { do: 'toast', icon: 'info', name: 'Show a message', about: 'A short note at the bottom' }, { do: 'openSheet', icon: 'sheet', name: 'Open a sheet', about: 'A panel that slides up' },
  { do: 'submit', icon: 'data', name: 'Send a form', about: 'What people typed goes to your API' }, { do: 'openUrl', icon: 'link', name: 'Open a web page', about: 'In the phone’s browser' },
  { do: 'setState', icon: 'switch', name: 'Change a value', about: 'For example, mark as liked' }, { do: 'refresh', icon: 'history', name: 'Load data again', about: 'Asks your API once more' },
  { do: 'closeSheet', icon: 'close', name: 'Close the sheet', about: 'Slides it away' }, { do: 'native', icon: 'bolt', name: 'Run app code', about: 'A function your developers added' },
];
/** One line that says what an action does, in words. */
export function inWords(a: Action, draft: Draft): string {
  const t = (k: string) => draft.screens[k]?.title || k;
  switch (a.do) { case 'navigate': return a.to ? `Opens ${t(a.to)}` : 'Opens a screen'; case 'toast': return `Shows “${a.text}”`; case 'submit': return a.endpoint ? `Sends to ${a.endpoint}` : 'Sends a form'; case 'openUrl': return `Opens ${a.url}`; case 'setState': return `Changes ${a.name || 'a value'}`; case 'native': return `Runs ${a.name || 'app code'}`; case 'openSheet': return 'Opens a sheet'; case 'closeSheet': return 'Closes the sheet'; case 'refresh': return 'Loads data again'; case 'back': return 'Goes back'; }
}
export function Choose({ screen, only, onPick, onClose }: { screen: Screen; only?: (k: ActionName) => boolean; onPick(a: Action): void; onClose?(): void }) {
  const draft = useStore((s) => s.draft)!, others = Object.keys(draft.screens).filter((k) => k !== screen.id), sheet = (screen.layout.children ?? []).find((c) => c.type === 'sheet');
  const start = (k: ActionName): Action => ({ do: k, ...(k === 'navigate' ? { to: others.length === 1 ? others[0] : '' } : k === 'toast' ? { text: 'Done' } : k === 'openUrl' ? { url: 'https://' } : k === 'submit' ? { endpoint: draft.endpoints[0]?.name ?? '' } : k === 'openSheet' ? { sheet: sheet?.id ?? '' } : k === 'setState' ? { name: Object.keys(screen.state ?? {})[0] ?? '', value: true } : k === 'native' ? { name: draft.app.natives?.[0] ?? '' } : {}) }) as Action;
  return <div className="choose"><header><b>What should happen?</b>{onClose ? <IconButton icon="close" label="Close" onClick={onClose} /> : null}</header>{KINDS.filter((k) => !only || only(k.do)).map((k) => <button key={k.do} type="button" onClick={() => onPick(start(k.do))}><I n={k.icon} s={18} /><span><b>{k.name}</b><small>{k.about}</small></span></button>)}</div>;
}

export function Actions({ list, onChange, screen, look, depth = 0, only }: { only?: boolean; list: Action[]; onChange(l: Action[]): void; screen: Screen; look: { path: string; sample: string }[]; depth?: number }) {
  const draft = useStore((s) => s.draft)!, screens = Object.values(draft.screens).map((s) => [s.id, s.title || s.id] as [string, string]);
  const sheets: [string, string][] = (screen.layout.children ?? []).filter((c) => c.type === 'sheet').map((c) => [c.id, String(c.props?.title || c.id)]);
  const [adding, setAdding] = useState(false), put = (i: number, p: object) => onChange(list.map((a, j) => (j === i ? ({ ...a, ...p } as Action) : a)));
  return <div className="stackrows">
    {list.map((a, i) => { const def = ACTIONS[a.do], rec = a as Record<string, any>; return <div key={i} className="action">
      <header><I n={KINDS.find((k) => k.do === a.do)?.icon ?? 'bolt'} s={17} /><b>{KINDS.find((k) => k.do === a.do)?.name ?? a.do}</b>{i ? <IconButton icon="up" label="Move up" onClick={() => { const l = [...list]; [l[i - 1], l[i]] = [l[i], l[i - 1]]; onChange(l); }} /> : null}<IconButton icon="trash" label="Remove action" onClick={() => onChange(list.filter((_, j) => j !== i))} /></header>
      {def?.fields.filter((f) => !only || f.type !== 'actions').map((f) => { const v = rec[f.name], set = (x: unknown) => { const n = { ...rec }; if (x === undefined) delete n[f.name]; else n[f.name] = x; onChange(list.map((y, j) => (j === i ? (n as Action) : y))); };
        const label = { to: 'Screen', params: 'Pass', name: 'Name', value: 'Value', endpoint: 'Endpoint', values: 'Send', onSuccess: 'If it works', onError: 'If it fails', data: 'Data', sheet: 'Sheet', url: 'Address', text: 'Message', args: 'Pass' }[f.name] ?? f.name;
        switch (f.type) {
          case 'screen': return <Row key={f.name} label={label}><Pick label={label} value={v} options={screens} onChange={(x) => { const need = draft.screens[x ?? '']?.params ?? []; put(i, { to: x ?? '', ...(need.length ? { params: Object.fromEntries(need.map((p) => [p, rec.params?.[p] ?? ''])) } : { params: undefined }) }); }} /></Row>;
          case 'state': return <Row key={f.name} label={label}><Pick label={label} value={v} options={Object.keys(screen.state ?? {}).map((k) => [k, k])} onChange={set} /></Row>;
          case 'endpoint': return <Row key={f.name} label={label}><Pick label={label} value={v} options={draft.endpoints.map((e) => [e.name, e.name])} onChange={set} /></Row>;
          case 'data': return <Row key={f.name} label={label}><Pick label={label} value={v} none="Everything" options={Object.keys(screen.data ?? {}).map((k) => [k, k])} onChange={set} /></Row>;
          case 'sheet': return <Row key={f.name} label={label}><Pick label={label} value={v} options={sheets} onChange={set} /></Row>;
          case 'values': return <Row key={f.name} label={label} tall><Values value={v ?? {}} onChange={set} look={look} names={a.do === 'navigate' ? draft.screens[a.to]?.params : undefined} /></Row>;
          case 'actions': return <Row key={f.name} label={label} tall><Actions list={v ?? []} onChange={(l) => set(l.length ? l : undefined)} screen={screen} look={look} depth={depth + 1} /></Row>;
          default: return <Row key={f.name} label={label} tall={f.type !== 'native'}><Text label={label} value={typeof v === 'string' ? v : v === undefined ? '' : JSON.stringify(v)} onChange={(x) => set(f.type === 'value' ? typed(x) : x)} look={f.type === 'native' ? undefined : look} /></Row>;
        } })}
    </div>; })}
    {only ? null : adding || (!list.length && !depth) ? <Choose screen={screen} only={(k) => depth < 2 || k !== 'submit'} onPick={(a) => { onChange([...list, a]); setAdding(false); }} onClose={list.length || depth ? () => setAdding(false) : undefined} /> : <Button kind="plain" icon="plus" onClick={() => setAdding(true)}>{list.length ? 'Then do something else' : 'Add something'}</Button>}
  </div>;
}

function ShowIf({ value, onChange, look }: { value?: Condition; onChange(v?: Condition): void; look: { path: string; sample: string }[] }) {
  if (!value) return <Button kind="plain" icon="plus" onClick={() => onChange({ value: look[0]?.path ?? 'state.', equals: '' })}>Show only sometimes</Button>;
  const kinds = [['equals', 'is'], ['notEquals', 'is not'], ['greater', 'is more than'], ['less', 'is less than'], ['empty', 'is empty'], ['filled', 'is not empty']] as [string, string][];
  const k = 'empty' in value ? (value.empty ? 'empty' : 'filled') : kinds.find(([x]) => x in value)?.[0] ?? 'equals', v = (value as unknown as Record<string, Json>)[k];
  const make = (path: string, kind: string, x: Json): Condition => ({ value: path, ...(kind === 'empty' ? { empty: true } : kind === 'filled' ? { empty: false } : { [kind]: kind === 'greater' || kind === 'less' ? Number(x) || 0 : x }) });
  return <div className="action"><header><b>Show only if</b><IconButton icon="trash" label="Always show" onClick={() => onChange(undefined)} /></header><Row label="Value"><Pick label="Value" value={value.value} options={look.map((f) => [f.path, f.path])} onChange={(x) => onChange(make(x ?? '', k, v ?? ''))} /></Row><Row label="Test"><Pick label="Test" value={k} options={kinds} onChange={(x) => onChange(make(value.value, x ?? 'equals', v ?? ''))} /></Row>{k === 'empty' || k === 'filled' ? null : <Row label="Compare to"><Text label="Compare to" value={String(v ?? '')} onChange={(x) => onChange(make(value.value, k, typed(x)))} /></Row>}</div>;
}

function NodePanel({ screen, n }: { screen: Screen; n: Node }) {
  const draft = useStore((s) => s.draft)!, [tab, setTab] = useState<'design' | 'actions'>('design'), def = COMPONENTS[n.type], look = lookupsFor(draft, screen, n), [id, setId] = useState(n.id);
  useEffect(() => setId(n.id), [n.id]);
  const change = (run: (x: Node) => void, g?: string) => changeNode(screen.id, n.id, run, g), addState = () => { let k = n.id.replace(/[^A-Za-z0-9]/g, '') || 'value', i = 2; while (screen.state && k in screen.state) k = `${n.id}${i++}`; useStore.getState().edit((d) => { const s = d.screens[screen.id]; s.state = { ...s.state, [k]: n.type === 'switch' || n.type === 'checkbox' ? false : '' }; find(s, n.id)!.bind = k; }); };
  const entries = Object.entries(def?.props ?? {}), firstText = entries.find(([, p]) => p.type === 'text')?.[0], arrays = arraysIn(draft, screen);
  return <>
    <div className="phead"><I n={def?.icon ?? 'star'} /><div><b>{def?.label ?? n.type}</b><input aria-label="Id" title="Id, used by arrows and sheets" value={id} onChange={(e) => setId(e.target.value)} onBlur={() => renameNode(screen.id, n.id, id)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} /></div><IconButton icon="up" label="Move earlier" onClick={() => nudge(-1)} /><IconButton icon="down" label="Move later" onClick={() => nudge(1)} /><IconButton icon="copy" label="Duplicate" onClick={duplicate} /><IconButton icon="trash" label="Delete" onClick={removeSelected} /></div>
    <div className="tabs" role="tablist"><button type="button" role="tab" aria-selected={tab === 'design'} onClick={() => setTab('design')}>Design</button><button type="button" role="tab" aria-selected={tab === 'actions'} onClick={() => setTab('actions')}>Actions{n.on?.tap?.length ? <em>{n.on.tap.length}</em> : null}</button></div>
    <div className="scroll">
      {tab === 'design' ? <>
        {def?.tappable ? <section className="does"><button type="button" onClick={() => setTab('actions')}><I n="bolt" s={17} /><span><b>When tapped</b><small>{n.on?.tap?.length ? n.on.tap.map((a) => inWords(a, draft)).join(', then ') : n.type === 'button' ? 'Does nothing yet. Choose what it does' : 'Nothing'}</small></span><I n="right" s={14} /></button></section> : null}
        {entries.length || def?.input || n.type === 'list' ? <section><h3>Content</h3>{entries.map(([k, p]) => <Prop key={k} screen={screen} n={n} name={k} def={p} look={look} first={k === firstText} />)}
          {n.type === 'list' ? <Row label="Repeat"><Pick label="Data to repeat" value={n.repeat?.items} none="No data" options={arrays.map((a) => [a, a.replace('data.', '')])} onChange={(x) => change((m) => { if (x) m.repeat = { items: x, as: m.repeat?.as ?? 'item', key: 'id' }; else delete m.repeat; })} /></Row> : null}
          {n.type === 'list' && !arrays.length ? <p className="tip">This screen has no lists in its data. Click the screen’s name and add data first.</p> : null}
          {def?.input ? <Row label="Saves to"><Pick label="State value" value={n.bind} options={Object.keys(screen.state ?? {}).map((k) => [k, k])} onChange={(x) => change((m) => { if (x) m.bind = x; else delete m.bind; })} />{n.bind ? null : <Button kind="plain" onClick={addState}>New</Button>}</Row> : null}
        </section> : null}
        <Styles screen={screen} ids={[n.id]} />
        <section><h3>Visibility</h3><ShowIf value={n.showIf} look={look} onChange={(v) => change((m) => { if (v) m.showIf = v; else delete m.showIf; }, `if:${n.id}`)} /></section>
      </> : <>
        {def?.tappable || !def?.input ? <section><h3>When tapped</h3>{def?.tappable ? <p className="tip">{n.on?.tap?.length ? 'These run from top to bottom.' : 'Choose below, or drag a dot from the component to a screen.'}</p> : null}{def?.tappable ? <Actions list={n.on?.tap ?? []} screen={screen} look={look} onChange={(l) => change((m) => { m.on = { ...m.on, tap: l }; if (!l.length) delete m.on.tap; if (!Object.keys(m.on).length) delete m.on; }, `tap:${n.id}`)} /> : <p className="tip">A {def?.label.toLowerCase()} cannot be tapped. Put it in a card to make it tappable.</p>}</section> : null}
        {def?.input ? <section><h3>When it changes</h3><Actions list={n.on?.change ?? []} screen={screen} look={look} onChange={(l) => change((m) => { m.on = { ...m.on, change: l }; if (!l.length) delete m.on.change; if (!Object.keys(m.on).length) delete m.on; }, `ch:${n.id}`)} /></section> : null}
      </>}
    </div>
  </>;
}

function ScreenPanel({ screen }: { screen: Screen }) {
  const draft = useStore((s) => s.draft)!, { edit } = useStore.getState(), set = (run: (s: Screen) => void, g?: string) => edit((d) => run(d.screens[screen.id]), g), [id, setId] = useState(screen.id);
  useEffect(() => setId(screen.id), [screen.id]);
  const look = lookupsFor(draft, screen, screen.layout), data = Object.entries(screen.data ?? {}), state = Object.entries(screen.state ?? {});
  const free = (base: string, has: object) => { let k = base, i = 2; while (k in has) k = base + i++; return k; };
  return <><div className="phead"><I n="phone" /><div><b>Screen</b><input aria-label="Screen id" value={id} onChange={(e) => setId(e.target.value)} onBlur={() => { renameScreen(screen.id, id); setId(screen.id); }} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} /></div><IconButton icon="trash" label="Delete screen" onClick={() => removeScreen(screen.id)} /></div>
    <div className="scroll">
      <section><Row label="Name"><Text label="Name" value={screen.title ?? ''} onChange={(v) => set((s) => { s.title = v; }, `t:${screen.id}`)} /></Row><Row label="Start screen"><Flip label="Start screen" on={draft.app.start === screen.id} onChange={(v) => { if (v) edit((d) => { d.app.start = screen.id; }); }} /></Row></section>
      <section><h3>Data<span><IconButton icon="plus" label="Add data" onClick={() => { if (!draft.sources.length) { window.dispatchEvent(new CustomEvent('panelark-open', { detail: 'data' })); return; } set((s) => { s.data ??= {}; const src = draft.sources[0].name; s.data[free(src.split('.')[0] || 'data', s.data)] = { source: src }; }); }} /></span></h3>
        {data.map(([k, d]) => <div key={k} className="action"><header><input aria-label="Data name" defaultValue={k} key={k} onBlur={(e) => { const n = e.target.value.trim().replace(/\W+/g, '_'); if (n && n !== k && !(n in (screen.data ?? {}))) set((s) => { s.data = Object.fromEntries(Object.entries(s.data!).map(([a, b]) => [a === k ? n : a, b])); }); else e.target.value = k; }} /><IconButton icon="trash" label="Remove data" onClick={() => set((s) => { delete s.data![k]; })} /></header><Row label="Source"><Pick label="Source" value={d.source} options={draft.sources.map((s) => [s.name, s.name])} onChange={(v) => v && set((s) => { s.data![k].source = v; })} /></Row><Row label="Send" tall><Values value={d.params ?? {}} look={(screen.params ?? []).map((p) => ({ path: `params.${p}`, sample: '' }))} onChange={(v) => set((s) => { if (v) s.data![k].params = v; else delete s.data![k].params; }, `dp:${k}`)} /></Row>{(['loading', 'empty', 'error'] as const).map((m) => <Row key={m} label={{ loading: 'Loading', empty: 'If empty', error: 'If it fails' }[m]}><input aria-label={m} placeholder={{ loading: 'Spinner', empty: 'Nothing here yet.', error: 'Could not load this.' }[m]} value={d[m] ?? ''} onChange={(e) => set((s) => { if (e.target.value) s.data![k][m] = e.target.value; else delete s.data![k][m]; }, `d${m}:${k}`)} /></Row>)}</div>)}
        {data.length ? null : <p className="tip">What this screen loads when it opens. Sources come from Data on the left.</p>}</section>
      <section><h3>State<span><IconButton icon="plus" label="Add state value" onClick={() => set((s) => { s.state ??= {}; s.state[free('value', s.state)] = ''; })} /></span></h3>
        {state.map(([k, v]) => <div key={k} className="pairrow"><input aria-label="State name" defaultValue={k} onBlur={(e) => { const n = e.target.value.trim().replace(/\W+/g, '_'); if (n && n !== k && !(n in (screen.state ?? {}))) set((s) => { s.state = Object.fromEntries(Object.entries(s.state!).map(([a, b]) => [a === k ? n : a, b])); }); else e.target.value = k; }} /><input aria-label={`First value of ${k}`} placeholder="empty" value={typeof v === 'string' ? v : JSON.stringify(v)} onChange={(e) => set((s) => { s.state![k] = typed(e.target.value); }, `st:${k}`)} /><IconButton icon="close" label="Remove state value" onClick={() => set((s) => { delete s.state![k]; })} /></div>)}
        {state.length ? null : <p className="tip">Values that change while the screen is open, such as what someone typed.</p>}</section>
      <section><h3>Values it needs<span><IconButton icon="plus" label="Add value" onClick={() => set((s) => { s.params ??= []; s.params.push(free('id', Object.fromEntries(s.params.map((p) => [p, 1])))); })} /></span></h3>
        {(screen.params ?? []).map((p, i) => <div key={i} className="pairrow one"><input aria-label="Value name" value={p} onChange={(e) => set((s) => { s.params![i] = e.target.value.replace(/\W+/g, '_'); }, `pa:${i}`)} /><IconButton icon="close" label="Remove" onClick={() => set((s) => { s.params!.splice(i, 1); })} /></div>)}
        {screen.params?.length ? null : <p className="tip">Passed in by the arrow that opens this screen, such as a product id.</p>}</section>
      <section><h3>When it opens</h3><Actions list={screen.on?.screenOpen ?? []} screen={screen} look={look} onChange={(l) => set((s) => { if (l.length) s.on = { screenOpen: l }; else delete s.on; }, `so:${screen.id}`)} /></section>
      <Styles screen={screen} ids={[screen.layout.id]} />
    </div></>;
}

/** The small window on a selected arrow: what a tap does, which screen it opens and what it passes. */
export function ArrowPop({ id }: { id: string }) {
  const draft = useStore((s) => s.draft)!, a = arrows(draft.screens).find((x) => arrowId(x) === id); if (!a || a.tab !== undefined) return null;
  const n = find(draft.screens[a.from], a.node)!, act = atPath(n, a.path)!, now = act.list[act.index] as Extract<Action, { do: 'navigate' }>, look = lookupsFor(draft, draft.screens[a.from], n), needs = draft.screens[now.to]?.params ?? [], sheets = (draft.screens[a.from].layout.children ?? []).filter((c) => c.type === 'sheet');
  const put = (x: Action) => { changeNode(a.from, a.node, (m) => { const t = atPath(m, a.path)!; t.list[t.index] = x; }); useStore.getState().select({ screen: a.from, nodes: [a.node] }); };
  const other: Record<string, () => Action> = { back: () => ({ do: 'back' }), openSheet: () => ({ do: 'openSheet', sheet: sheets[0]?.id ?? '' }), submit: () => ({ do: 'submit', endpoint: draft.endpoints[0]?.name ?? '' }), openUrl: () => ({ do: 'openUrl', url: 'https://' }), toast: () => ({ do: 'toast', text: 'Done' }) };
  return <div className="pop side"><header><b>{a.path[0] === 'change' ? 'When it changes' : 'When it is tapped'}</b><IconButton icon="trash" label="Delete arrow" onClick={() => removeArrow(id)} /><IconButton icon="close" label="Close" onClick={() => useStore.getState().selectEdge(undefined)} /></header>
    <Row label="Do"><Pick label="What it does" value="navigate" options={[['navigate', 'Open a screen'], ['back', 'Go back'], ...(sheets.length ? [['openSheet', 'Open a sheet'] as [string, string]] : []), ...(draft.endpoints.length ? [['submit', 'Send to endpoint'] as [string, string]] : []), ['openUrl', 'Open a web page'], ['toast', 'Show a message']]} onChange={(v) => { if (v && other[v]) put(other[v]()); }} /></Row>
    <Row label="Screen"><Pick label="Screen it opens" value={now.to} options={Object.values(draft.screens).map((s) => [s.id, s.title || s.id])} onChange={(x) => x && changeNode(a.from, a.node, (m) => { const t = atPath(m, a.path)!; (t.list[t.index] as any).to = x; })} /></Row>
    {needs.length || now.params ? <Row label="Pass" tall><Values value={now.params ?? {}} names={needs} look={look} onChange={(v) => changeNode(a.from, a.node, (m) => { const t = atPath(m, a.path)!, c = t.list[t.index] as any; if (v) c.params = v; else delete c.params; }, `ap:${id}`)} /></Row> : null}</div>;
}
function ArrowPanel({ id }: { id: string }) {
  const draft = useStore((s) => s.draft)!, a = arrows(draft.screens).find((x) => arrowId(x) === id); if (!a) return null;
  const screen = draft.screens[a.from], n = find(screen, a.node)!, at = a.tab === undefined ? atPath(n, a.path) : undefined, act = at?.list[at.index] as Extract<Action, { do: 'navigate' }> | undefined, look = lookupsFor(draft, screen, n), title = (s: string) => draft.screens[s]?.title || s;
  return <><div className="phead"><I n="arrow" /><div><b>Arrow</b><small>{title(a.from)} to {title(a.to)}</small></div><IconButton icon="trash" label="Delete arrow" onClick={() => removeArrow(id)} /></div><div className="scroll"><section><p className="tip">Tapping “{a.tab !== undefined ? String((n.props?.items as any[])[a.tab]?.label) : String(n.props?.text ?? n.id)}” opens {title(a.to)}.</p>{act ? <><Row label="Opens"><Pick label="Opens" value={act.to} options={Object.values(draft.screens).map((s) => [s.id, s.title || s.id])} onChange={(x) => x && changeNode(a.from, a.node, (m) => { const t = atPath(m, a.path)!; (t.list[t.index] as any).to = x; })} /></Row><Row label="Pass" tall><Values value={act.params ?? {}} names={draft.screens[act.to]?.params} look={look} onChange={(v) => changeNode(a.from, a.node, (m) => { const t = atPath(m, a.path)!, c = t.list[t.index] as any; if (v) c.params = v; else delete c.params; }, `ap:${id}`)} /></Row></> : <p className="tip">This arrow belongs to a tab. Select the bottom tabs to change it.</p>}</section></div></>;
}

export function Right() {
  const draft = useStore((s) => s.draft)!, pick = useStore((s) => s.pick), edge = useStore((s) => s.edge), screen = pick ? draft.screens[pick.screen] : undefined;
  let body: ReactNode;
  if (edge) body = <ArrowPanel id={edge} />;
  else if (screen && pick!.nodes.length > 1) body = <><div className="phead"><I n="stack" /><div><b>{pick!.nodes.length} selected</b></div><IconButton icon="trash" label="Delete" onClick={removeSelected} /></div><div className="scroll"><section><h3>Group</h3><div className="btnrow"><Button onClick={() => wrapIn('row')}>In a row</Button><Button onClick={() => wrapIn('column')}>In a column</Button><Button onClick={() => wrapIn('card')}>In a card</Button></div></section><Styles screen={screen} ids={pick!.nodes.filter((n) => find(screen, n))} /></div></>;
  else if (screen && pick!.nodes.length === 1 && find(screen, pick!.nodes[0])) { const n = find(screen, pick!.nodes[0])!; body = n.id === screen.layout.id ? <ScreenPanel screen={screen} /> : <NodePanel key={screen.id + n.id} screen={screen} n={n} />; }
  else if (screen) body = <ScreenPanel key={screen.id} screen={screen} />;
  else body = <div className="nothing"><I n="arrow" s={28} w={1.6} /><h3>Nothing selected</h3><p>Click a component to change it. Click a screen’s name for its data and settings.</p><dl>{[['Type on the screen', 'Double-click'], ['More choices', 'Right-click'], ['Move around', 'Scroll, or drag the background'], ['Zoom', `Pinch, or ${MOD}and scroll`], ['Select more', 'Shift and click'], ['Copy, paste', `${MOD}C, ${MOD}V`], ['Duplicate', `${MOD}D`], ['Undo, redo', `${MOD}Z, ${MOD}Shift Z`]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>;
  return <aside className="side right">{body}</aside>;
}
