import type { Action, Json, Node, Style } from '@panelark/format';

/** Live examples for the component pages. Each one is checked by the tests, so it can be pasted into the editor. */
export interface Example { title: string; about: string; nodes: Node[]; state?: Record<string, Json>; pad?: number; h?: number; wide?: boolean }

let n = 0;
const id = (t: string) => `${t}_${++n}`;
const el = (type: string, props: Record<string, Json> = {}, style?: Style, more: Partial<Node> = {}): Node => ({ id: id(type), type, ...(Object.keys(props).length ? { props } : {}), ...(style ? { style } : {}), ...more });
const box = (type: string, style: Style, children: Node[], more: Partial<Node> = {}): Node => ({ id: id(type), type, style, ...more, children });
const text = (t: string, variant = 'body', style?: Style) => el('text', { text: t, variant }, style);
const say = (t: string): { tap: Action[] } => ({ tap: [{ do: 'toast', text: t }] });
const button = (t: string, props: Record<string, Json> = {}, style?: Style, msg = `You tapped ${t}`) => el('button', { text: t, ...props }, style, { on: say(msg) });
const tile = (label: string, style: Style = {}) => box('column', { padding: 14, radius: 10, background: '$surface', ...style }, [text(label, 'caption', { color: '$text' })]);
const pic = (src: string, style: Style, alt: string, fit = 'cover') => el('image', { src: `asset:${src}`, alt, fit }, style);

