// The Lantern Keeper — everything the player sees, painted on one canvas.
// The playfield is a fixed 1280x720; render scales it to the window. Ambient motion
// (rain, stars, the beam) reads world.t, which the screenshot scenes fix, so a staged
// frame is the same frame every time.

import { FIELD, PALETTE, FONT, UI_FONT, DIAL_LABELS, ITEMS } from './config.js';
import { createRandom } from './random.js';
import { INVENTORY, DIALOGUE_BAR, hotspotAt } from './world.js';

const STARS = (() => {
  const rng = createRandom(20261207);
  const stars = [];
  for (let i = 0; i < 70; i += 1) stars.push({ x: rng() * 1280, y: rng() * 300, r: 0.6 + rng() * 1.4, p: rng() * 6.28 });
  return stars;
})();

const RAIN = (() => {
  const rng = createRandom(77);
  const drops = [];
  for (let i = 0; i < 90; i += 1) drops.push({ x: rng() * 1280, y: rng() * 720, l: 10 + rng() * 14, s: 420 + rng() * 220 });
  return drops;
})();

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function drawSky(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, 470);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, 470);
  for (const s of STARS) {
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(world.t * 0.7 + s.p));
    ctx.globalAlpha = tw * 0.9;
    ctx.fillStyle = '#e8e4d2';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, 6.283);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // The moon, low over the sea.
  ctx.fillStyle = '#efe6c8';
  ctx.beginPath();
  ctx.arc(240, 120, 34, 0, 6.283);
  ctx.fill();
  ctx.fillStyle = PALETTE.skyTop;
  ctx.beginPath();
  ctx.arc(228, 112, 30, 0, 6.283);
  ctx.fill();
}

