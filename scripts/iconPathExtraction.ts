export const TWEMOJI_PRIMARY_MAPPING: Record<string, string> = {
  admin_panel_settings: '1f6e1',
  arrow_forward: '27a1',
  arrow_upward: '2b06',
  auto_awesome: '1f31f',
  bar_chart: '1f4ca',
  biotech: '1f9ec',
  bolt: '26a1',
  calendar_today: '1f4c5',
  clear_all: '1f9f9',
  close: '274c',
  clover: '2618',
  content_cut: '2702',
  crisis_alert: '1f6a8',
  dangerous: '2620',
  dark_mode: '1f319',
  delete: '1f5d1',
  description: '1f4c4',
  eco: '1f33f',
  edit_note: '1f4dd',
  explore: '1f9ed',
  extension: '1f9e9',
  fallen_leaf: '1f342',
  grain: '1f33e',
  hourglass_top: '23f3',
  knot: '1faa2',
  label: '1f3f7',
  layers: '1fab4',
  link: '1f517',
  local_florist: '1f33c',
  lock: '1f510',
  login: '1f511',
  mail: '2709',
  menu_book: '1f4da',
  microscope: '1f52c',
  movie: '1f3ac',
  person: '1f464',
  person_add: '1f195',
  pickaxe: '26cf',
  pinching_hand: '1f90f',
  potted_plant: '1f331',
  psychiatry: '1fad8',
  public: '1f30d',
  push_pin: '1f4cc',
  recycling: '267b',
  repeat: '1f502',
  restaurant: '1f37d',
  save: '1f4be',
  schedule: '23f0',
  science: '1f9ea',
  search: '1f50d',
  settings: '2699',
  spa: '1f33f',
  spoon: '1f944',
  straighten: '1f4cf',
  sunny: '2600',
  sync_alt: '2194',
  thermostat: '1f321',
  warning: '26a0',
  water_drop: '1f4a7',
  yard: '1f3e1'
};

export const TWEMOJI_ALIASES: Record<string, string> = {
  dna: 'biotech',
  skull: 'dangerous',
  dining: 'restaurant',
  tag: 'label',
  cross_mark: 'close',
  droplet: 'water_drop',
  sun: 'sunny',
  memo: 'edit_note',
  herb: 'eco',
  seedling: 'potted_plant',
  sheaf_of_rice: 'grain',
  books: 'menu_book',
  letter: 'mail',
  envelope: 'mail',
  shield: 'admin_panel_settings',
  pending_actions: 'hourglass_top',
  cancel: 'close',
  restart_alt: 'repeat'
};