export const EXAMPLES: Record<string, Example[]> = {
  column: [
    { title: 'Column', about: 'Children sit under each other, with the same gap between them.', nodes: [box('column', { gap: 10 }, [tile('One'), tile('Two'), tile('Three')])] },
    { title: 'Centered', about: 'Set align to center to line children up in the middle.', nodes: [box('column', { gap: 8, align: 'center', padding: 24, background: '$surface', radius: 16 }, [el('icon', { name: 'check', size: 32 }), text('Order placed', 'heading'), text('We will email you when it ships.', 'body', { color: '$quiet', textAlign: 'center' })])] },
  ],
  row: [
    { title: 'Row', about: 'Children sit side by side.', nodes: [box('row', { gap: 10, align: 'center' }, [el('icon', { name: 'map' }), text('Green Street 12')])] },
    { title: 'Push apart', about: 'Set justify to between to put the free space in the middle.', nodes: [box('row', { justify: 'between', align: 'center' }, [text('Total', 'title'), text('$35', 'title')])] },
    { title: 'Shared width', about: 'Children with a weight share the free space. Here the second one gets twice as much.', nodes: [box('row', { gap: 10 }, [tile('1', { weight: 1 }), tile('2', { weight: 2 })])] },
  ],
  stack: [
    { title: 'Stack', about: 'Children lie on top of each other. The last one is in front.', nodes: [box('stack', { height: 200, radius: 18, background: '$surface' }, [pic('monstera', { width: 'fill', height: 200 }, 'A monstera in a pink pot'), el('badge', { text: 'Sale', tone: 'danger' }, { position: 'topEnd', x: -12, y: 12 })])] },
    { title: 'Free position', about: 'Use position to pick a corner, then x and y to move from there.', nodes: [box('stack', { height: 140, radius: 14, background: '$surface' }, [el('badge', { text: 'topStart', tone: 'neutral' }, { position: 'topStart', x: 10, y: 10, background: '$background' }), el('badge', { text: 'center' }, { position: 'center' }), el('badge', { text: 'bottomEnd', tone: 'neutral' }, { position: 'bottomEnd', x: -10, y: -10, background: '$background' })])] },
  ],
  scroll: [
    { title: 'Sideways', about: 'A row that scrolls. Try dragging or scrolling it.', nodes: [box('scroll', { gap: 12 }, ['monstera', 'cactus', 'snake', 'coin'].map((p) => pic(p, { width: 130, height: 150, radius: 14, background: '$surface' }, 'A plant')), { props: { direction: 'horizontal' } })] },
    { title: 'Down, with a height', about: 'Whole screens already scroll. Use this only for a small area with its own height.', nodes: [box('scroll', { gap: 8, height: 150, padding: 12, radius: 14, borderColor: '$line' }, ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((d) => tile(d)))] },
  ],
  list: [
    { title: 'List', about: 'Draws its children once for every item in your data.', nodes: [box('list', { gap: 10 }, [box('row', { gap: 14, align: 'center', padding: 10, radius: 14, background: '$surface' }, [el('image', { src: '{{ item.photo }}', alt: '{{ item.name }}' }, { width: 56, height: 56, radius: 10 }), box('column', { weight: 1 }, [text('{{ item.name }}', 'title'), text('${{ item.price }}', 'caption', { color: '$quiet' })]), el('icon', { name: 'forward', size: 18 }, { color: '$quiet' })])], { repeat: { items: 'data.products', as: 'item', key: 'id' } })] },
    { title: 'Grid', about: 'Set columns to 2 or 3 to make a grid.', nodes: [box('list', { gap: 14 }, [el('image', { src: '{{ item.photo }}', alt: '{{ item.name }}' }, { height: 120, radius: 14, background: '$surface' }), text('{{ item.name }}', 'title', { paddingY: 6 })], { props: { columns: 2 }, repeat: { items: 'data.products', as: 'item', key: 'id' } })] },
  ],
  card: [
    { title: 'Card', about: 'A column with a background and rounded corners. The whole card can be tapped.', nodes: [box('card', { padding: 18, gap: 6, radius: 16, background: '$surface' }, [text('Free delivery', 'title'), text('On every order over $30.', 'body', { color: '$quiet' })], { on: say('You tapped the card') })] },
    { title: 'With a border and shadow', about: 'Styles change how much it stands out.', nodes: [box('row', { gap: 14 }, [box('card', { weight: 1, padding: 18, radius: 16, borderColor: '$line' }, [text('Border', 'title')]), box('card', { weight: 1, padding: 18, radius: 16, background: '$background', shadow: true }, [text('Shadow', 'title')])])] },
  ],
  spacer: [{ title: 'Spacer', about: 'Extra space in one place. For the same space everywhere, set a gap on the container.', nodes: [box('column', {}, [tile('Above'), el('spacer', { size: 40 }), tile('40 dp below')])] }],
  text: [
    { title: 'Styles', about: 'Five sizes cover most screens.', nodes: [box('column', { gap: 10 }, [text('Display', 'display'), text('Heading', 'heading'), text('Title', 'title'), text('Body text for reading', 'body'), text('Caption for small notes', 'caption', { color: '$quiet' })])] },
    { title: 'A value from data', about: 'Put a lookup between double braces. It is filled in on the phone.', nodes: [text('Hello {{ state.name }}, you have {{ state.points }} points.', 'title')], state: { name: 'Sara', points: 120 } },
    { title: 'Cut long text', about: 'maxLines ends longer text with an ellipsis.', nodes: [el('text', { text: 'This plant loves bright rooms, but keep it out of direct sunlight in the summer, and water it once a week from spring to autumn.', variant: 'body', maxLines: 2 })] },
  ],
  image: [
    { title: 'Cover', about: 'Fills its space and cuts off what does not fit.', nodes: [pic('cactus', { height: 200, radius: 18, background: '$surface' }, 'A cactus in a yellow pot')] },
    { title: 'Contain', about: 'Shows the whole picture.', nodes: [pic('snake', { height: 200, radius: 18, background: '$surface' }, 'A snake plant', 'contain')] },
    { title: 'Avatar', about: 'The same width and height, with a radius of half, makes a circle.', nodes: [box('row', { gap: 12, align: 'center' }, [pic('coin', { width: 56, height: 56, radius: 28, background: '$surface' }, 'Profile picture'), box('column', {}, [text('Sara Khan', 'title'), text('Joined in March', 'caption', { color: '$quiet' })])])] },
  ],
  icon: [
    { title: 'Icons', about: 'Line icons from the built-in set. They take any theme color.', nodes: [box('row', { gap: 20, align: 'center' }, [el('icon', { name: 'heart' }, { color: '$danger' }), el('icon', { name: 'star' }), el('icon', { name: 'cart' }), el('icon', { name: 'bell' }, { color: '$quiet' })])] },
    { title: 'Sizes', about: 'The size is in dp.', nodes: [box('row', { gap: 20, align: 'center' }, [16, 24, 32, 48].map((size) => el('icon', { name: 'home', size })))] },
  ],
  divider: [{ title: 'Divider', about: 'A thin line between parts.', nodes: [box('column', { gap: 14 }, [text('Delivery'), el('divider'), text('Payment'), el('divider'), text('Help')])] }],
  badge: [{ title: 'Tones', about: 'Four tones, taken from the theme.', nodes: [box('row', { gap: 10 }, [el('badge', { text: 'New', tone: 'primary' }), el('badge', { text: 'Draft', tone: 'neutral' }), el('badge', { text: 'Paid', tone: 'success' }), el('badge', { text: 'Late', tone: 'danger' })])] }],
  button: [
    { title: 'Styles', about: 'Filled for the main action, outlined or text for the rest.', nodes: [box('column', { gap: 10 }, [button('Order now', { variant: 'filled' }, { width: 'fill' }), button('Add to list', { variant: 'outlined' }, { width: 'fill' }), button('Not now', { variant: 'text' }, { width: 'fill' })])] },
    { title: 'With an icon', about: 'The icon sits before the text.', nodes: [box('row', { gap: 10 }, [button('Cart', { icon: 'cart' }), button('Share', { icon: 'share', variant: 'outlined' })])] },
    { title: 'Your own colors', about: 'Styles override the theme for one button.', nodes: [button('Delete account', {}, { width: 'fill', background: '$danger', color: '$background' })] },
  ],
  textField: [
    { title: 'Text field', about: 'Everything typed is saved to a state value. Type something.', nodes: [box('column', { gap: 12 }, [el('textField', { label: 'Your name', placeholder: 'Sara Khan', kind: 'text' }, undefined, { bind: 'name' }), text('Hello {{ state.name }}', 'title')])], state: { name: '' } },
    { title: 'Keyboards', about: 'kind chooses the keyboard, and hides passwords.', nodes: [box('column', { gap: 12 }, [el('textField', { label: 'Email', placeholder: 'you@example.com', kind: 'email' }, undefined, { bind: 'email' }), el('textField', { label: 'Password', kind: 'password' }, undefined, { bind: 'password' })])], state: { email: '', password: '' } },
    { title: 'Many lines', about: 'For notes and messages.', nodes: [el('textField', { label: 'Gift note', placeholder: 'Happy birthday!', kind: 'multiline' }, undefined, { bind: 'note' })], state: { note: '' } },
  ],
  switch: [{ title: 'Switch', about: 'Changes a state value to true or false at once.', nodes: [box('column', { gap: 6 }, [el('switch', { label: 'Order updates' }, undefined, { bind: 'updates' }), el('switch', { label: 'Offers' }, undefined, { bind: 'offers' })])], state: { updates: true, offers: false } },
    { title: 'Show more when it is on', about: 'Give another component a show-if test on the same value.', nodes: [box('column', { gap: 10 }, [el('switch', { label: 'This is a gift' }, undefined, { bind: 'gift' }), el('textField', { label: 'Gift note', placeholder: 'Happy birthday!', kind: 'text' }, undefined, { bind: 'note', showIf: { value: 'state.gift', equals: true } })])], state: { gift: false, note: '' } }],
  checkbox: [{ title: 'Checkbox', about: 'For agreeing to something, or picking several things.', nodes: [box('column', { gap: 2 }, [el('checkbox', { label: 'I agree to the terms' }, undefined, { bind: 'terms' }), el('checkbox', { label: 'Send me the newsletter' }, undefined, { bind: 'news' })])], state: { terms: true, news: false } }],
  select: [{ title: 'Select', about: 'People pick one option. The chosen text is saved.', nodes: [box('column', { gap: 14 }, [el('select', { label: 'Size', options: ['Small', 'Medium', 'Large'] }, undefined, { bind: 'size' }), text('You picked {{ state.size }}.', 'caption', { color: '$quiet' })])], state: { size: 'Medium' } }],
  topBar: [
    { title: 'Top bar', about: 'Stays at the top while the screen scrolls.', nodes: [el('topBar', { title: 'Plants', showBack: false })], pad: 0 },
    { title: 'With a back arrow', about: 'The arrow goes to the previous screen.', nodes: [el('topBar', { title: 'Desert cactus', showBack: true })], pad: 0 },
  ],
  bottomTabs: [{ title: 'Bottom tabs', about: 'Each tab opens a screen. The tab of the open screen is darker.', nodes: [el('bottomTabs', { items: [{ label: 'Home', icon: 'home', to: 'demo' }, { label: 'Search', icon: 'search', to: 'other' }, { label: 'You', icon: 'user', to: 'other2' }] })], pad: 0 }],
  sheet: [{ title: 'Bottom sheet', about: 'Hidden until an action opens it. Tap the button.', h: 330, nodes: (() => {
    const sheet = box('sheet', { padding: 20, gap: 12 }, [text('Delivery is free over $30.'), el('button', { text: 'Got it' }, { width: 'fill' }, { on: { tap: [{ do: 'closeSheet' }] } })], { props: { title: 'Delivery' } });
    return [el('button', { text: 'About delivery', variant: 'outlined' }, { width: 'fill' }, { on: { tap: [{ do: 'openSheet', sheet: sheet.id }] } }), sheet];
  })() }],
};