function drawSea(ctx, world, top) {
  const g = ctx.createLinearGradient(0, top, 0, FIELD.height);
  g.addColorStop(0, '#1d3a52');
  g.addColorStop(1, PALETTE.sea);
  ctx.fillStyle = g;
  ctx.fillRect(0, top, FIELD.width, FIELD.height - top);
  ctx.strokeStyle = PALETTE.seaLine;
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i += 1) {
    const y = top + 24 + i * 26;
    ctx.beginPath();
    for (let x = 0; x <= FIELD.width; x += 32) {
      const yy = y + Math.sin(x / 90 + world.t * 1.3 + i * 1.7) * 4;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

function drawRain(ctx, world) {
  ctx.strokeStyle = 'rgba(200, 215, 235, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const d of RAIN) {
    const y = (d.y + world.t * d.s) % 720;
    ctx.moveTo(d.x, y);
    ctx.lineTo(d.x - 4, y + d.l);
  }
  ctx.stroke();
}

function drawLighthouseTower(ctx, x, baseY, h, lit) {
  const wTop = 64;
  const wBot = 110;
  // Tapered tower with red bands.
  ctx.fillStyle = PALETTE.tower;
  ctx.beginPath();
  ctx.moveTo(x - wBot / 2, baseY);
  ctx.lineTo(x - wTop / 2, baseY - h);
  ctx.lineTo(x + wTop / 2, baseY - h);
  ctx.lineTo(x + wBot / 2, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.towerStripe;
  for (const band of [0.25, 0.55]) {
    const y = baseY - h * band;
    const w = wBot + (wTop - wBot) * band;
    ctx.fillRect(x - w / 2, y - 16, w, 32);
  }
  // Gallery and lamp room.
  ctx.fillStyle = '#20242e';
  ctx.fillRect(x - 52, baseY - h - 26, 104, 26);
  ctx.fillStyle = lit ? '#ffe9a8' : PALETTE.lampGlass;
  ctx.fillRect(x - 34, baseY - h - 62, 68, 36);
  ctx.strokeStyle = '#20242e';
  ctx.lineWidth = 4;
  ctx.strokeRect(x - 34, baseY - h - 62, 68, 36);
  ctx.beginPath();
  ctx.moveTo(x - 44, baseY - h - 62);
  ctx.lineTo(x, baseY - h - 84);
  ctx.lineTo(x + 44, baseY - h - 62);
  ctx.closePath();
  ctx.fillStyle = '#20242e';
  ctx.fill();
  if (lit) {
    const g = ctx.createRadialGradient(x, baseY - h - 44, 8, x, baseY - h - 44, 120);
    g.addColorStop(0, 'rgba(255, 220, 130, 0.85)');
    g.addColorStop(1, 'rgba(255, 220, 130, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, baseY - h - 44, 120, 0, 6.283);
    ctx.fill();
  }
}

function drawBeam(ctx, x, y, angle, length) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const g = ctx.createLinearGradient(0, 0, length, 0);
  g.addColorStop(0, 'rgba(255, 222, 140, 0.75)');
  g.addColorStop(1, 'rgba(255, 222, 140, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(length, -70);
  ctx.lineTo(length, 70);
  ctx.lineTo(0, 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawKeeper(ctx, world) {
  const k = world.keeper;
  const bob = k.walking ? Math.abs(Math.sin(k.bob)) * 3 : 0;
  const x = k.x;
  const y = k.y - bob;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k.facing, 1);
  // Cloak.
  ctx.fillStyle = PALETTE.keeperCloak;
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(-11, -52);
  ctx.lineTo(11, -52);
  ctx.lineTo(16, 0);
  ctx.closePath();
  ctx.fill();
  // Legs.
  ctx.fillStyle = '#1d2f42';
  const legSwing = k.walking ? Math.sin(k.bob) * 6 : 0;
  ctx.fillRect(-10 + legSwing, -8, 7, 8);
  ctx.fillRect(3 - legSwing, -8, 7, 8);
  // Head and hat.
  ctx.fillStyle = PALETTE.keeperSkin;
  ctx.beginPath();
  ctx.arc(0, -62, 11, 0, 6.283);
  ctx.fill();
  ctx.fillStyle = '#26303c';
  ctx.beginPath();
  ctx.ellipse(0, -70, 20, 5, 0, 0, 6.283);
  ctx.fill();
  ctx.fillRect(-9, -84, 18, 15);
  // Scarf.
  ctx.fillStyle = PALETTE.towerStripe;
  ctx.fillRect(-11, -52, 22, 6);
  ctx.restore();
}

function drawBram(ctx) {
  const x = 840;
  const y = 600;
  // Crate.
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(x - 42, y - 52, 84, 52);
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.lineWidth = 3;
  ctx.strokeRect(x - 42, y - 52, 84, 52);
  ctx.beginPath();
  ctx.moveTo(x - 42, y - 52);
  ctx.lineTo(x + 42, y);
  ctx.moveTo(x + 42, y - 52);
  ctx.lineTo(x - 42, y);
  ctx.stroke();
  // Coat, seated.
  ctx.fillStyle = PALETTE.bramCoat;
  ctx.beginPath();
  ctx.moveTo(x - 30, y - 52);
  ctx.lineTo(x - 22, -120 + y - 52 + 52);
  ctx.lineTo(x + 26, y - 52);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.bramCoat;
  ctx.beginPath();
  ctx.arc(x - 2, y - 108, 20, 0, 6.283);
  ctx.fill();
  // Head, beard, cap.
  ctx.fillStyle = PALETTE.keeperSkin;
  ctx.beginPath();
  ctx.arc(x - 2, y - 138, 13, 0, 6.283);
  ctx.fill();
  ctx.fillStyle = '#e8e4d8';
  ctx.beginPath();
  ctx.moveTo(x - 14, y - 132);
  ctx.lineTo(x - 2, y - 108);
  ctx.lineTo(x + 10, y - 132);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a3f4a';
  ctx.beginPath();
  ctx.ellipse(x - 2, y - 148, 16, 5, 0, 0, 6.283);
  ctx.fill();
  // Pipe.
  ctx.strokeStyle = '#2a2018';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 8, y - 130);
  ctx.lineTo(x + 22, y - 122);
  ctx.stroke();
}

function drawBoat(ctx, world) {
  const x = 190;
  const y = 470 + Math.sin(world.t * 0.9) * 4;
  ctx.fillStyle = '#3a2c22';
  ctx.beginPath();
  ctx.moveTo(x - 110, y);
  ctx.lineTo(x + 110, y);
  ctx.lineTo(x + 80, y + 34);
  ctx.lineTo(x - 80, y + 34);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#241a12';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 120);
  ctx.stroke();
  ctx.fillStyle = '#d8cbb0';
  ctx.beginPath();
  ctx.moveTo(x + 4, y - 116);
  ctx.lineTo(x + 4, y - 30);
  ctx.lineTo(x + 64, y - 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.beam;
  ctx.beginPath();
  ctx.arc(x - 40, y - 12, 5, 0, 6.283);
  ctx.fill();
}

function sparkle(ctx, x, y, t) {
  const s = 6 + Math.sin(t * 3) * 2;
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - s, y);
  ctx.lineTo(x + s, y);
  ctx.moveTo(x, y - s);
  ctx.lineTo(x, y + s);
  ctx.stroke();
}

function drawItemIcon(ctx, item, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 48, s / 48);
  if (item === 'key') {
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-8, -8, 8, 0, 6.283);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.lineTo(14, 12);
    ctx.moveTo(8, 6);
    ctx.lineTo(12, 2);
    ctx.moveTo(12, 10);
    ctx.lineTo(16, 6);
    ctx.stroke();
  } else if (item === 'matches') {
    ctx.fillStyle = '#7a2f26';
    ctx.fillRect(-16, -12, 32, 24);
    ctx.fillStyle = '#e8ddc9';
    ctx.fillRect(-16, -12, 32, 6);
    ctx.strokeStyle = '#e8ddc9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, 12);
    ctx.lineTo(-10, 18);
    ctx.moveTo(0, 12);
    ctx.lineTo(0, 18);
    ctx.moveTo(10, 12);
    ctx.lineTo(10, 18);
    ctx.stroke();
    ctx.fillStyle = '#e5534b';
    ctx.beginPath();
    ctx.arc(-10, 10, 2.5, 0, 6.283);
    ctx.arc(0, 10, 2.5, 0, 6.283);
    ctx.arc(10, 10, 2.5, 0, 6.283);
    ctx.fill();
  } else if (item === 'note' || item === 'page') {
    ctx.fillStyle = '#efe6c8';
    ctx.beginPath();
    ctx.moveTo(-14, -16);
    ctx.lineTo(14, -16);
    ctx.lineTo(14, 16);
    ctx.lineTo(-14, 16);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5a5142';
    ctx.lineWidth = 2;
    for (let i = -8; i <= 8; i += 8) {
      ctx.beginPath();
      ctx.moveTo(-9, i);
      ctx.lineTo(9, i);
      ctx.stroke();
    }
    if (item === 'page') {
      ctx.fillStyle = '#5a5142';
      ctx.font = 'bold 11px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('II I III', 0, 2);
    }
  } else if (item === 'oil') {
    ctx.fillStyle = '#8a6a2f';
    ctx.fillRect(-14, -8, 28, 26);
    ctx.fillRect(-14, -16, 14, 8);
    ctx.strokeStyle = '#8a6a2f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(14, -4);
    ctx.lineTo(24, -14);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-2, -14, 8, 3.14, 0);
    ctx.stroke();
  }
  ctx.restore();
}

