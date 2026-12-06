// The Lantern Keeper — the loop: a fixed 1/60 s step whatever the display's rate,
// the canvas scaled to the window, and the screenshot scenes behind ?shot=.

import { FIELD, STEP } from './config.js';
import { createWorld, stepWorld } from './world.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '1');

const world = createWorld();
attachInput(canvas, world);
// A handle for playtesting and debugging (read-only from the console).
window.__keeperWorld = world;

/** Fit the 1280x720 canvas into the window, letterboxed. */
function resize() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

if (shot) {
  // A screenshot scene: stage the world, draw one frame, and stop. The frame is
  // deterministic: the staged state and a fixed ambient time decide it entirely.
  stageShot(shot, world, seed);
  render(ctx, world);
  document.title = `The Lantern Keeper — ${shot}`;
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    acc += Math.min(0.25, (now - last) / 1000);
    last = now;
    while (acc >= STEP) {
      stepWorld(world);
      acc -= STEP;
    }
    render(ctx, world);
    const line = world.dialogue
      ? `${world.dialogue.lines[world.dialogue.index].who}: ${world.dialogue.lines[world.dialogue.index].text}`
      : world.screen === 'title'
        ? 'The Lantern Keeper. Click to begin.'
        : world.screen === 'win'
          ? 'The light is lit. The fishing boat is safe.'
          : `Scene: ${world.scene}. Inventory: ${world.inventory.join(', ') || 'empty'}.`;
    if (status.textContent !== line) status.textContent = line;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
