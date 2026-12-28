import type { Draft } from './draft.ts';

export type DemoKind = 'android' | 'multiplatform';
export interface DemoInfo { projectId: string; name: string; publicKey: string; serverUrl: string; draft: Draft }

const dec = new TextDecoder(), enc = new TextEncoder();
const kt = (s: string) => JSON.stringify(s).replaceAll('$', '\\$');
/** A Kotlin raw string cannot hold three quotes or a bare dollar sign. */
const raw = (s: string) => s.replaceAll('$', "${'$'}").replaceAll('"""', '""${\'"\'}');

/** Fills a project's values into the demo app files. `files` maps a path to its bytes. */
export function buildDemo(files: Record<string, Uint8Array>, info: DemoInfo, kind: DemoKind): Record<string, Uint8Array> {
  const out: Record<string, Uint8Array> = {};
  const folder = info.name.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'panelark-demo';
  for (const [path, bytes] of Object.entries(files)) {
    if (kind === 'android' && path.startsWith('iosApp/')) continue;
    out[`${folder}/${path}`] = bytes;
  }
  const config = `package com.panelark.demo

// Made for the project "${info.name.replaceAll('\n', ' ').replaceAll('*/', '')}". All three values are safe to ship in an app.
object PanelarkConfig {
    // The Android emulator reaches your computer at 10.0.2.2. For a real phone, use your computer's address on the Wi-Fi.
    const val SERVER_URL = ${kt(info.serverUrl)}
    const val PROJECT_ID = ${kt(info.projectId)}
    const val PUBLIC_KEY = ${kt(info.publicKey)}
}
`;
  const sources = `package com.panelark.demo

import com.panelark.PanelarkSetup

// Sample data from the editor, so the app works before your API is connected.
// To use your own API, pass dataBaseUrl to PanelarkClient and replace sample(...) with the line in the comment above it.
fun PanelarkSetup.demoData() {
${info.draft.sources.map((s) => `    // source(${kt(s.name)}, get(${kt(s.path)}))\n    source(${kt(s.name)}, sample("""${raw(JSON.stringify(s.sample ?? null, null, 2))}"""))`).join('\n\n')}
${info.draft.endpoints.length ? '\n' : ''}${info.draft.endpoints.map((e) => `    // endpoint(${kt(e.name)}, ${e.method.toLowerCase()}(${kt(e.path)}))\n    endpoint(${kt(e.name)}, sample("""{ "ok": true }"""))`).join('\n\n')}
}
`;
  const base = `${folder}/app/src/commonMain/kotlin/com/panelark/demo/`;
  out[base + 'PanelarkConfig.kt'] = enc.encode(config);
  out[base + 'DemoData.kt'] = enc.encode(sources);
  const strings = `${folder}/androidApp/src/main/res/values/strings.xml`;
  if (out[strings]) out[strings] = enc.encode(dec.decode(out[strings]).replace(/(<string name="app_name">)[^<]*/, (_, a: string) => a + (info.name.replace(/[<>"\\]/g, '').trim() || 'Demo').replace(/&/g, '&amp;').replace(/'/g, "\\'")));
  return out;
}