function drawInventory(ctx, world) {
  ctx.fillStyle = 'rgba(16, 20, 30, 0.92)';
  ctx.fillRect(0, 644, FIELD.width, 76);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, 644, FIELD.width, 2);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('INVENTORY', 40, 676);
  ctx.fillText('click an item to use it', 40, 696);
  for (let i = 0; i < INVENTORY.count; i += 1) {
    const x = INVENTORY.x + i * INVENTORY.slot;
    const y = INVENTORY.y;
    const item = world.inventory[i];
    ctx.fillStyle = world.selected === item ? '#3a4a68' : PALETTE.panel;
    rr(ctx, x, y, INVENTORY.size, INVENTORY.size, 8);
    ctx.fill();
    ctx.strokeStyle = world.selected === item ? PALETTE.beam : PALETTE.panelEdge;
    ctx.lineWidth = world.selected === item ? 3 : 1.5;
    rr(ctx, x, y, INVENTORY.size, INVENTORY.size, 8);
    ctx.stroke();
    if (item) drawItemIcon(ctx, item, x + INVENTORY.size / 2, y + INVENTORY.size / 2, 44);
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'right';
  const minutes = Math.floor(world.timePlayed / 60);
  const seconds = Math.floor(world.timePlayed % 60);
  ctx.fillText(`time ${minutes}:${String(seconds).padStart(2, '0')}   ·   clicks ${world.clicks}`, 1240, 676);
  ctx.fillText(world.scene === 'dock' ? 'The Dock' : world.scene === 'stair' ? 'The Stair' : 'The Lamp Room', 1240, 696);
}

