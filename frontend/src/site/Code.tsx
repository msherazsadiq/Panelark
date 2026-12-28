import { useMemo } from 'react';
import { Copy } from '../lib/ui.tsx';
import { paint } from './highlight.ts';
export function Code({ code, lang, title }: { code: string; lang?: string; title?: string }) {
  const html = useMemo(() => paint(code, lang), [code, lang]);
  return <figure className="code"><figcaption><span>{title ?? ''}</span><Copy text={code} /></figcaption><pre tabIndex={0}><code dangerouslySetInnerHTML={{ __html: html }} /></pre></figure>;
}
