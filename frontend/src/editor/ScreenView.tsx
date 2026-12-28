import { COMPONENTS, FILLS, ICONS, TEXT, asText, passes, readPath, resolve } from '@panelark/format';
import type { Action, Json, Node, Screen, Style, Theme } from '@panelark/format';
import { createContext, useContext } from 'react';
import type { CSSProperties, MouseEvent, PointerEvent, ReactNode } from 'react';
import { api } from '../lib/api.ts';

/** Draws a screen in the browser with the same rules as the mobile library. */
export interface ViewCtx {
  theme: Theme; dark?: boolean; screen: string;
  edit?: { selected: string[]; hidden: (id: string) => boolean; onDown(e: PointerEvent, id: string): void; onDouble(id: string): void };
  run?(actions: Action[] | undefined, scope: Record<string, unknown>): void;
  setState?(name: string, value: Json): void;
  sheet?: string; closeSheet?(): void;
}
const Ctx = createContext<ViewCtx>(null as never);

export const Icon = ({ name, size = 24, color = 'currentColor', width = 2 }: { name: string; size?: number; color?: string; width?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', display: 'block' }}><path d={Object.hasOwn(ICONS, name) ? ICONS[name] : ''} /></svg>
);

const POS: Record<string, CSSProperties> = {
  topStart: { left: 0, top: 0 }, topCenter: { left: '50%', top: 0, transform: 'translateX(-50%)' }, topEnd: { right: 0, top: 0 }, centerStart: { left: 0, top: '50%', transform: 'translateY(-50%)' }, center: { left: '50%', top: '50%', transform: 'translate(-50%,-50%)' },
  centerEnd: { right: 0, top: '50%', transform: 'translateY(-50%)' }, bottomStart: { left: 0, bottom: 0 }, bottomCenter: { left: '50%', bottom: 0, transform: 'translateX(-50%)' }, bottomEnd: { right: 0, bottom: 0 },
};
type Around = 'column' | 'row' | 'stack';
const flex = { start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch', between: 'space-between' };

export function useTheme() {
  const c = useContext(Ctx), colors = { ...c.theme.colors, ...(c.dark ? c.theme.dark : {}) };
  return { colors, color: (v?: string) => (!v ? undefined : v.startsWith('$') ? colors[v.slice(1)] : v), radius: c.theme.radius ?? 14 };
}

function box(n: Node, around: Around, color: (v?: string) => string | undefined): CSSProperties {
  const s: Style = n.style ?? {}, css: CSSProperties = {};
  const w = s.width ?? (around === 'column' && FILLS.includes(n.type) ? 'fill' : 'wrap');
  if (typeof w === 'number') { css.width = w; css.flexShrink = 0; } else if (w === 'fill') { if (around === 'row') { css.flex = '1 1 0'; css.minWidth = 0; } else css.width = '100%'; } else if (around === 'column') { css.alignSelf = 'inherit'; css.maxWidth = '100%'; } else if (around === 'row') css.minWidth = 0;
  if (typeof s.height === 'number') { css.height = s.height; css.flexShrink = 0; } else if (s.height === 'fill') { if (around === 'column') css.flexGrow = 1; else css.height = '100%'; }
  if (s.weight) { css.flex = `${s.weight} 1 0`; css.minWidth = 0; }
  const py = s.paddingY ?? s.padding, px = s.paddingX ?? s.padding;
  if (py || px) css.padding = `${py ?? 0}px ${px ?? 0}px`;
  if (s.background) css.background = color(s.background);
  if (s.radius) css.borderRadius = s.radius;
  if (s.borderWidth || s.borderColor) css.border = `${s.borderWidth ?? 1}px solid ${color(s.borderColor ?? '$line')}`;
  if (s.shadow) css.boxShadow = '0 2px 10px rgba(0,0,0,.14)';
  if (s.textAlign) css.textAlign = s.textAlign;
  if (around === 'stack') { css.position = 'absolute'; const at = POS[s.position ?? 'topStart']; Object.assign(css, at); if (s.x || s.y) css.translate = `${s.x ?? 0}px ${s.y ?? 0}px`; if (w === 'fill') css.width = '100%'; }
  return css;
}
const lines = (n: Node, dir: 'column' | 'row'): CSSProperties => ({ display: 'flex', flexDirection: dir, gap: n.style?.gap, alignItems: flex[n.style?.align ?? (dir === 'row' ? 'center' : 'start')], justifyContent: flex[n.style?.justify ?? 'start'] });

export function NodeView({ node: n, around, scope, copy }: { node: Node; around: Around; scope: Record<string, unknown>; copy?: number }): ReactNode {
  const c = useContext(Ctx), { color, radius } = useTheme();
  if (!c.edit && !passes(n.showIf, scope)) return null;
  if (c.edit?.hidden(n.id)) return null;
  const def = COMPONENTS[n.type];
  if (!def) return n.fallback ? <NodeView node={{ ...n.fallback, id: n.id }} around={around} scope={scope} copy={copy} /> : c.edit ? <div data-nid={n.id} onPointerDown={(e) => c.edit!.onDown(e, n.id)} className="pv-own" style={box(n, around, color)}>{n.type}</div> : null;

  const props = resolve(n.props ?? {}, scope) as Record<string, any>, css = box(n, around, color), s = n.style ?? {};
  const taps = n.on?.tap?.length ? n.on.tap : undefined, off = !!c.edit && !passes(n.showIf, scope);
  const wire = c.edit
    ? { 'data-nid': n.id, 'data-type': n.type, 'data-copy': copy || undefined, 'data-selected': c.edit.selected.includes(n.id) && !copy ? '' : undefined, onPointerDown: (e: PointerEvent) => c.edit!.onDown(e, n.id), onDoubleClick: (e: MouseEvent) => { e.stopPropagation(); c.edit!.onDouble(n.id); } }
    : taps ? { role: 'button', tabIndex: 0, onClick: (e: MouseEvent) => { e.stopPropagation(); c.run?.(taps, scope); }, onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' && e.target === e.currentTarget) c.run?.(taps, scope); } } : {};
  if (off) css.opacity = 0.45;
  if (taps && !c.edit) css.cursor = 'pointer';
  const kids = (dir: Around, sc = scope, k?: number) => (n.children ?? []).map((ch, i) => <NodeView key={(k ?? 0) + ':' + ch.id + i} node={ch} around={dir} scope={sc} copy={k ?? copy} />);
  const empty = c.edit && def.container && !n.children?.length ? <div className="pv-empty">Drop here</div> : null;
  const value = n.bind ? readPath(`state.${n.bind}`, scope) : undefined, set = (v: Json) => { if (n.bind) c.setState?.(n.bind, v); if (n.on?.change) c.run?.(n.on.change, { ...scope, state: { ...(scope.state as object), ...(n.bind ? { [n.bind]: v } : {}) } }); };

  switch (n.type) {
    case 'column': case 'card': return <div {...wire} style={{ ...lines(n, 'column'), overflow: s.radius ? 'hidden' : undefined, ...css }}>{kids('column')}{empty}</div>;
    case 'row': return <div {...wire} style={{ ...lines(n, 'row'), ...css }}>{kids('row')}{empty}</div>;
    case 'stack': return <div {...wire} style={{ minHeight: 40, overflow: 'hidden', ...css, position: around === 'stack' ? 'absolute' : 'relative' }}>{kids('stack')}{empty}</div>;
    case 'scroll': { const side = props.direction === 'horizontal'; return <div {...wire} style={{ ...lines(n, side ? 'row' : 'column'), overflow: c.edit ? 'hidden' : 'auto', scrollbarWidth: 'none', ...css }}>{side ? (n.children ?? []).map((ch, i) => <div key={ch.id + i} style={{ flex: 'none' }}><NodeView node={ch} around="row" scope={scope} copy={copy} /></div>) : kids('column')}{empty}</div>; }
    case 'list': {
      const items = n.repeat ? readPath(n.repeat.items, scope) : undefined, cols = Math.min(3, Math.max(1, Number(props.columns) || 1)), as = n.repeat?.as ?? 'item';
      const dataName = n.repeat?.items.split('.')[1], info = dataName ? (scope as any).$info?.[dataName] : undefined;
      if (!c.edit && n.repeat && Array.isArray(items) && !items.length) return <p style={{ padding: 24, textAlign: 'center', width: '100%', color: color('$quiet'), fontSize: 15 }}>{info?.empty ?? 'Nothing here yet.'}</p>;
      const rows = n.repeat ? (Array.isArray(items) && items.length ? items : c.edit ? [undefined] : []) : [null];
      const cell = (it: unknown, i: number) => { const sc = it === null ? scope : { ...scope, [as]: it }, k = i || undefined; return <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 0, minWidth: 0 }}>{kids('column', sc, k ?? copy)}</div>; };
      return <div {...wire} style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: s.gap, ...css }}>{empty ?? rows.map(cell)}</div>;
    }
    case 'spacer': return <div {...wire} style={{ ...css, ...(around === 'row' ? { width: props.size ?? 16, alignSelf: 'stretch' } : { height: props.size ?? 16, width: '100%' }), flexShrink: 0 }} />;
    case 'text': { const t = TEXT[props.variant] ?? TEXT.body; return <div {...wire} style={{ fontSize: s.fontSize ?? t.size, fontWeight: s.fontWeight ? { regular: 400, medium: 500, bold: 700 }[s.fontWeight] : t.weight, lineHeight: t.line, color: color(s.color ?? '$text'), overflowWrap: 'anywhere', whiteSpace: 'pre-line', letterSpacing: t.size > 20 ? '-0.02em' : undefined, ...(props.maxLines ? { display: '-webkit-box', WebkitLineClamp: props.maxLines, WebkitBoxOrient: 'vertical', overflow: 'hidden' } : {}), ...css }}>{asText(props.text) || (c.edit ? <span className="pv-blank">{String(n.props?.text ?? 'Text')}</span> : '')}</div>; }
    case 'image': { const src = api.assetUrl(asText(props.src)); return <div {...wire} style={{ overflow: 'hidden', minHeight: s.height ? undefined : 80, ...css }}>{src ? <img src={src} alt={asText(props.alt)} draggable={false} style={{ width: '100%', height: '100%', objectFit: props.fit === 'contain' ? 'contain' : 'cover', display: 'block' }} onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} onLoad={(e) => { e.currentTarget.style.visibility = ''; }} /> : null}</div>; }
    case 'icon': return <div {...wire} style={css}><Icon name={String(props.name)} size={Number(props.size) || 24} color={color(s.color ?? '$text')} /></div>;
    case 'divider': return <div {...wire} style={{ ...css, padding: 0, height: 1, background: color(s.color ?? '$line'), flexShrink: 0 }} />;
    case 'badge': { const tone = { primary: ['$primary', '$onPrimary'], neutral: ['$surface', '$text'], success: ['$success', '$background'], danger: ['$danger', '$background'] }[props.tone as string] ?? ['$primary', '$onPrimary']; return <div {...wire} style={{ borderRadius: 99, padding: '3px 10px', fontSize: 12, fontWeight: 600, background: color(tone[0]), color: color(s.color ?? tone[1]), ...css }}>{asText(props.text)}</div>; }
    case 'button': {
      const v = props.variant ?? 'filled', filled = v === 'filled';
      return <div {...wire} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: v === 'text' ? 40 : 50, padding: '0 20px', borderRadius: radius, fontWeight: 600, fontSize: s.fontSize ?? 16, background: filled ? color('$primary') : 'transparent', color: color(s.color ?? (filled ? '$onPrimary' : '$text')), border: v === 'outlined' ? `1.5px solid ${color('$line')}` : undefined, ...css }}>{props.icon ? <Icon name={props.icon} size={20} /> : null}<span>{asText(props.text)}</span></div>;
    }
    case 'textField': {
      const st: CSSProperties = { font: 'inherit', fontSize: 16, width: '100%', color: color('$text'), background: color('$surface'), border: `1px solid ${color('$line')}`, borderRadius: Math.min(radius, 14), padding: '12px 14px', resize: 'none', outlineColor: color('$primary') };
      const input = { value: asText(value), placeholder: asText(props.placeholder), readOnly: !!c.edit, tabIndex: c.edit ? -1 : 0, style: c.edit ? { ...st, pointerEvents: 'none' as const } : st, onChange: (e: { target: { value: string } }) => set(e.target.value) };
      return <label {...wire} style={{ display: 'flex', flexDirection: 'column', gap: 6, ...css }} onClick={c.edit ? (e) => e.preventDefault() : undefined}>{props.label ? <span style={{ fontSize: 13, fontWeight: 500, color: color('$quiet') }}>{asText(props.label)}</span> : null}{props.kind === 'multiline' ? <textarea rows={3} {...input} /> : <input type={{ email: 'email', password: 'password', number: 'number' }[props.kind as string] ?? 'text'} autoComplete="off" {...input} />}</label>;
    }
    case 'switch': case 'checkbox': {
      const on = value === true, sw = n.type === 'switch';
      const mark = sw ? <span style={{ width: 48, height: 28, borderRadius: 99, background: on ? color('$primary') : color('$line'), padding: 3, display: 'flex', justifyContent: on ? 'flex-end' : 'flex-start', flex: 'none' }}><i style={{ width: 22, height: 22, borderRadius: 99, background: on ? color('$onPrimary') : color('$background') }} /></span>
        : <span style={{ width: 24, height: 24, borderRadius: 7, flex: 'none', display: 'grid', placeItems: 'center', background: on ? color('$primary') : 'transparent', border: `2px solid ${color(on ? '$primary' : '$quiet')}`, color: color('$onPrimary') }}>{on ? <Icon name="check" size={16} width={3} /> : null}</span>;
      return <div {...wire} {...(c.edit ? {} : { role: sw ? 'switch' : 'checkbox', 'aria-checked': on, tabIndex: 0, onClick: () => set(!on), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); set(!on); } } })} style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 44, fontSize: 15, color: color('$text'), justifyContent: sw ? 'space-between' : 'flex-start', cursor: c.edit ? undefined : 'pointer', ...css }}>{sw ? null : mark}<span>{asText(props.label)}</span>{sw ? mark : null}</div>;
    }
    case 'select': return <div {...wire} style={{ display: 'flex', flexDirection: 'column', gap: 8, ...css }}>{props.label ? <span style={{ fontSize: 13, fontWeight: 500, color: color('$quiet') }}>{asText(props.label)}</span> : null}<div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{(Array.isArray(props.options) ? props.options : []).map((o: unknown, i: number) => { const on = asText(o) === asText(value); return <span key={i} {...(c.edit ? {} : { role: 'radio', 'aria-checked': on, tabIndex: 0, onClick: () => set(asText(o)) })} style={{ padding: '9px 16px', borderRadius: 99, fontSize: 14, fontWeight: 500, cursor: c.edit ? undefined : 'pointer', background: color(on ? '$primary' : '$surface'), color: color(on ? '$onPrimary' : '$text') }}>{asText(o)}</span>; })}</div></div>;
    case 'topBar': return <div {...wire} style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 56, padding: '0 20px', background: color('$background'), color: color(s.color ?? '$text'), ...css }}>{props.showBack ? <span {...(c.edit ? {} : { role: 'button', 'aria-label': 'Back', tabIndex: 0, onClick: () => c.run?.([{ do: 'back' }], scope) })} style={{ cursor: 'pointer', display: 'flex' }}><Icon name="back" /></span> : null}<span style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.01em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{asText(props.title)}</span></div>;
    case 'bottomTabs': return <div {...wire} style={{ display: 'flex', borderTop: `1px solid ${color('$line')}`, background: color('$background'), ...css }}>{(Array.isArray(props.items) ? props.items : []).map((t: any, i: number) => { const on = t?.to === c.screen; return <span key={i} {...(c.edit ? {} : { role: 'tab', 'aria-selected': on, tabIndex: 0, onClick: () => c.run?.([{ do: 'navigate', to: t.to, tab: true } as never], scope) })} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, padding: '9px 4px 11px', fontSize: 12, fontWeight: on ? 600 : 500, color: color(on ? '$text' : '$quiet'), cursor: c.edit ? undefined : 'pointer' }}><Icon name={t?.icon ?? 'star'} />{asText(t?.label)}</span>; })}</div>;
    case 'sheet': return <div {...wire} style={{ background: color('$background'), borderRadius: '24px 24px 0 0', boxShadow: '0 -6px 30px rgba(0,0,0,.18)', ...lines(n, 'column'), ...css, width: '100%' }}>{props.title ? <div style={{ fontSize: 18, fontWeight: 700, color: color('$text') }}>{asText(props.title)}</div> : null}{kids('column')}{empty}</div>;
    default: return null;
  }
}