export const CUSTOM_GLYPHS: Record<string, string> = {
  add: '<path fill="currentColor" d="M31 15H21V5a3 3 0 1 0-6 0v10H5a3 3 0 1 0 0 6h10v10a3 3 0 1 0 6 0V21h10a3 3 0 1 0 0-6z"/>',
  plant_relations:
    '<path fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" d="M18 6.5v11.5M18 18l-10.5 8M18 18l10.5 8M7.5 26h21"/><circle cx="18" cy="6.5" r="4" fill="currentColor"/><circle cx="18" cy="18" r="4.5" fill="currentColor"/><circle cx="7.5" cy="26" r="4" fill="currentColor"/><circle cx="28.5" cy="26" r="4" fill="currentColor"/>',
  chevron_left:
    '<path fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" d="m22 10-8 8 8 8"/>',
  chevron_right:
    '<path fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" d="m14 10 8 8-8 8"/>',
  chevron_up:
    '<path fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" d="m10 22 8-8 8 8"/>',
  chevron_down:
    '<path fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" d="m10 14 8 8 8-8"/>',
  favorite:
    '<path fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" d="M18 32.03l-2.18-1.98C8.1 23.04 3 18.42 3 12.75 3 8.13 6.63 4.5 11.25 4.5c2.61 0 5.12 1.22 6.75 3.14C19.64 5.72 22.14 4.5 24.75 4.5 29.37 4.5 33 8.13 33 12.75c0 5.67-5.1 10.29-12.83 17.31L18 32.03z"/>',
  favorite_filled:
    '<path fill="currentColor" d="M18 32.03l-2.18-1.98C8.1 23.04 3 18.42 3 12.75 3 8.13 6.63 4.5 11.25 4.5c2.61 0 5.12 1.22 6.75 3.14C19.64 5.72 22.14 4.5 24.75 4.5 29.37 4.5 33 8.13 33 12.75c0 5.67-5.1 10.29-12.83 17.31L18 32.03z"/>',
  check:
    '<path fill="currentColor" d="M31.25 7.42a2.5 2.5 0 0 0-3.53 0L13.88 21.25l-5.6-5.6a2.5 2.5 0 1 0-3.54 3.53l7.37 7.37a2.5 2.5 0 0 0 3.54 0l15.6-15.6a2.5 2.5 0 0 0 0-3.53z"/>',
  check_circle:
    '<path fill="currentColor" d="M18 2a16 16 0 1 0 16 16A16 16 0 0 0 18 2zm8.75 11.75-10.5 10.5a1.5 1.5 0 0 1-2.12 0l-4.5-4.5a1.5 1.5 0 1 1 2.12-2.12l3.44 3.44 9.44-9.44a1.5 1.5 0 0 1 2.12 2.12z"/>',
  error:
    '<path fill="currentColor" d="M18 2a16 16 0 1 0 16 16A16 16 0 0 0 18 2zm0 24a2 2 0 1 1 2-2 2 2 0 0 1-2 2zm1.5-8h-3V8h3z"/>',
  info: '<path fill="currentColor" d="M18 2a16 16 0 1 0 16 16A16 16 0 0 0 18 2zm0 11a2 2 0 1 1 2-2 2 2 0 0 1-2 2zm1.5 14h-3v-11h3z"/>',
  local_pharmacy:
    '<path fill="#77B255" d="M14 5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v9h9a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-9v9a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-9H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h9V5z"/>',
  content_copy:
    '<rect x="12" y="12" width="18" height="18" rx="2" fill="none" stroke="currentColor" strokeWidth="2.5"/><path d="M6 24V8a2 2 0 0 1 2-2h16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>',
  share:
    '<path fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" d="M26 8 10 18l16 10"/><circle cx="26" cy="8" r="4.5" fill="currentColor"/><circle cx="10" cy="18" r="4.5" fill="currentColor"/><circle cx="26" cy="28" r="4.5" fill="currentColor"/>',
  thumb_up:
    '<path fill="currentColor" d="M 1.5 31.5h 6V 13.5H 1.5v 18zm 33 -16.5c 0 -1.65 -1.35 -3 -3 -3h -9.465l 1.425 -6.855 0.045 -0.48c 0 -0.615 -0.255 -1.185 -0.66 -1.59L 21.255 1.5 11.385 11.385C 10.83 11.925 10.5 12.675 10.5 13.5v 15c 0 1.65 1.35 3 3 3h 13.5c 1.245 0 2.31 -0.75 2.76 -1.83l 4.53 -10.575c 0.135 -0.345 0.21 -0.705 0.21 -1.095v -3zM 31.5 18l -4.5 10.5H 13.5V 13.5l 6.51 -6.51L 18 15h 13.5v 3z"/>',
  thumb_up_filled:
    '<path fill="currentColor" d="M 1.5 31.5h 6V 13.5H 1.5v 18zm 33 -16.5c 0 -1.65 -1.35 -3 -3 -3h -9.465l 1.425 -6.855 0.045 -0.48c 0 -0.615 -0.255 -1.185 -0.66 -1.59L 21.255 1.5 11.385 11.385C 10.83 11.925 10.5 12.675 10.5 13.5v 15c 0 1.65 1.35 3 3 3h 13.5c 1.245 0 2.31 -0.75 2.76 -1.83l 4.53 -10.575c 0.135 -0.345 0.21 -0.705 0.21 -1.095v -3z"/>',
  visibility:
    '<path fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" d="M4 18C7.5 11 12.5 8 18 8s10.5 3 14 10c-3.5 7-8.5 10-14 10S7.5 25 4 18Z"/><circle cx="18" cy="18" r="4.5" fill="none" stroke="currentColor" strokeWidth="2.5"/>',
  visibility_off:
    '<path fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" d="M4 18C7.5 11 12.5 8 18 8s10.5 3 14 10c-3.5 7-8.5 10-14 10S7.5 25 4 18Z"/><circle cx="18" cy="18" r="4.5" fill="none" stroke="currentColor" strokeWidth="2.5"/><path fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" d="m6 6 24 24"/>',
  more_vert:
    '<circle cx="18" cy="8" r="3" fill="currentColor"/><circle cx="18" cy="18" r="3" fill="currentColor"/><circle cx="18" cy="28" r="3" fill="currentColor"/>',
  image:
    '<rect x="4" y="6" width="28" height="24" rx="3" fill="none" stroke="currentColor" strokeWidth="2.5"/><circle cx="12" cy="14" r="2.5" fill="currentColor"/><path fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" d="m6 26 8-8 6 6 5-5 5 5"/>'
};

