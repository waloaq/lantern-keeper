// The Lantern Keeper — mouse input: map window pixels to the 1280x720 playfield,
// track the hovered hotspot for its label and glow, and hand clicks to the world.

import { FIELD } from './config.js';
import { clickAt, hoverAt, hotspotAt } from './world.js';

/** Attach mouse input to `canvas` for `world`. Returns a detach function. */
export function attachInput(canvas, world) {
  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const offsetX = (rect.width - FIELD.width * scale) / 2;
    const offsetY = (rect.height - FIELD.height * scale) / 2;
    return {
      x: (event.clientX - rect.left - offsetX) / scale,
      y: (event.clientY - rect.top - offsetY) / scale,
    };
  }

  function onMove(event) {
    const p = toLogical(event);
    world.hoverX = p.x;
    world.hoverY = p.y;
    const label = hoverAt(world, p.x, p.y);
    world.hover = label;
    const hot = world.screen === 'play' && !world.dialogue ? hotspotAt(world, p.x, p.y) : null;
    canvas.style.cursor = hot || label ? 'pointer' : 'default';
  }

  function onClick(event) {
    const p = toLogical(event);
    if (p.x < 0 || p.x > FIELD.width || p.y < 0 || p.y > FIELD.height) return;
    clickAt(world, p.x, p.y);
  }

  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('click', onClick);
  return () => {
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('click', onClick);
  };
}
