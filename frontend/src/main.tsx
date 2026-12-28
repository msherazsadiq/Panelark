import '@fontsource/instrument-sans/600.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/jetbrains-mono/400.css';
import { Component, StrictMode, Suspense, lazy } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Link, Navigate, RouterProvider, createBrowserRouter, createMemoryRouter } from 'react-router-dom';
import type { RouteObject } from 'react-router-dom';
import { EMBED, SITE } from './lib/api.ts';
import { Layout } from './site/Layout.tsx';
import './styles/base.css';
import './styles/site.css';

const wait = <main className="center"><p className="wait"><span className="spin" />Loading</p></main>;
const page = (load: () => Promise<{ default: () => ReactNode }>) => { const P = lazy(load); return <Suspense fallback={wait}><P /></Suspense>; };
const Missing = () => <main className="center"><h1>There is nothing here</h1><p>The page may have moved.</p><Link className="btn ink" to="/">Go to the start</Link></main>;

class Safe extends Component<{ children: ReactNode }, { error?: Error }> {
  state: { error?: Error } = {};
  static getDerivedStateFromError(error: Error) { return { error }; }
  render() { return this.state.error ? <main className="center"><h1>Something broke on this page</h1><p>{this.state.error.message}</p><button className="btn ink" onClick={() => location.reload()}>Load it again</button></main> : this.props.children; }
}

const reading: RouteObject[] = [
  { path: '/docs/:slug?', element: page(() => import('./site/Docs.tsx')) }, { path: '/components/:slug?', element: page(() => import('./site/Components.tsx')) },
  { path: '/:slug', element: page(() => import('./site/Company.tsx')) }, { path: '*', element: <Missing /> },
];
// The public website never contains the editor, and the app never contains the home page.
const routes: RouteObject[] = SITE
  ? [{ element: <Layout />, errorElement: <Missing />, children: [{ path: '/', element: page(() => import('./site/Home.tsx')) }, { path: '/downloads', element: page(() => import('./site/Downloads.tsx')) }, ...reading] }]
  : [{ element: page(() => import('./site/Gate.tsx')), errorElement: <Missing />, children: [
      { element: <Layout />, children: [{ path: '/', element: <Navigate to="/projects" replace /> }, { path: '/downloads', element: <Navigate to="/projects" replace /> }, { path: '/projects', element: page(() => import('./site/Projects.tsx')) }, { path: '/projects/:id', element: page(() => import('./site/ProjectPage.tsx')) }, ...reading] },
      { path: '/projects/:id/edit', element: <Safe>{page(() => import('./editor/Editor.tsx'))}</Safe> },
    ] }];
createRoot(document.getElementById('root')!).render(<StrictMode><Safe><RouterProvider router={(EMBED ? createMemoryRouter : createBrowserRouter)(routes)} /></Safe></StrictMode>);
