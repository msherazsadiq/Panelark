import { addComponent, moveNode, useStore } from '../lib/store.ts';
import { find, holds, parentOf } from '../lib/tree.ts';

export type Drag = { kind: 'new'; type: string; label: string } | { kind: 'move'; screen: string; id: string; label: string };
interface Drop { screen: string; parent: string; index: number; line: { x: number; y: number; w: number; h: number } }

/** Finds the container and gap under the pointer. */
function locate(x: number, y: number, drag: Drag): Drop | undefined {
  const el = document.elementsFromPoint(x, y).map((e) => (e as HTMLElement).closest<HTMLElement>('[data-nid]')).find((e) => e && !e.dataset.copy); if (!el) return;
  const frame = el.closest<HTMLElement>('[data-screen]'); if (!frame) return;
  const screen = frame.dataset.screen!, s = useStore.getState().draft!.screens[screen]; let node = find(s, el.dataset.nid!); if (!node) return;
  const box = el.getBoundingClientRect(), edge = Math.min(12, box.height / 4);
  // Near the edge of a container means beside it, not inside it.
  const inside = holds(node.type) && (node.id === s.layout.id || !((y - box.top < edge || box.bottom - y < edge) && node.children?.length));
  if (!inside) node = parentOf(s, node.id)?.parent; if (!node) return;
  const q = (id: string) => frame.querySelector<HTMLElement>(`[data-nid="${CSS.escape(id)}"]:not([data-copy])`), host = q(node.id); if (!host) return;
  const h = host.getBoundingClientRect(), kids = (node.children ?? []).map((c, i) => ({ c, i, r: q(c.id)?.getBoundingClientRect() })).filter((k) => k.r && !['bottomTabs', 'sheet'].includes(k.c.type));
  const across = node.type === 'row' || (node.type === 'scroll' && node.props?.direction === 'horizontal');
  let index = kids.length ? kids.at(-1)!.i + 1 : 0, at = kids.length ? (across ? kids.at(-1)!.r!.right + 2 : kids.at(-1)!.r!.bottom + 2) : across ? h.left + 6 : h.top + 6;
  for (const k of kids) { if (k.c.type === 'topBar') continue; const mid = across ? k.r!.left + k.r!.width / 2 : k.r!.top + k.r!.height / 2; if ((across ? x : y) < mid) { index = k.i; at = across ? k.r!.left - 3 : k.r!.top - 3; break; } }
  void drag;
  return { screen, parent: node.id, index, line: across ? { x: at, y: h.top + 4, w: 3, h: Math.max(20, h.height - 8) } : { x: h.left + 6, y: at, w: Math.max(20, h.width - 12), h: 3 } };
}

/** Starts after a few pixels of movement, so a click stays a click. */
export function startDrag(e: { clientX: number; clientY: number }, drag: Drag, onClick?: () => void) {
  const x0 = e.clientX, y0 = e.clientY; let ghost: HTMLElement | undefined, line: HTMLElement | undefined, drop: Drop | undefined;
  const move = (m: PointerEvent) => {
    if (!ghost) { if (Math.hypot(m.clientX - x0, m.clientY - y0) < 5) return; ghost = Object.assign(document.createElement('div'), { className: 'drag-ghost', textContent: drag.label }); line = Object.assign(document.createElement('div'), { className: 'drag-line' }); document.body.append(ghost, line); document.body.classList.add('dragging'); }
    ghost.style.transform = `translate(${m.clientX + 12}px, ${m.clientY + 10}px)`;
    drop = locate(m.clientX, m.clientY, drag); line!.style.display = drop ? '' : 'none';
    if (drop) Object.assign(line!.style, { left: `${drop.line.x}px`, top: `${drop.line.y}px`, width: `${drop.line.w}px`, height: `${drop.line.h}px` });
  };
  const end = (commit: boolean) => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', cancel); window.removeEventListener('keydown', key, true); ghost?.remove(); line?.remove(); document.body.classList.remove('dragging');
    if (!commit) return; if (!ghost) { onClick?.(); return; } if (!drop) return;
    if (drag.kind === 'new') addComponent(drag.type, drop.screen, drop); else moveNode(drag.screen, drag.id, drop.screen, drop); };
  const up = () => end(true), cancel = () => end(false), key = (k: KeyboardEvent) => { if (k.key === 'Escape') { k.stopPropagation(); end(false); } };
  window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', cancel); window.addEventListener('keydown', key, true);
}