const field = (label: string, bind: string, kind = 'text', placeholder = '') => el('textField', { label, kind, placeholder }, undefined, { bind });
const linkRow = (icon: string, label: string) => box('row', { gap: 14, align: 'center', paddingY: 14 }, [el('icon', { name: icon, size: 22 }), text(label, 'body', { weight: 1 }), el('icon', { name: 'forward', size: 18 }, { color: '$quiet' })], { on: say(`Opens ${label}`) });

/** Whole parts of a screen, made from the 20 components. */
export const BLOCKS: Record<string, Example> = {
  'sign-in': { title: 'Sign in', about: 'Sends two fields to an endpoint of your app. Your app receives them and signs the person in, so passwords never reach Panelark.', state: { email: '', password: '' }, nodes: [box('column', { gap: 16, padding: 24, paddingY: 56 }, [text('Welcome back', 'display'), text('Sign in to see your orders.', 'body', { color: '$quiet' }), el('spacer', { size: 4 }), field('Email', 'email', 'email', 'you@example.com'), field('Password', 'password', 'password'), button('Sign in', {}, { width: 'fill' }), button('I forgot my password', { variant: 'text' }, { width: 'fill' })])] },
  onboarding: { title: 'Welcome page', about: 'The first screen people see.', nodes: [box('column', { gap: 0 }, [pic('monstera', { height: 330, background: '$surface' }, 'A monstera in a pink pot'), box('column', { padding: 24, gap: 12 }, [text('Bring green home', 'display'), text('Plants chosen for your rooms, delivered in two days.', 'body', { color: '$quiet' }), el('spacer', { size: 8 }), button('Get started', {}, { width: 'fill' }), button('I have an account', { variant: 'text' }, { width: 'fill' })])])] },
  'product-grid': { title: 'Product grid', about: 'A filter and a grid that comes from your data.', state: { filter: 'All' }, nodes: [box('column', { gap: 18, padding: 20 }, [text('Plants', 'heading'), el('select', { label: '', options: ['All', 'Easy', 'Big'] }, undefined, { bind: 'filter' }), box('list', { gap: 16 }, [box('card', { gap: 4 }, [el('image', { src: '{{ item.photo }}', alt: '{{ item.name }}' }, { height: 140, radius: 16, background: '$surface' }), text('{{ item.name }}', 'title'), text('${{ item.price }}', 'caption', { color: '$quiet' })], { on: say('Opens the plant') })], { props: { columns: 2 }, repeat: { items: 'data.products', as: 'item', key: 'id' } })])] },
  'product-page': { title: 'Product page', about: 'Picture, price and one clear button.', nodes: [box('column', {}, [box('stack', { height: 300, background: '$surface' }, [pic('cactus', { width: 'fill', height: 300 }, 'A cactus in a yellow pot'), el('badge', { text: 'Only 3 left', tone: 'danger' }, { position: 'topStart', x: 16, y: 16 })]), box('column', { padding: 20, gap: 12 }, [box('row', { justify: 'between', align: 'center' }, [text('Desert cactus', 'heading'), text('$14', 'heading')]), text('Needs almost nothing. Water it every three weeks and give it a sunny window.', 'body', { color: '$quiet' }), box('row', { gap: 10 }, [button('Save', { variant: 'outlined', icon: 'heart' }, { weight: 1 }), button('Buy', { icon: 'cart' }, { weight: 1 })])])])] },
  cart: { title: 'Order summary', about: 'Lines, a total and a way to pay.', nodes: [box('column', { padding: 20, gap: 16 }, [text('Your order', 'heading'), ...(([['monstera', 'Monstera', '$35'], ['coin', 'Coin plant', '$18']]).map(([p, name, price]) => box('row', { gap: 14, align: 'center' }, [pic(p, { width: 60, height: 60, radius: 12, background: '$surface' }, name), box('column', { weight: 1 }, [text(name, 'title'), text('1 item', 'caption', { color: '$quiet' })]), text(price, 'title')]))), el('divider'), box('row', { justify: 'between' }, [text('Delivery', 'body', { color: '$quiet' }), text('Free')]), box('row', { justify: 'between' }, [text('Total', 'title'), text('$53', 'title')]), button('Pay $53', {}, { width: 'fill' })])] },
  profile: { title: 'Profile', about: 'A picture, a name and links to other screens.', nodes: [box('column', { padding: 20, gap: 4 }, [box('column', { align: 'center', gap: 6, paddingY: 20 }, [pic('coin', { width: 92, height: 92, radius: 46, background: '$surface' }, 'Profile picture'), text('Sara Khan', 'heading'), text('sara@example.com', 'caption', { color: '$quiet' })]), linkRow('cart', 'Orders'), el('divider'), linkRow('heart', 'Saved plants'), el('divider'), linkRow('map', 'Addresses'), el('divider'), linkRow('settings', 'Settings')])] },
  settings: { title: 'Settings', about: 'Switches that save on the phone, grouped in cards.', state: { updates: true, offers: false, dark: false }, nodes: [box('column', { padding: 20, gap: 14 }, [text('Settings', 'heading'), text('Notifications', 'caption', { color: '$quiet' }), box('card', { paddingX: 16, paddingY: 6, radius: 16, background: '$surface' }, [el('switch', { label: 'Order updates' }, undefined, { bind: 'updates' }), el('divider'), el('switch', { label: 'Offers' }, undefined, { bind: 'offers' })]), text('Account', 'caption', { color: '$quiet' }), button('Sign out', { variant: 'outlined' }, { width: 'fill' })])] },
  'empty-state': { title: 'Empty state', about: 'Says what is missing and what to do next.', nodes: [box('column', { align: 'center', gap: 12, padding: 32, paddingY: 110 }, [el('icon', { name: 'heart', size: 44 }, { color: '$quiet' }), text('No saved plants yet', 'heading', { textAlign: 'center' }), text('Tap the heart on a plant to keep it here.', 'body', { color: '$quiet', textAlign: 'center' }), button('Look at plants')])] },
  feedback: { title: 'Feedback form', about: 'Asks for more only when it is needed.', state: { rating: '', note: '' }, nodes: [box('column', { padding: 20, gap: 18 }, [text('How was your order?', 'heading'), el('select', { label: '', options: ['Great', 'Fine', 'Not good'] }, undefined, { bind: 'rating' }), el('textField', { label: 'What went wrong?', placeholder: 'Tell us in your own words', kind: 'multiline' }, undefined, { bind: 'note', showIf: { value: 'state.rating', equals: 'Not good' } }), button('Send', {}, { width: 'fill' }, 'Thank you!')])] },
};

