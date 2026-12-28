import type { ActionName, Json } from './types.ts';

export type PropType = 'text' | 'number' | 'bool' | 'choice' | 'icon' | 'image' | 'options' | 'tabs';
export interface PropDef { type: PropType; label: string; choices?: string[]; default?: Json; required?: boolean; help: string }
export interface ComponentDef {
  label: string;
  group: 'Layout' | 'Content' | 'Input' | 'App frame';
  icon: string;
  help: string;
  container?: boolean;
  input?: boolean;
  tappable?: boolean;
  props: Record<string, PropDef>;
  /** First library version that can draw it. */
  since: string;
}

const text = (label: string, help: string, d: Json = '', required = false): PropDef => ({ type: 'text', label, help, default: d, required });
const choice = (label: string, choices: string[], d: string, help: string): PropDef => ({ type: 'choice', label, choices, default: d, help });

export const COMPONENTS: Record<string, ComponentDef> = {
  column: { label: 'Column', group: 'Layout', icon: 'column', help: 'Places its children from top to bottom.', container: true, tappable: true, props: {}, since: '0.1.0' },
  row: { label: 'Row', group: 'Layout', icon: 'row', help: 'Places its children side by side.', container: true, tappable: true, props: {}, since: '0.1.0' },
  stack: { label: 'Stack', group: 'Layout', icon: 'stack', help: 'Places its children on top of each other. The only place where free x and y positions are allowed.', container: true, tappable: true, props: {}, since: '0.1.0' },
  scroll: { label: 'Scroll', group: 'Layout', icon: 'scroll', help: 'Lets its content scroll, down or sideways.', container: true, props: { direction: choice('Direction', ['vertical', 'horizontal'], 'vertical', 'Which way the content scrolls.') }, since: '0.1.0' },
  list: { label: 'List', group: 'Layout', icon: 'list', help: 'Repeats its children for every item in a data source.', container: true, props: { columns: { type: 'number', label: 'Columns', default: 1, help: 'How many items sit side by side, from 1 to 3.' } }, since: '0.1.0' },
  card: { label: 'Card', group: 'Layout', icon: 'card', help: 'A column with a background, rounded corners and a tap action.', container: true, tappable: true, props: {}, since: '0.1.0' },
  spacer: { label: 'Spacer', group: 'Layout', icon: 'spacer', help: 'Empty space between two components.', props: { size: { type: 'number', label: 'Size', default: 16, help: 'Space in dp.' } }, since: '0.1.0' },
  text: { label: 'Text', group: 'Content', icon: 'text', help: 'Shows words. Use {{ }} to show a value from data.', tappable: true, props: { text: text('Text', 'What it says.', 'Text', true), variant: choice('Style', ['display', 'heading', 'title', 'body', 'caption'], 'body', 'Size and weight.'), maxLines: { type: 'number', label: 'Max lines', default: 0, help: 'Cuts longer text with an ellipsis. 0 means no limit.' } }, since: '0.1.0' },
  image: { label: 'Image', group: 'Content', icon: 'image', help: 'Shows a picture from a web address or an upload.', tappable: true, props: { src: { type: 'image', label: 'Picture', default: '', required: true, help: 'A web address, an uploaded picture, or a value from data.' }, alt: text('Description', 'Read aloud by screen readers.'), fit: choice('Fit', ['cover', 'contain'], 'cover', 'Fill the space, or show the whole picture.') }, since: '0.1.0' },
  icon: { label: 'Icon', group: 'Content', icon: 'star', help: 'A line icon from the built-in set.', tappable: true, props: { name: { type: 'icon', label: 'Icon', default: 'star', required: true, help: 'The icon to show.' }, size: { type: 'number', label: 'Size', default: 24, help: 'Width and height in dp.' } }, since: '0.1.0' },
  divider: { label: 'Divider', group: 'Content', icon: 'divider', help: 'A thin line.', props: {}, since: '0.1.0' },
  badge: { label: 'Badge', group: 'Content', icon: 'badge', help: 'A short label in a colored pill.', props: { text: text('Text', 'What it says.', 'New', true), tone: choice('Tone', ['primary', 'neutral', 'success', 'danger'], 'primary', 'Its color.') }, since: '0.1.0' },
  button: { label: 'Button', group: 'Input', icon: 'button', help: 'Runs actions when tapped.', tappable: true, props: { text: text('Text', 'What it says.', 'Button', true), variant: choice('Style', ['filled', 'outlined', 'text'], 'filled', 'How strong it looks.'), icon: { type: 'icon', label: 'Icon', default: '', help: 'An icon before the text.' } }, since: '0.1.0' },
  textField: { label: 'Text field', group: 'Input', icon: 'textField', help: 'Lets people type. Needs a state value to write to.', input: true, props: { label: text('Label', 'Shown above the field.', 'Label'), placeholder: text('Placeholder', 'Shown while it is empty.'), kind: choice('Keyboard', ['text', 'email', 'password', 'number', 'multiline'], 'text', 'Which keyboard opens.') }, since: '0.1.0' },
  switch: { label: 'Switch', group: 'Input', icon: 'switch', help: 'Turns a state value on or off.', input: true, props: { label: text('Label', 'Shown beside the switch.', 'Label') }, since: '0.1.0' },
  checkbox: { label: 'Checkbox', group: 'Input', icon: 'checkbox', help: 'Ticks a state value.', input: true, props: { label: text('Label', 'Shown beside the box.', 'Label') }, since: '0.1.0' },
  select: { label: 'Select', group: 'Input', icon: 'select', help: 'Lets people pick one option.', input: true, props: { label: text('Label', 'Shown above the options.', 'Label'), options: { type: 'options', label: 'Options', default: ['One', 'Two'], required: true, help: 'One option per line.' } }, since: '0.1.0' },
  topBar: { label: 'Top bar', group: 'App frame', icon: 'topBar', help: 'The title at the top of a screen. Stays in place while the screen scrolls.', props: { title: text('Title', 'What it says.', 'Title'), showBack: { type: 'bool', label: 'Back arrow', default: false, help: 'Shows an arrow that goes to the previous screen.' } }, since: '0.1.0' },
  bottomTabs: { label: 'Bottom tabs', group: 'App frame', icon: 'bottomTabs', help: 'Tabs at the bottom that switch between main screens.', props: { items: { type: 'tabs', label: 'Tabs', default: [], required: true, help: 'Each tab has a label, an icon and a screen.' } }, since: '0.1.0' },
  sheet: { label: 'Bottom sheet', group: 'App frame', icon: 'sheet', help: 'A panel that slides up. Open it with the openSheet action.', container: true, props: { title: text('Title', 'Shown at the top of the sheet.') }, since: '0.1.0' },
};