export const SHELL_ICONS: readonly string[] = [
  'admin_panel_settings',
  'biotech',
  'check_circle',
  'chevron_left',
  'chevron_right',
  'close',
  'crisis_alert',
  'dark_mode',
  'eco',
  'error',
  'grain',
  'info',
  'local_pharmacy',
  'login',
  'menu_book',
  'person_add',
  'plant_relations',
  'settings',
  'sunny',
  'warning',
  'yard'
];

export const TWEMOJI_MAPPING: Record<string, string> = {
  ...TWEMOJI_PRIMARY_MAPPING,
  ...Object.fromEntries(
    Object.entries(TWEMOJI_ALIASES).map(([alias, target]) => [
      alias,
      TWEMOJI_PRIMARY_MAPPING[target]
    ])
  )
};

export function extractSvgInner(svgContent: string): string {
  const match = /<svg[^>]*>([\s\S]*?)<\/svg>/i.exec(svgContent);
  if (!match?.[1]) {
    throw new Error('No SVG inner markup found');
  }
  return match[1].trim();
}

export function hasMultipleRootElements(xml: string): boolean {
  const trimmed = xml.trim();
  let depth = 0;
  let rootCount = 0;
  const tagRegex = /<\/?[a-zA-Z0-9_-][^>]*>/g;
  let match: RegExpExecArray | null;

  while ((match = tagRegex.exec(trimmed)) !== null) {
    const isSelfClosing = match[0].endsWith('/>');
    const isClosing = match[0].startsWith('</');

    if (depth === 0) {
      rootCount++;
      if (rootCount > 1) {
        return true;
      }
    }

    if (isClosing) {
      depth--;
    } else if (!isSelfClosing) {
      depth++;
    }
  }

  return false;
}

export function formatGlyphDeclaration(name: string, inner: string): string {
  if (hasMultipleRootElements(inner)) {
    return `const ${name}Glyph = (\n  <>\n    ${inner}\n  </>\n);`;
  }
  return `const ${name}Glyph = (\n  ${inner}\n);`;
}

const JSX_ATTRIBUTES: Record<string, string> = {
  strokeWidth: 'stroke-width',
  strokeLinecap: 'stroke-linecap',
  strokeLinejoin: 'stroke-linejoin'
};

export function formatSpriteSymbol(name: string, inner: string): string {
  const markup = Object.entries(JSX_ATTRIBUTES).reduce(
    (result, [jsxName, svgName]) =>
      result.replaceAll(`${jsxName}=`, `${svgName}=`),
    inner
  );
  return `<g id="${name}">${markup}</g>`;
}
