import '@fontsource/instrument-sans/600.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/jetbrains-mono/400.css';
import { Component, StrictMode, Suspense, lazy } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Link, RouterProvider, createBrowserRouter, createMemoryRouter } from 'react-router-dom';
import { DEMO } from './lib/api.ts';
import { Site } from './site/Site.tsx';
import { Home } from './site/Home.tsx';
import { SignIn } from './site/SignIn.tsx';
import { Account } from './site/Account.tsx';
import { Projects } from './site/Projects.tsx';
import { ProjectPage } from './site/ProjectPage.tsx';
import { Downloads } from './site/Downloads.tsx';
import './styles/base.css';
import './styles/site.css';

const Editor = lazy(() => import('./editor/Editor.tsx')), Docs = lazy(() => import('./site/Docs.tsx')), Components = lazy(() => import('./site/Components.tsx')), Company = lazy(() => import('./site/Company.tsx'));
const wait = <main className="center"><p className="wait"><span className="spin" />Loading</p></main>;
const Missing = () => <main className="center"><h1>There is nothing here</h1><p>The page may have moved.</p><Link className="btn ink" to="/">Go to the start</Link></main>;

class Safe extends Component<{ children: ReactNode }, { error?: Error }> {
  state: { error?: Error } = {};
  static getDerivedStateFromError(error: Error) { return { error }; }
  render() { return this.state.error ? <main className="center"><h1>Something broke on this page</h1><p>{this.state.error.message}</p><button className="btn ink" onClick={() => location.reload()}>Load it again</button></main> : this.props.children; }
}
const router = (DEMO ? createMemoryRouter : createBrowserRouter)([
  { element: <Site />, errorElement: <Missing />, children: [
    { path: '/', element: <Home /> }, { path: '/downloads', element: <Downloads /> }, { path: '/signin', element: <SignIn /> }, { path: '/signup', element: <SignIn fresh /> }, { path: '/account', element: <Account /> }, { path: '/projects', element: <Projects /> }, { path: '/projects/:id', element: <ProjectPage /> },
    { path: '/docs/:slug?', element: <Suspense fallback={wait}><Docs /></Suspense> }, { path: '/components/:slug?', element: <Suspense fallback={wait}><Components /></Suspense> }, { path: '/:slug', element: <Suspense fallback={wait}><Company /></Suspense> }, { path: '*', element: <Missing /> },
  ] },
  { path: '/projects/:id/edit', element: <Safe><Suspense fallback={wait}><Editor /></Suspense></Safe> },
]);
createRoot(document.getElementById('root')!).render(<StrictMode><Safe><RouterProvider router={router} /></Safe></StrictMode>);