export interface ActionDef { label: string; help: string; fields: { name: string; type: 'screen' | 'text' | 'value' | 'state' | 'endpoint' | 'data' | 'sheet' | 'values' | 'actions' | 'native'; required?: boolean; help: string }[] }

export const ACTIONS: Record<ActionName, ActionDef> = {
  navigate: { label: 'Go to screen', help: 'Opens another screen. This is what an arrow on the canvas draws.', fields: [{ name: 'to', type: 'screen', required: true, help: 'The id of the screen to open.' }, { name: 'params', type: 'values', help: 'Values to pass to it.' }] },
  back: { label: 'Go back', help: 'Returns to the previous screen.', fields: [] },
  setState: { label: 'Set a value', help: 'Changes a state value on this screen.', fields: [{ name: 'name', type: 'state', required: true, help: 'The state value to change.' }, { name: 'value', type: 'value', required: true, help: 'What to set it to.' }] },
  submit: { label: 'Send to endpoint', help: 'Sends values to one of your endpoints.', fields: [{ name: 'endpoint', type: 'endpoint', required: true, help: 'The name your app registered.' }, { name: 'values', type: 'values', help: 'What to send. Leave out to send all state values.' }, { name: 'onSuccess', type: 'actions', help: 'Actions to run when it works.' }, { name: 'onError', type: 'actions', help: 'Actions to run when it fails.' }] },
  refresh: { label: 'Reload data', help: 'Loads data again.', fields: [{ name: 'data', type: 'data', help: 'The data to load. Leave out to reload everything on the screen.' }] },
  openSheet: { label: 'Open sheet', help: 'Slides up a bottom sheet on this screen.', fields: [{ name: 'sheet', type: 'sheet', required: true, help: 'The id of the bottom sheet.' }] },
  closeSheet: { label: 'Close sheet', help: 'Closes the open bottom sheet.', fields: [] },
  openUrl: { label: 'Open link', help: 'Opens a web page in the browser.', fields: [{ name: 'url', type: 'text', required: true, help: 'A full address that starts with https://' }] },
  toast: { label: 'Show message', help: 'Shows a short message at the bottom.', fields: [{ name: 'text', type: 'text', required: true, help: 'What it says.' }] },
  native: { label: 'Run app function', help: 'Calls a function your app registered.', fields: [{ name: 'name', type: 'native', required: true, help: 'The name your app registered.' }, { name: 'args', type: 'values', help: 'Values to pass to it.' }] },
};

export const STYLE_KEYS = ['width', 'height', 'padding', 'paddingX', 'paddingY', 'gap', 'background', 'color', 'radius', 'borderColor', 'borderWidth', 'shadow', 'align', 'justify', 'weight', 'fontSize', 'fontWeight', 'textAlign', 'position', 'x', 'y'] as const;

/** Every theme has these. More can be added. */
export const THEME_COLORS: Record<string, { light: string; dark: string; help: string }> = {
  primary: { light: '#18181B', dark: '#FFFFFF', help: 'Buttons and highlights' },
  onPrimary: { light: '#FFFFFF', dark: '#18181B', help: 'Text on the primary color' },
  background: { light: '#FFFFFF', dark: '#121214', help: 'Behind every screen' },
  surface: { light: '#F4F4F6', dark: '#1F1F23', help: 'Cards and fields' },
  text: { light: '#18181B', dark: '#F4F4F6', help: 'Main text' },
  quiet: { light: '#62626B', dark: '#A9A9B2', help: 'Secondary text' },
  line: { light: '#E2E2E6', dark: '#35353B', help: 'Lines and borders' },
  danger: { light: '#C2293F', dark: '#FF8A9A', help: 'Errors' },
  success: { light: '#1E6446', dark: '#6CC497', help: 'Good news' },
};

export const defaultTheme = () => ({
  colors: Object.fromEntries(Object.entries(THEME_COLORS).map(([k, v]) => [k, v.light])),
  dark: Object.fromEntries(Object.entries(THEME_COLORS).map(([k, v]) => [k, v.dark])),
  radius: 14,
});

/** In a column these stretch across by default. Everything else is as wide as its content. */
export const FILLS = ['column', 'row', 'stack', 'scroll', 'list', 'card', 'image', 'divider', 'textField', 'switch', 'checkbox', 'select', 'topBar', 'bottomTabs', 'sheet'];

/** Text sizes in sp, with weight and line height. */
export const TEXT: Record<string, { size: number; weight: number; line: number }> = {
  display: { size: 34, weight: 700, line: 1.12 }, heading: { size: 24, weight: 700, line: 1.2 }, title: { size: 16, weight: 600, line: 1.35 }, body: { size: 15, weight: 400, line: 1.45 }, caption: { size: 13, weight: 400, line: 1.4 },
};
