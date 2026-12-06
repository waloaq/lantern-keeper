// The Lantern Keeper — tuning, palette, scenes, dialogue and item text in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** Fixed simulation step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The keeper's walk speed across a scene, in logical pixels per second. */
export const WALK_SPEED = 300;

/** Ground line each scene's characters stand on. */
export const GROUND = { dock: 600, stair: 608, lamp: 612 };

export const PALETTE = {
  skyTop: '#1b2340',
  skyMid: '#4a3560',
  skyLow: '#c96f3f',
  sea: '#16283e',
  seaLine: '#2c4a66',
  wood: '#6b4a2f',
  woodDark: '#4a3220',
  woodLight: '#8a6242',
  stone: '#7a7468',
  stoneDark: '#57524a',
  tower: '#e8ddc9',
  towerStripe: '#a03d2d',
  lampGlass: '#2a2f3a',
  beam: '#ffd97a',
  brass: '#d9a441',
  brassDark: '#9c7429',
  keeperCloak: '#2e4d6b',
  keeperSkin: '#e8b98a',
  bramCoat: '#5d4a68',
  text: '#f2ead8',
  muted: '#b9ac93',
  panel: '#1e2433',
  panelEdge: '#4a5468',
  dialogue: '#232a3a',
  danger: '#e5534b',
  ok: '#7fc97f',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const UI_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** The lamp-room dials must be turned in this order: middle, left, right. */
export const DIAL_ORDER = [1, 0, 2];
export const DIAL_LABELS = ['I', 'II', 'III'];

/** Items the keeper can carry, in the order their slots are drawn. */
export const ITEMS = {
  key: { name: 'Brass key', blurb: 'Warm from the lamp-room lock.' },
  matches: { name: 'Matches', blurb: 'Dry, somehow, in all this rain.' },
  note: { name: 'Bottle note', blurb: '"The lamp drinks before it wakes."' },
  oil: { name: 'Oil can', blurb: 'Heavy. Lamp oil, by the smell.' },
  page: { name: 'Torn page', blurb: 'A keeper\'s hand: II – I – III.' },
};

/** Every line of dialogue and examine text, by speaker. */
export const LINES = {
  intro: [
    { who: 'Mara', text: 'The lamp is dark, the sea is up, and the fishing boat is coming home through the rocks.' },
    { who: 'Mara', text: 'Light the lamp before she reaches the point. That is the whole of the job.' },
  ],
  bramFirst: [
    { who: 'Bram', text: 'Evening, keeper. Lamp\'s out, then? The boat\'s already past the outer buoy.' },
    { who: 'Mara', text: 'I know. The lamp-room door is locked and my key is somewhere on this pier.' },
    { who: 'Bram', text: 'Take my matches, then. A lamp needs fire as much as oil — and mind the dials upstairs.' },
    { who: 'Mara', text: 'The dials? Bram, what dials?' },
    { who: 'Bram', text: 'You\'ll see. The old keeper left a page about them somewhere on the stair.' },
  ],
  bramAgain: [
    { who: 'Bram', text: 'Key, oil, dials, fire. In that order, mostly. The boat won\'t wait for the order, though.' },
  ],
  keyTake: [
    { who: 'Mara', text: 'There it is — the brass key, warm from the lamp-room lock. The lamp-room door will open now.' },
  ],
  noteTake: [
    { who: 'Mara', text: 'A note in a bottle: "The lamp drinks before it wakes." Oil first, then fire.' },
  ],
  noteRead: [
    { who: 'Mara', text: '"The lamp drinks before it wakes." Oil into the lamp first — then the dials, then the flame.' },
  ],
  boat: [
    { who: 'Mara', text: 'The fishing boat bobs in the swell, her own lamp dark. She is counting on mine.' },
  ],
  tower: [
    { who: 'Mara', text: 'My lighthouse. Forty years of storms and it still stands — it only needs its light back.' },
  ],
  doorLocked: [
    { who: 'Mara', text: 'Locked. The keyhole is brass, shaped like a teardrop. My key should fit — if I had it.' },
  ],
  doorUnlocked: [
    { who: 'Mara', text: 'The key turns. Up the last flight — the lamp room, the dials, and then the light.' },
  ],
  oilTake: [
    { who: 'Mara', text: 'An oil can on the shelf, still heavy. The lamp drinks before it wakes.' },
  ],
  pageTake: [
    { who: 'Mara', text: 'A torn page from the old keeper\'s log. His hand is shaky but sure: II – I – III.' },
  ],
  pageRead: [
    { who: 'Mara', text: 'II – I – III. Middle dial, then left, then right. That is the order the lamp wakes in.' },
  ],
  cat: [
    { who: 'Mara', text: 'The lighthouse cat purrs. It has never once helped with the lamp.' },
  ],
  lampDark: [
    { who: 'Mara', text: 'The great lamp, cold and dark. It needs oil first — then the dials — then fire.' },
  ],
  lampOiled: [
    { who: 'Mara', text: 'The reservoir gurgles full. Now the dials: II – I – III.' },
  ],
  lampNoOil: [
    { who: 'Mara', text: 'No oil in the lamp yet. Lighting it dry would only smoke — the lamp drinks first.' },
  ],
  dialRight: [
    { who: 'Mara', text: 'The dial clicks home. One more, in the right order.' },
  ],
  dialWrong: [
    { who: 'Mara', text: 'A dull clunk — wrong order. The dials reset. II – I – III, the page said.' },
  ],
  dialsDone: [
    { who: 'Mara', text: 'All three dials hum in tune. The lamp is ready — it only wants the flame now.' },
  ],
  lens: [
    { who: 'Mara', text: 'The lens is clean, at least. The old keeper polished it every morning, rain or shine.' },
  ],
  win: [
    { who: 'Mara', text: 'The beam sweeps out over the black water — and there she is, the fishing boat, turning for home.' },
  ],
  needKey: [
    { who: 'Mara', text: 'Locked fast. I need the brass key — it must be somewhere on the dock.' },
  ],
  needOil: [
    { who: 'Mara', text: 'The lamp is dry. There is an oil can somewhere on the stair.' },
  ],
  needDials: [
    { who: 'Mara', text: 'The dials are still asleep. The torn page on the stair knows their order.' },
  ],
  needMatches: [
    { who: 'Mara', text: 'No fire to light it with. Bram on the dock carries matches.' },
  ],
};