export const NOTES: Record<string, string[]> = {
  column: ['It stretches across its container. Set width to wrap to make it fit its content.'], row: ['Text in a row wraps inside the space it gets. Give it a weight of 1 so it does not push the others out.'], stack: ['Give a stack a height, or it is only as tall as its tallest child.', 'Free positions do not adapt to other screen sizes. Use a column or row for anything people read.'],
  scroll: ['Do not put a scroll that goes down inside a screen without giving it a height.'], list: ['A list placed directly in the screen draws only the rows people can see, so long lists stay fast. Inside another container every row is drawn at once.', 'Set the key to a value that is different for every item, such as an id.'],
  card: ['A tappable card is read by screen readers as one button.'], spacer: ['In a row it adds width, in a column height.'], text: ['Display and heading text is announced as a heading by screen readers.', 'Sizes follow the text size people choose on their phone.'],
  image: ['Always write a description. Leave it empty only when the picture adds nothing.', 'Uploads can be up to 5 MB. Use WebP or JPEG at about twice the size it is shown.'], icon: ['Icons are not read aloud. Put text next to an icon that means something.'], divider: ['It is one dp high and uses the line color.'], badge: ['Do not rely on the color alone. The word has to say it too.'],
  button: ['Buttons are at least 48 dp high, so they are easy to tap.', 'While a button sends to an endpoint it cannot be tapped again.'], textField: ['A field without a state value loses what people type. The editor warns you.', 'The label is read aloud, so do not leave it out and use only a placeholder.'], switch: ['Use a switch for something that changes at once, and a checkbox inside a form.'], checkbox: ['The whole line can be tapped, not only the box.'],
  select: ['Best for up to about six short options.'], topBar: ['Place it directly in the screen. It stays in place and keeps clear of the status bar.'], bottomTabs: ['Use three to five tabs, and put the same tabs on each main screen.'], sheet: ['Place it directly in the screen, then use the Open sheet action with its id.', 'Tapping outside it, or going back, closes it.'],
};
