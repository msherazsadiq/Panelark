// A project as one file, to keep a copy or to move it to another Panelark.
import { isDraft } from '@panelark/format';
import type { Draft } from '@panelark/format';
import { api } from './api.ts';
import type { ProjectInfo } from './api.ts';

interface ProjectFile { panelark: 1; name: string; draft: Draft; pictures: Record<string, string> }
const BUILT_IN = /^asset:[a-z]+$/;
const used = (d: Draft) => [...new Set([...JSON.stringify(d).matchAll(/"(asset:[\w-]+)"/g)].map((m) => m[1]))].filter((s) => !BUILT_IN.test(s));

export async function projectFile(id: string): Promise<Blob> {
  const { draft, name } = await api.project(id), pictures: Record<string, string> = {};
  for (const src of used(draft)) {
    const r = await fetch(api.assetUrl(src)); if (!r.ok) continue;
    const b = await r.blob(); pictures[src] = await new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(String(f.result)); f.onerror = () => no(f.error); f.readAsDataURL(b); });
  }
  return new Blob([JSON.stringify({ panelark: 1, name, draft, pictures } satisfies ProjectFile, null, 1)], { type: 'application/json' });
}

export async function readProjectFile(file: File): Promise<ProjectFile> {
  let v: ProjectFile; try { v = JSON.parse(await file.text()); } catch { throw new Error('This is not a Panelark project file.'); }
  if (v?.panelark !== 1 || !isDraft(v.draft)) throw new Error('This is not a Panelark project file.');
  return v;
}
/** Makes a new project from the file. It gets its own ID and key, so apps that used the old one keep using the old one. */
export async function importProject(v: ProjectFile, name: string): Promise<ProjectInfo> {
  const p = await api.create(name, 'blank');
  try {
    let text = JSON.stringify(v.draft);
    for (const [src, url] of Object.entries(v.pictures ?? {})) {
      const [, type = '', data = ''] = /^data:([\w/+.-]+);base64,(.*)$/.exec(url) ?? []; if (!data) continue;
      const up = await api.upload(p.id, new File([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], 'picture', { type }));
      text = text.replaceAll(`"${src}"`, `"${up.src}"`);
    }
    const draft = JSON.parse(text) as Draft; draft.app.name = name;
    return await api.save(p.id, p.rev, draft);
  } catch (e) { await api.remove(p.id).catch(() => {}); throw e; }
}
