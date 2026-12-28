/** The Panelark screen format, version 1. Screens are data only and never contain code. */
export const FORMAT_VERSION = 1;

export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

export interface Style {
  width?: 'fill' | 'wrap' | number;
  height?: 'fill' | 'wrap' | number;
  padding?: number;
  paddingX?: number;
  paddingY?: number;
  gap?: number;
  background?: string;
  color?: string;
  radius?: number;
  borderColor?: string;
  borderWidth?: number;
  shadow?: boolean;
  align?: 'start' | 'center' | 'end' | 'stretch';
  justify?: 'start' | 'center' | 'end' | 'between';
  /** Share of the free space inside a row or column. */
  weight?: number;
  fontSize?: number;
  fontWeight?: 'regular' | 'medium' | 'bold';
  textAlign?: 'start' | 'center' | 'end';
  /** Where a child sits inside a stack. */
  position?: 'topStart' | 'topCenter' | 'topEnd' | 'centerStart' | 'center' | 'centerEnd' | 'bottomStart' | 'bottomCenter' | 'bottomEnd';
  x?: number;
  y?: number;
}

export interface Condition {
  value: string;
  equals?: Json;
  notEquals?: Json;
  greater?: number;
  less?: number;
  empty?: boolean;
}

export type Action =
  | { do: 'navigate'; to: string; params?: Record<string, Json> }
  | { do: 'back' }
  | { do: 'setState'; name: string; value: Json }
  | { do: 'submit'; endpoint: string; values?: Record<string, Json>; onSuccess?: Action[]; onError?: Action[] }
  | { do: 'refresh'; data?: string }
  | { do: 'openSheet'; sheet: string }
  | { do: 'closeSheet' }
  | { do: 'openUrl'; url: string }
  | { do: 'toast'; text: string }
  | { do: 'native'; name: string; args?: Record<string, Json> };

export type ActionName = Action['do'];

export interface Node {
  id: string;
  type: string;
  /** Editor label. The phone ignores it. */
  name?: string;
  props?: Record<string, Json>;
  style?: Style;
  children?: Node[];
  repeat?: { items: string; as?: string; key?: string };
  showIf?: Condition;
  /** The state value an input reads and writes. */
  bind?: string;
  on?: { tap?: Action[]; change?: Action[] };
  /** Drawn instead when an older app does not know this component. */
  fallback?: Node;
}

export interface DataRef {
  source: string;
  params?: Record<string, Json>;
  loading?: string;
  empty?: string;
  error?: string;
}

export interface Screen {
  format: number;
  id: string;
  title?: string;
  params?: string[];
  data?: Record<string, DataRef>;
  state?: Record<string, Json>;
  layout: Node;
  on?: { screenOpen?: Action[] };
}

export interface Theme {
  colors: Record<string, string>;
  dark?: Record<string, string>;
  radius?: number;
}

export interface AppFile {
  format: number;
  id: string;
  name: string;
  start: string;
  screens: string[];
  theme: Theme;
  /** Names only. The app holds the real addresses. */
  sources?: string[];
  endpoints?: string[];
  natives?: string[];
  components?: string[];
}

export interface Bundle {
  app: AppFile;
  screens: Record<string, Screen>;
}

/** What the server signs and the phone verifies. */
export interface Release extends Bundle {
  project: string;
  version: number;
  publishedAt: string;
  rollbackOf?: number;
  draft?: boolean;
  /** Only in a preview: example data, so a phone can show the draft without a real API. */
  samples?: Record<string, Json>;
}

export interface Envelope {
  keyId: string;
  /** Base64 of the exact bytes that were signed. */
  payload: string;
  /** Base64 of an ECDSA P-256 / SHA-256 signature in DER form. */
  signature: string;
}
