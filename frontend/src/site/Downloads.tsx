import { Link } from 'react-router-dom';
import { SITE } from '../lib/api.ts';
import { I, useTitle } from '../lib/ui.tsx';
import { Code } from './Code.tsx';
import { LIBRARY, REPO } from './Layout.tsx';

export default function Downloads() {
  useTitle('Downloads');
  return <main className="wrap page dlpage"><h1>Downloads</h1><p className="big-lead">Panelark is a program you run yourself, and a library for your app. Both are free.</p>
    <section className="dlmain"><div><h2>Panelark</h2><p>The editor, the server and this documentation, in one folder. You need Node.js 22.18 or newer.</p><Code lang="bash" title="Terminal" code={'git clone https://github.com/msherazsadiq/Panelark.git\ncd Panelark\nnpm install\nnpm run dev'} /><p>No Git? Get the folder as a zip, then run the last two lines in it.</p><div className="btnrow"><a className="btn ink big" href={`${REPO}/archive/refs/heads/main.zip`}><I n="download" />Download the zip</a><a className="btn big" href={REPO} target="_blank" rel="noopener"><I n="github" />Source code</a></div></div>
      <ol className="steps"><li><b>Start it</b><p>Panelark opens at localhost:5173. The database is built in.</p></li><li><b>Make a project</b><p>Begin with the plant shop, or an empty screen.</p></li><li><b>Get the demo app</b><p>Your project’s page makes a phone app with your project already inside.</p></li><li><b>Publish</b><p>Change a screen, press Publish and open the app again.</p></li></ol></section>
    <section><h2>Demo app</h2><p>Panelark makes it for you, because it holds your project’s ID and key. Open a project and choose <b>Android app</b>, or <b>Android and iPhone app</b>. Then follow <Link to="/docs/demo-app">the demo app steps</Link>.</p>{SITE ? null : <p><Link className="btn ink" to="/projects">Open your projects</Link></p>}</section>
    <section><h2>Library</h2><p>For an app you already have. It works in Android apps that use Compose, and in Compose Multiplatform apps on Android and iPhone.</p><Code lang="kotlin" title="build.gradle.kts" code={'dependencies {\n    implementation("com.panelark:panelark-compose:0.1.0")\n}'} /><p className="notice"><I n="info" />The first release is not on Maven Central yet. Until it is, <Link to="/docs/install">build it once from the source</Link>, or start from the demo app, which includes it.</p><p><a className="btn" href={LIBRARY} target="_blank" rel="noopener"><I n="github" />Library source code</a></p></section>
    <section><h2>On a server</h2><p>For your team and for apps that real people use.</p><Code lang="bash" title="Terminal" code={'cp .env.example .env   # fill it in\ndocker compose up -d'} /><p><Link to="/docs/self-host">All the steps</Link></p></section>
    <section><h2>What you need</h2><div className="tw"><table><tbody><tr><th>Panelark</th><td>Node.js 22.18 or newer, on Mac, Windows or Linux</td></tr><tr><th>Android app</th><td>Android Studio 2025.3 or newer. Android 7 (API 24) or newer on the phone</td></tr><tr><th>iPhone app</th><td>A Mac with Xcode, plus Android Studio</td></tr><tr><th>Server</th><td>Docker, or Node.js and PostgreSQL 14 or newer</td></tr></tbody></table></div></section></main>;
}