/** A whole phone screen: bars stay in place, the middle scrolls, sheets slide over it. */
export function ScreenView({ screen, scope, ctx, grow }: { screen: Screen; scope: Record<string, unknown>; ctx: ViewCtx; grow?: boolean }) {
  const root = screen.layout, kids = root.children ?? [], of = (t: string) => kids.filter((k) => k.type === t), rest = kids.filter((k) => !['topBar', 'bottomTabs', 'sheet'].includes(k.type));
  const colors = { ...ctx.theme.colors, ...(ctx.dark ? ctx.theme.dark : {}) }, bg = root.style?.background, one = (k: Node) => <NodeView key={k.id} node={k} around="column" scope={scope} />;
  const sheets = of('sheet').filter((k) => ctx.edit || ctx.sheet === k.id);
  const body: Node = { ...root, type: 'column', children: [], style: { ...root.style, background: undefined } };
  return (
    <Ctx.Provider value={ctx}>
      <div className="pv" style={{ background: bg?.startsWith('$') ? colors[bg.slice(1)] : bg ?? colors.background, color: colors.text, height: grow ? undefined : '100%', minHeight: grow ? 'inherit' : undefined }}>
        {of('topBar').map(one)}
        <div className="pv-body" {...(ctx.edit ? { 'data-nid': root.id, 'data-type': 'column', onPointerDown: (e: PointerEvent) => ctx.edit!.onDown(e, root.id) } : {})} style={{ ...lines(body, 'column'), alignItems: flex[root.style?.align ?? 'start'], padding: root.style?.padding, overflowY: grow ? undefined : 'auto' }}>
          {rest.map(one)}{ctx.edit && !rest.length ? <div className="pv-empty">Drop components here</div> : null}
        </div>
        {of('bottomTabs').map(one)}
        {sheets.length && !ctx.edit ? <div className="pv-shade" onClick={ctx.closeSheet}><div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxHeight: '85%', overflow: 'auto' }}>{sheets.map(one)}</div></div> : sheets.map((k) => <div key={k.id} style={{ paddingTop: 16 }}>{one(k)}</div>)}
      </div>
    </Ctx.Provider>
  );
}
