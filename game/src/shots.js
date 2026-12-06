// The screenshot scenes behind ?shot=title|dock|lamp|win. Each one stages a real
// game state directly — the same state a player reaches by playing — and freezes the
// ambient clock, so the frame is what the game really looks like and the same seed
// always gives the same frame.

import { GROUND, LINES } from './config.js';
import { resetWorld } from './world.js';

/** A fixed ambient time for every shot, so rain, stars and beams never move. */
const SHOT_T = 2.0;

/**
 * Set `world` to the named scene and return nothing. Unknown names stage the title.
 * The keeper, the inventory, the dialogue and the puzzle flags are set exactly as a
 * player would have them at that moment of the game.
 */
export function stageShot(name, world) {
  resetWorld(world);
  world.t = SHOT_T;
  if (name === 'dock') {
    world.screen = 'play';
    world.scene = 'dock';
    world.timePlayed = 96;
    world.clicks = 14;
    world.inventory = ['key', 'matches'];
    world.flags.hasKey = true;
    world.flags.hasMatches = true;
    world.flags.talkedBram = true;
    world.keeper = { x: 700, y: GROUND.dock, walking: false, facing: 1, bob: 0 };
    world.dialogue = { lines: LINES.bramFirst.slice(0, 3), index: 2, onComplete: null };
    return;
  }
  if (name === 'lamp') {
    world.screen = 'play';
    world.scene = 'lamp';
    world.timePlayed = 187;
    world.clicks = 29;
    world.inventory = ['key', 'matches', 'note', 'page'];
    world.flags.hasKey = true;
    world.flags.hasMatches = true;
    world.flags.hasNote = true;
    world.flags.talkedBram = true;
    world.flags.doorUnlocked = true;
    world.flags.hasPage = true;
    world.flags.oilPoured = true;
    world.flags.dialsPressed = [1];
    world.flags.dialStates = [false, true, false];
    world.keeper = { x: 600, y: GROUND.lamp, walking: false, facing: 1, bob: 0 };
    world.dialogue = { lines: LINES.dialRight, index: 0, onComplete: null };
    return;
  }
  if (name === 'win') {
    world.screen = 'win';
    world.scene = 'lamp';
    world.timePlayed = 214;
    world.clicks = 38;
    world.winAt = 214;
    world.inventory = ['key', 'matches', 'note', 'page'];
    world.flags.hasKey = true;
    world.flags.hasMatches = true;
    world.flags.hasNote = true;
    world.flags.talkedBram = true;
    world.flags.doorUnlocked = true;
    world.flags.hasPage = true;
    world.flags.oilPoured = true;
    world.flags.dialsPressed = [1, 0, 2];
    world.flags.dialStates = [true, true, true];
    world.flags.dialsDone = true;
    world.flags.lampLit = true;
    world.keeper = { x: 640, y: GROUND.lamp, walking: false, facing: 1, bob: 0 };
    return;
  }
  // title (and anything else): the opening screen.
  world.screen = 'title';
}
