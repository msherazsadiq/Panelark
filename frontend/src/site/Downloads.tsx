import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.ts';
import { I, useLoad, useTitle } from '../lib/ui.tsx';
import { Code } from './Code.tsx';
import { DownloadButtons } from './ProjectPage.tsx';

export function Downloads() {
  useTitle('Downloads'); const { value } = useLoad(async () => ((await api.me()) ? api.projects() : []), []), [id, setId] = useState<string>(), p = value?.find((x) => x.id === id) ?? value?.[0];
  return <main className="wrap page dlpage"><h1>Downloads</h1><p className="big-lead">Get a phone app running with your own screens, or add Panelark to the app you already have.</p>
    <section className="dlmain"><div><h2>Demo app</h2><p>A small, complete app made for your project. Your project ID, public key and example data are already filled in, and the library is already added.</p>
      {p ? <><label className="field"><span>For which project?</span><select value={p.id} onChange={(e) => setId(e.target.value)}>{value!.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label><DownloadButtons id={p.id} name={p.name} />{p.live ? null : <p className="notice"><I n="info" />Publish this project once in the <Link to={`/projects/${p.id}/edit`}>editor</Link>, so the app has something to show.</p>}</> : <p><Link className="btn ink big" to="/projects">Create a project first</Link></p>}</div>
      <ol className="steps"><li><b>Unzip it</b><p>Keep the folder somewhere without spaces in its path.</p></li><li><b>Open the folder in Android Studio</b><p>Choose File, then Open. The first sync downloads the build tools and takes a few minutes.</p></li><li><b>Press Run</b><p>Pick an emulator or a connected phone. Your published screens appear.</p></li><li><b>Change something</b><p>Edit a screen here, press Publish, and open the app again.</p></li></ol></section>
    <section><h2>Library</h2><p>For an app you already have. It works in Android apps that use Compose, and in Compose Multiplatform apps on Android and iPhone.</p><Code lang="kotlin" title="build.gradle.kts" code={'dependencies {\n    implementation("com.panelark:panelark-compose:0.1.0")\n}'} /><p className="notice"><I n="info" />The library is not on Maven Central yet. Until it is, <Link to="/docs/install">add it from the source</Link>, or start from the demo app, which includes it.</p></section>
    <section><h2>Your own server</h2><p>Panelark is one Node.js program that serves this website, the editor and your apps.</p><Code lang="bash" title="Terminal" code={'npm install\nnpm run build\nnpm start'} /><p><Link to="/docs/self-host">Run it on your own server</Link></p></section>
    <section><h2>What you need</h2><table className="need"><tbody><tr><th>Android app</th><td>Android Studio 2025.3 or newer. Android 7 (API 24) or newer on the phone.</td></tr><tr><th>iPhone app</th><td>A Mac with Xcode, plus Android Studio.</td></tr><tr><th>Server</th><td>Node.js 22.18 or newer. PostgreSQL for real use; a built-in database is used on your own computer.</td></tr></tbody></table></section></main>;
}