function drawDialogue(ctx, world) {
  const d = world.dialogue;
  if (!d) return;
  const line = d.lines[d.index];
  const bar = DIALOGUE_BAR;
  ctx.fillStyle = 'rgba(24, 30, 46, 0.96)';
  rr(ctx, bar.x, bar.y, bar.width, bar.height, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  rr(ctx, bar.x, bar.y, bar.width, bar.height, 10);
  ctx.stroke();
  ctx.fillStyle = PALETTE.beam;
  ctx.font = `bold 15px ${UI_FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(line.who, bar.x + 22, bar.y + 28);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `17px ${FONT}`;
  const lines = wrapText(ctx, line.text, bar.width - 44);
  lines.forEach((ln, i) => ctx.fillText(ln, bar.x + 22, bar.y + 54 + i * 22));
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${UI_FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(d.index + 1 < d.lines.length ? 'click to continue ▸' : 'click to close ▸', bar.x + bar.width - 18, bar.y + bar.height - 12);
}

function drawHoverLabel(ctx, world) {
  if (!world.hover || world.screen !== 'play') return;
  const hot = hotspotAt(world, world.hoverX || 0, world.hoverY || 0);
  const label = hot ? hot.label : world.hover;
  if (!label) return;
  ctx.font = `bold 14px ${UI_FONT}`;
  const w = ctx.measureText(label).width + 20;
  const x = Math.max(8, Math.min(FIELD.width - w - 8, (world.hoverX || 0) + 14));
  const y = Math.max(8, (world.hoverY || 0) - 34);
  ctx.fillStyle = 'rgba(16, 20, 30, 0.9)';
  rr(ctx, x, y, w, 26, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 10, y + 18);
}

function drawHotspotGlow(ctx, world) {
  if (!world.hover || world.screen !== 'play' || world.dialogue) return;
  const hot = hotspotAt(world, world.hoverX || 0, world.hoverY || 0);
  if (!hot) return;
  const pulse = 0.5 + 0.5 * Math.sin(world.t * 4);
  ctx.strokeStyle = `rgba(255, 222, 140, ${0.35 + pulse * 0.45})`;
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  rr(ctx, hot.r.x - 6, hot.r.y - 6, hot.r.w + 12, hot.r.h + 12, 10);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawDock(ctx, world) {
  drawSky(ctx, world);
  drawSea(ctx, world, 430);
  // Distant rocks.
  ctx.fillStyle = '#1c2733';
  ctx.beginPath();
  ctx.moveTo(60, 430);
  ctx.lineTo(140, 380);
  ctx.lineTo(220, 430);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(700, 430);
  ctx.lineTo(760, 398);
  ctx.lineTo(820, 430);
  ctx.closePath();
  ctx.fill();
  drawBoat(ctx, world);
  // The lighthouse behind the pier.
  drawLighthouseTower(ctx, 1150, 600, 330, world.flags.lampLit);
  // The pier.
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(0, 600, FIELD.width, 44);
  ctx.fillStyle = PALETTE.wood;
  for (let x = 0; x < FIELD.width; x += 64) ctx.fillRect(x + 2, 600, 60, 44);
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.lineWidth = 2;
  for (let x = 0; x < FIELD.width; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 600);
    ctx.lineTo(x, 644);
    ctx.stroke();
  }
  // Posts and rope.
  ctx.fillStyle = PALETTE.woodDark;
  for (const x of [120, 560, 1000]) ctx.fillRect(x - 6, 540, 12, 104);
  ctx.strokeStyle = '#c9b18a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(120, 548);
  ctx.quadraticCurveTo(340, 580, 560, 548);
  ctx.quadraticCurveTo(780, 580, 1000, 548);
  ctx.stroke();
  drawBram(ctx);
  // The brass key, glinting on the pier.
  if (!world.flags.hasKey) {
    drawItemIcon(ctx, 'key', 320, 576, 40);
    sparkle(ctx, 320, 576, world.t);
  }
  // The bottle.
  if (!world.flags.hasNote) {
    ctx.fillStyle = '#7fae8a';
    rr(ctx, 1028, 580, 28, 34, 6);
    ctx.fill();
    ctx.fillStyle = '#efe6c8';
    ctx.fillRect(1036, 590, 12, 14);
    sparkle(ctx, 1042, 596, world.t + 2);
  }
  drawRain(ctx, world);
}

function drawStair(ctx, world) {
  // Stone interior.
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, '#3a3630');
  g.addColorStop(1, '#241f1c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, 644);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 644; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD.width, y);
    ctx.stroke();
  }
  for (let y = 0; y < 644; y += 64) {
    const off = (y / 64) % 2 === 0 ? 0 : 80;
    for (let x = off; x < FIELD.width; x += 160) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 64);
      ctx.stroke();
    }
  }
  // Arched window with rain.
  ctx.fillStyle = '#1b2340';
  ctx.beginPath();
  ctx.moveTo(980, 340);
  ctx.lineTo(980, 160);
  ctx.arc(1060, 160, 80, 3.14159, 0);
  ctx.lineTo(1140, 340);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.stone;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(200, 215, 235, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(1060, 90);
  ctx.lineTo(1060, 340);
  ctx.moveTo(980, 240);
  ctx.lineTo(1140, 240);
  ctx.stroke();
  // Spiral stair, down to the dock.
  ctx.fillStyle = PALETTE.stoneDark;
  for (let i = 0; i < 6; i += 1) {
    const y = 420 + i * 36;
    ctx.fillRect(56, y, 200 - i * 18, 30);
  }
  ctx.fillStyle = PALETTE.stone;
  ctx.fillRect(56, 396, 24, 220);
  // Shelf with the oil can.
  ctx.fillStyle = PALETTE.wood;
  ctx.fillRect(200, 468, 140, 12);
  if (!world.flags.hasOil) drawItemIcon(ctx, 'oil', 260, 440, 52);
  // The lamp-room door, arched, brass keyhole.
  ctx.fillStyle = '#4a3220';
  ctx.beginPath();
  ctx.moveTo(556, 560);
  ctx.lineTo(556, 300);
  ctx.arc(640, 300, 84, 3.14159, 0);
  ctx.lineTo(724, 560);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = '#33241a';
  for (let i = 0; i < 4; i += 1) ctx.fillRect(580, 330 + i * 56, 120, 10);
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(640, 460, 9, 0, 6.283);
  ctx.fill();
  ctx.fillRect(637, 460, 6, 18);
  if (world.flags.doorUnlocked) {
    ctx.fillStyle = 'rgba(255, 220, 130, 0.25)';
    ctx.beginPath();
    ctx.moveTo(556, 560);
    ctx.lineTo(556, 300);
    ctx.arc(640, 300, 84, 3.14159, 0);
    ctx.lineTo(724, 560);
    ctx.closePath();
    ctx.fill();
  }
  // The torn page on a step.
  if (!world.flags.hasPage) {
    drawItemIcon(ctx, 'page', 900, 592, 40);
    sparkle(ctx, 900, 592, world.t + 1);
  }
  // The cat, curled on the stair.
  ctx.fillStyle = '#2e2a26';
  ctx.beginPath();
  ctx.ellipse(510, 592, 46, 16, 0, 0, 6.283);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(552, 580, 12, 0, 6.283);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(544, 570);
  ctx.lineTo(548, 556);
  ctx.lineTo(554, 570);
  ctx.closePath();
  ctx.fill();
  // Candle sconces.
  for (const x of [380, 900]) {
    const flick = 0.7 + 0.3 * Math.sin(world.t * 6 + x);
    const cg = ctx.createRadialGradient(x, 200, 4, x, 200, 60);
    cg.addColorStop(0, `rgba(255, 200, 110, ${0.5 * flick})`);
    cg.addColorStop(1, 'rgba(255, 200, 110, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(x, 200, 60, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = '#efe6c8';
    ctx.fillRect(x - 3, 188, 6, 18);
    ctx.fillStyle = PALETTE.brassDark;
    ctx.fillRect(x - 10, 206, 20, 6);
  }
}

function drawLamp(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, '#2c3242');
  g.addColorStop(1, '#191d28');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, 644);
  // Round windows on the storm sea.
  for (const x of [220, 1060]) {
    ctx.fillStyle = '#1b2340';
    ctx.beginPath();
    ctx.arc(x, 220, 110, 0, 6.283);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(x, 220, 110, 0, 6.283);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(200, 215, 235, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 110);
    ctx.lineTo(x, 330);
    ctx.moveTo(x - 110, 220);
    ctx.lineTo(x + 110, 220);
    ctx.stroke();
    ctx.fillStyle = PALETTE.seaLine;
    ctx.beginPath();
    ctx.moveTo(x - 90, 280);
    ctx.quadraticCurveTo(x, 260, x + 90, 280);
    ctx.stroke();
  }
  // The great lamp.
  const lit = world.flags.lampLit;
  const cx = 640;
  ctx.fillStyle = PALETTE.brassDark;
  ctx.fillRect(cx - 110, 500, 220, 24);
  ctx.fillStyle = '#6b5a34';
  ctx.fillRect(cx - 70, 440, 140, 60);
  // Glass panels.
  ctx.fillStyle = lit ? '#ffe9a8' : '#39404e';
  ctx.beginPath();
  ctx.moveTo(cx - 90, 440);
  ctx.lineTo(cx - 64, 240);
  ctx.lineTo(cx + 64, 240);
  ctx.lineTo(cx + 90, 440);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx - 90, 440);
  ctx.lineTo(cx - 64, 240);
  ctx.lineTo(cx + 64, 240);
  ctx.lineTo(cx + 90, 440);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 90, 440);
  ctx.lineTo(cx + 90, 440);
  ctx.moveTo(cx, 240);
  ctx.lineTo(cx, 440);
  ctx.stroke();
  // The lens above the lamp.
  ctx.strokeStyle = lit ? '#ffe9a8' : '#8a94a6';
  ctx.lineWidth = 3;
  for (const r of [26, 40, 54]) {
    ctx.beginPath();
    ctx.arc(cx, 176, r, 0, 6.283);
    ctx.stroke();
  }
  ctx.fillStyle = lit ? '#fff3c4' : '#c8ccd6';
  ctx.beginPath();
  ctx.arc(cx, 176, 14, 0, 6.283);
  ctx.fill();
  if (lit) {
    const cg = ctx.createRadialGradient(cx, 340, 20, cx, 340, 260);
    cg.addColorStop(0, 'rgba(255, 220, 130, 0.5)');
    cg.addColorStop(1, 'rgba(255, 220, 130, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(cx, 340, 260, 0, 6.283);
    ctx.fill();
    const angle = -0.5 + 0.5 * Math.sin(world.t * 0.5);
    drawBeam(ctx, cx, 340, angle, 900);
  }
  // Oil level in the reservoir.
  if (world.flags.oilPoured) {
    ctx.fillStyle = '#d9a441';
    ctx.fillRect(cx - 60, 478, 120, 10);
  }
  // The three dials.
  for (let i = 0; i < 3; i += 1) {
    const x = 478 + i * 160;
    const y = 528;
    ctx.fillStyle = '#20242e';
    ctx.beginPath();
    ctx.arc(x, y, 34, 0, 6.283);
    ctx.fill();
    ctx.strokeStyle = world.flags.dialStates[i] ? PALETTE.beam : PALETTE.brass;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, 34, 0, 6.283);
    ctx.stroke();
    ctx.strokeStyle = world.flags.dialStates[i] ? PALETTE.beam : '#c8ccd6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const a = world.flags.dialStates[i] ? -1.2 : 0.8;
    ctx.lineTo(x + Math.cos(a) * 24, y + Math.sin(a) * 24);
    ctx.stroke();
    ctx.fillStyle = '#e8e4d2';
    ctx.font = `bold 15px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(DIAL_LABELS[i], x, y + 52);
  }
  // Stair down, left.
  ctx.fillStyle = PALETTE.stoneDark;
  for (let i = 0; i < 4; i += 1) ctx.fillRect(56, 460 + i * 36, 160 - i * 16, 30);
}

