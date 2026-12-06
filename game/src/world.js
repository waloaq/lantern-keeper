// The Lantern Keeper — the world: scenes, hotspots, inventory, dialogue and puzzles.
// A click walks the keeper to a hotspot and only then runs its action, so every shot and
// every playthrough follows the same rules. Nothing here uses Math.random: the game is
// deterministic, and the screenshot scenes stage this state directly.

import { FIELD, GROUND, WALK_SPEED, STEP, DIAL_ORDER, LINES, ITEMS } from './config.js';

/** Inventory slots, left to right, in logical coordinates. */
export const INVENTORY = { x: 450, y: 652, slot: 76, size: 68, count: 5 };

/** The dialogue bar, drawn at the top so it never hides the scene, the keeper or the dials. */
export const DIALOGUE_BAR = { x: 40, y: 16, width: 1200, height: 96 };

function rect(x, y, w, h) {
  return { x, y, w, h };
}

function inside(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/**
 * Every hotspot of every scene: where it is, what it is called, where the keeper stands
 * to use it, and what happens when the keeper arrives. `when` hides a hotspot once its
 * item is taken. `use` names the inventory item that changes what the hotspot does.
 */
const SCENES = {
  dock: {
    ground: GROUND.dock,
    enter: { x: 620, y: GROUND.dock },
    hotspots: [
      { id: 'tower', label: 'Lighthouse', r: rect(1052, 60, 200, 500), stand: { x: 1010, y: GROUND.dock }, act: 'tower' },
      { id: 'boat', label: 'Fishing boat', r: rect(56, 420, 280, 180), stand: { x: 330, y: GROUND.dock }, act: 'boat' },
      { id: 'key', label: 'Brass key', r: rect(272, 552, 96, 60), stand: { x: 320, y: GROUND.dock }, act: 'takeKey', when: (f) => !f.hasKey },
      { id: 'bram', label: 'Old Bram', r: rect(772, 424, 140, 176), stand: { x: 740, y: GROUND.dock }, act: 'bram' },
      { id: 'bottle', label: 'Bottle', r: rect(1004, 566, 76, 50), stand: { x: 1042, y: GROUND.dock }, act: 'takeBottle', when: (f) => !f.hasNote },
      { id: 'door', label: 'Lighthouse door', r: rect(1128, 380, 84, 220), stand: { x: 1100, y: GROUND.dock }, act: 'enterTower' },
    ],
  },
  stair: {
    ground: GROUND.stair,
    enter: { x: 220, y: GROUND.stair },
    hotspots: [
      { id: 'lampDoor', label: 'Lamp-room door', r: rect(556, 216, 168, 344), stand: { x: 640, y: GROUND.stair }, act: 'lampDoor' },
      { id: 'oil', label: 'Oil can', r: rect(216, 396, 88, 76), stand: { x: 260, y: GROUND.stair }, act: 'takeOil', when: (f) => !f.hasOil },
      { id: 'page', label: 'Torn page', r: rect(856, 576, 88, 40), stand: { x: 900, y: GROUND.stair }, act: 'takePage', when: (f) => !f.hasPage },
      { id: 'cat', label: 'Lighthouse cat', r: rect(452, 536, 116, 72), stand: { x: 510, y: GROUND.stair }, act: 'cat' },
      { id: 'down', label: 'Down to the dock', r: rect(56, 396, 148, 212), stand: { x: 130, y: GROUND.stair }, act: 'toDock' },
    ],
  },
  lamp: {
    ground: GROUND.lamp,
    enter: { x: 640, y: GROUND.lamp },
    hotspots: [
      { id: 'lens', label: 'Lens', r: rect(576, 116, 128, 92), stand: { x: 640, y: GROUND.lamp }, act: 'lens' },
      { id: 'lamp', label: 'The great lamp', r: rect(536, 208, 208, 312), stand: { x: 640, y: GROUND.lamp }, act: 'lamp' },
      { id: 'dial0', label: 'Dial I', r: rect(436, 496, 84, 64), stand: { x: 478, y: GROUND.lamp }, act: 'dial0' },
      { id: 'dial1', label: 'Dial II', r: rect(596, 496, 84, 64), stand: { x: 638, y: GROUND.lamp }, act: 'dial1' },
      { id: 'dial2', label: 'Dial III', r: rect(756, 496, 84, 64), stand: { x: 798, y: GROUND.lamp }, act: 'dial2' },
      { id: 'down', label: 'Down the stair', r: rect(56, 416, 148, 196), stand: { x: 130, y: GROUND.lamp }, act: 'toStair' },
    ],
  },
};

export function createWorld() {
  const world = {
    screen: 'title',
    scene: 'dock',
    t: 0,
    timePlayed: 0,
    clicks: 0,
    keeper: { x: 620, y: GROUND.dock, walking: false, facing: 1, bob: 0 },
    target: null,
    pending: null,
    inventory: [],
    selected: null,
    dialogue: null,
    hover: null,
    flags: {},
    winAt: null,
  };
  resetWorld(world);
  return world;
}

/** A fresh game: title screen, empty pockets, the lamp dark. */
export function resetWorld(world) {
  world.screen = 'title';
  world.scene = 'dock';
  world.t = 0;
  world.timePlayed = 0;
  world.clicks = 0;
  world.keeper = { x: 620, y: GROUND.dock, walking: false, facing: 1, bob: 0 };
  world.target = null;
  world.pending = null;
  world.inventory = [];
  world.selected = null;
  world.dialogue = null;
  world.hover = null;
  world.winAt = null;
  world.flags = {
    hasKey: false,
    hasMatches: false,
    hasNote: false,
    talkedBram: false,
    doorUnlocked: false,
    hasOil: false,
    hasPage: false,
    oilPoured: false,
    dialsPressed: [],
    dialStates: [false, false, false],
    dialsDone: false,
    lampLit: false,
  };
}

export function sceneOf(world) {
  return SCENES[world.scene];
}

export function hotspotsOf(world) {
  return sceneOf(world).hotspots.filter((h) => !h.when || h.when(world.flags));
}

export function hotspotAt(world, x, y) {
  const list = hotspotsOf(world);
  for (let i = list.length - 1; i >= 0; i -= 1) {
    if (inside(list[i].r, x, y)) return list[i];
  }
  return null;
}

export function inventorySlotAt(x, y) {
  if (y < INVENTORY.y || y > INVENTORY.y + INVENTORY.size) return -1;
  const i = Math.floor((x - INVENTORY.x) / INVENTORY.slot);
  return i >= 0 && i < INVENTORY.count ? i : -1;
}

function say(world, lines, onComplete) {
  world.dialogue = { lines, index: 0, onComplete: onComplete || null };
}

export function advanceDialogue(world) {
  const d = world.dialogue;
  if (!d) return false;
  d.index += 1;
  if (d.index >= d.lines.length) {
    world.dialogue = null;
    if (d.onComplete) d.onComplete();
  }
  return true;
}

function take(world, item) {
  if (!world.inventory.includes(item)) world.inventory.push(item);
  world.flags[`has${item[0].toUpperCase()}${item.slice(1)}`] = true;
}

function useUp(world, item) {
  world.inventory = world.inventory.filter((i) => i !== item);
  if (world.selected === item) world.selected = null;
}

/** Change scene, putting the keeper at the scene's entrance. */
function goTo(world, scene) {
  world.scene = scene;
  const enter = SCENES[scene].enter;
  world.keeper.x = enter.x;
  world.keeper.y = enter.y;
  world.keeper.walking = false;
  world.target = null;
  world.pending = null;
  world.selected = null;
  world.hover = null;
}

/** The action a hotspot runs once the keeper has walked to it. */
function runAction(world, act) {
  const f = world.flags;
  switch (act) {
    case 'tower': say(world, LINES.tower); break;
    case 'boat': say(world, LINES.boat); break;
    case 'takeKey':
      take(world, 'key');
      say(world, LINES.keyTake);
      break;
    case 'bram':
      if (!f.talkedBram) {
        say(world, LINES.bramFirst, () => {
          take(world, 'matches');
          f.talkedBram = true;
        });
      } else say(world, LINES.bramAgain);
      break;
    case 'takeBottle':
      take(world, 'note');
      say(world, LINES.noteTake);
      break;
    case 'enterTower': goTo(world, 'stair'); break;
    case 'lampDoor':
      if (f.doorUnlocked) { goTo(world, 'lamp'); break; }
      if (world.selected === 'key') {
        f.doorUnlocked = true;
        say(world, LINES.doorUnlocked, () => goTo(world, 'lamp'));
      } else if (f.hasKey) say(world, LINES.doorLocked);
      else say(world, LINES.needKey);
      break;
    case 'takeOil':
      take(world, 'oil');
      say(world, LINES.oilTake);
      break;
    case 'takePage':
      take(world, 'page');
      say(world, LINES.pageTake);
      break;
    case 'cat': say(world, LINES.cat); break;
    case 'toDock': goTo(world, 'dock'); break;
    case 'toStair': goTo(world, 'stair'); break;
    case 'lens': say(world, LINES.lens); break;
    case 'lamp': {
      if (world.selected === 'oil' && !f.oilPoured) {
        f.oilPoured = true;
        useUp(world, 'oil');
        say(world, LINES.lampOiled);
      } else if (world.selected === 'matches') {
        if (!f.oilPoured) say(world, LINES.lampNoOil);
        else if (!f.dialsDone) say(world, LINES.needDials);
        else {
          f.lampLit = true;
          say(world, LINES.win, () => {
            world.screen = 'win';
            world.winAt = world.timePlayed;
          });
        }
      } else if (!f.oilPoured) say(world, LINES.lampDark);
      else if (!f.dialsDone) say(world, LINES.lampOiled);
      else say(world, LINES.dialsDone);
      break;
    }
    case 'dial0':
    case 'dial1':
    case 'dial2': {
      const dial = Number(act.slice(4));
      if (f.dialsDone) { say(world, LINES.dialsDone); break; }
      const next = DIAL_ORDER[f.dialsPressed.length];
      if (dial === next) {
        f.dialsPressed.push(dial);
        f.dialStates[dial] = true;
        if (f.dialsPressed.length === DIAL_ORDER.length) {
          f.dialsDone = true;
          say(world, LINES.dialsDone);
        } else say(world, LINES.dialRight);
      } else {
        f.dialsPressed = [];
        f.dialStates = [false, false, false];
        say(world, LINES.dialWrong);
      }
      break;
    }
    default: break;
  }
}

/** Walk to a point, then run an action on arrival. */
function walkTo(world, x, y, action) {
  const k = world.keeper;
  world.target = { x, y };
  world.pending = action || null;
  k.walking = true;
  k.facing = x >= k.x ? 1 : -1;
}

/** Clicking an inventory item selects it; clicking it again reads or uses it on itself. */
function clickInventory(world, slot) {
  const item = world.inventory[slot];
  if (!item) return;
  if (world.selected === item) {
    world.selected = null;
    if (item === 'note') say(world, LINES.noteRead);
    else if (item === 'page') say(world, LINES.pageRead);
    else if (item === 'matches') say(world, [{ who: 'Mara', text: 'Dry matches, and a lamp waiting for fire. The lamp drinks first, though.' }]);
    else if (item === 'key') say(world, [{ who: 'Mara', text: 'The brass key to the lamp-room door.' }]);
    else if (item === 'oil') say(world, [{ who: 'Mara', text: 'Lamp oil. The lamp drinks before it wakes.' }]);
  } else {
    world.selected = item;
  }
}

/**
 * The one click entry point: title and win screens, the dialogue bar, the inventory
 * strip, then hotspots, then bare ground (walk there). Returns nothing.
 */
export function clickAt(world, x, y) {
  world.clicks += 1;
  if (world.screen === 'title') {
    world.screen = 'play';
    say(world, LINES.intro);
    return;
  }
  if (world.screen === 'win') {
    resetWorld(world);
    return;
  }
  // While a conversation runs, any click advances it: the bar sits at the top of
  // the screen and never blocks the scene, so there is no dead click zone.
  if (world.dialogue) {
    advanceDialogue(world);
    return;
  }
  const slot = inventorySlotAt(x, y);
  if (slot >= 0) {
    clickInventory(world, slot);
    return;
  }
  const hot = hotspotAt(world, x, y);
  if (hot) {
    walkTo(world, hot.stand.x, hot.stand.y, () => runAction(world, hot.act));
    return;
  }
  walkTo(world, Math.max(40, Math.min(FIELD.width - 40, x)), sceneOf(world).ground, null);
}

/** Hover: the label of the hotspot under the pointer, or the inventory item's name. */
export function hoverAt(world, x, y) {
  if (world.screen !== 'play' || world.dialogue) return null;
  const slot = inventorySlotAt(x, y);
  if (slot >= 0 && world.inventory[slot]) return ITEMS[world.inventory[slot]].name;
  const hot = hotspotAt(world, x, y);
  return hot ? hot.label : null;
}

/** Advance the world by `dt` seconds: walk the keeper, tick the ambient clock. */
export function update(world, dt) {
  world.t += dt;
  if (world.screen === 'play') world.timePlayed += dt;
  const k = world.keeper;
  if (!world.target) return;
  const dx = world.target.x - k.x;
  const dy = world.target.y - k.y;
  const dist = Math.hypot(dx, dy);
  const stepLen = WALK_SPEED * dt;
  if (dist <= stepLen) {
    k.x = world.target.x;
    k.y = world.target.y;
    k.walking = false;
    k.bob = 0;
    world.target = null;
    const action = world.pending;
    world.pending = null;
    if (action) action();
  } else {
    k.x += (dx / dist) * stepLen;
    k.y += (dy / dist) * stepLen;
    k.bob += dt * 10;
  }
}

/** Fixed-step update, so the loop and the screenshot staging share one rule. */
export function stepWorld(world) {
  update(world, STEP);
}
