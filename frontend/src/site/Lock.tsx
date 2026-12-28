import { api } from '../lib/api.ts';
import { IconButton } from '../lib/ui.tsx';
import { useServer } from './Gate.tsx';

/** Only where a password is set: closes this browser's session. */
export default function Lock() { return useServer()?.password ? <IconButton icon="lock" label="Lock this browser" onClick={async () => { await api.signOut(); location.assign('/'); }} /> : null; }