function drawTitle(ctx, world) {
  drawSky(ctx, world);
  drawSea(ctx, world, 470);
  drawLighthouseTower(ctx, 1020, 640, 380, false);
  const angle = -0.9 + 0.55 * Math.sin(world.t * 0.4);
  drawBeam(ctx, 1020, 640 - 380 - 44, angle, 1000);
  drawRain(ctx, world);
  ctx.fillStyle = 'rgba(16, 20, 30, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.beam;
  ctx.font = `bold 20px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('A POINT-AND-CLICK ADVENTURE', FIELD.width / 2, 190);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 84px ${FONT}`;
  ctx.fillText('The Lantern Keeper', FIELD.width / 2, 290);
  ctx.font = `italic 24px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('The lamp is dark. The boat is coming home. Light the way.', FIELD.width / 2, 340);
  const pulse = 0.6 + 0.4 * Math.sin(world.t * 2.4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 22px ${UI_FONT}`;
  ctx.fillText('— Click to begin —', FIELD.width / 2, 460);
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `15px ${UI_FONT}`;
  ctx.fillText('Mouse only: click a person or an object to walk to it · click an inventory item, then a hotspot, to use it', FIELD.width / 2, 520);
}

function drawWin(ctx, world) {
  drawSky(ctx, world);
  drawSea(ctx, world, 430);
  drawLighthouseTower(ctx, 1020, 600, 330, true);
  const angle = -0.45 + 0.4 * Math.sin(world.t * 0.5);
  drawBeam(ctx, 1020, 600 - 330 - 44, angle, 1100);
  // The boat, safe in the beam.
  ctx.fillStyle = '#3a2c22';
  ctx.beginPath();
  ctx.moveTo(300, 500);
  ctx.lineTo(520, 500);
  ctx.lineTo(490, 534);
  ctx.lineTo(330, 534);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.beam;
  ctx.beginPath();
  ctx.arc(360, 488, 6, 0, 6.283);
  ctx.fill();
  drawRain(ctx, world);
  ctx.fillStyle = 'rgba(16, 20, 30, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.beam;
  ctx.font = `bold 72px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('The Light Is Lit', FIELD.width / 2, 250);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `italic 24px ${FONT}`;
  ctx.fillText('The beam sweeps out over the black water — and the fishing boat turns for home.', FIELD.width / 2, 310);
  const minutes = Math.floor((world.winAt || 0) / 60);
  const seconds = Math.floor((world.winAt || 0) % 60);
  ctx.font = `20px ${UI_FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`lit in ${minutes}:${String(seconds).padStart(2, '0')}  ·  ${world.clicks} clicks  ·  3 puzzles solved`, FIELD.width / 2, 370);
  const pulse = 0.6 + 0.4 * Math.sin(world.t * 2.4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 20px ${UI_FONT}`;
  ctx.fillText('— Click to play again —', FIELD.width / 2, 470);
  ctx.globalAlpha = 1;
}

/** Draw one frame of the game. */
export function render(ctx, world) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  ctx.textBaseline = 'alphabetic';
  if (world.screen === 'title') {
    drawTitle(ctx, world);
    return;
  }
  if (world.screen === 'win') {
    drawWin(ctx, world);
    return;
  }
  if (world.scene === 'dock') drawDock(ctx, world);
  else if (world.scene === 'stair') drawStair(ctx, world);
  else drawLamp(ctx, world);
  drawKeeper(ctx, world);
  drawHotspotGlow(ctx, world);
  drawDialogue(ctx, world);
  drawInventory(ctx, world);
  drawHoverLabel(ctx, world);
}
