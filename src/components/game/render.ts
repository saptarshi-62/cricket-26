import { FIELD, type CricketGame, type Quality } from "@/lib/cricket/game";

export interface View {
  SX: number;
  SY: number;
  cx: number;
  cy: number;
  /** camera focus in world metres */
  camX: number;
  camZ: number;
  /** screen position of the centre of the playing ellipse */
  fcx: number;
  fcy: number;
}

interface CamState {
  x: number;
  z: number;
  span: number;
  init: boolean;
}

const camState: CamState = { x: 0, z: FIELD.centerZ, span: 0, init: false };

export function resetCamera() {
  camState.init = false;
}

/** horizontal span of the visible world, in metres */
function baseSpan(w: number, h: number) {
  const portrait = w / h < 0.92;
  return portrait ? 32 : 64;
}

/**
 * Camera follows the ball: it starts framed on the pitch (big, readable
 * players) and pulls back / pans as the ball travels into the deep.
 */
export function makeView(w: number, h: number, game?: CricketGame): View {
  const span0 = baseSpan(w, h);

  let focusX = 0;
  let focusZ = FIELD.centerZ;
  let span = span0;

  const b = game?.ball;
  if (b && b.visible) {
    const dx = b.x - 0;
    const dz = b.z - FIELD.centerZ;
    const dist = Math.hypot(dx, dz);
    if (dist > 11) {
      const k = Math.min((dist - 11) / 26, 0.8);
      focusX = dx * k;
      focusZ = FIELD.centerZ + dz * k;
      span = Math.min(span0 + (dist - 11) * 1.35, 165);
    }
  }

  if (!camState.init) {
    camState.x = focusX;
    camState.z = focusZ;
    camState.span = span;
    camState.init = true;
  } else {
    const e = 0.12;
    camState.x += (focusX - camState.x) * e;
    camState.z += (focusZ - camState.z) * e;
    camState.span += (span - camState.span) * e;
  }

  const SX = w / camState.span;
  // vertical squash is derived from the viewport so the far boundary sits a
  // fixed distance below the top of the frame, leaving room for the stands;
  // it then scales with the zoom so the ground shrinks as the camera pulls out
  const squash = h * 0.54 / FIELD.radius / (w / span0);
  const SY = SX * squash;
  const cx = w / 2;
  const cy = h * 0.66;
  const camX = camState.x;
  const camZ = camState.z;
  return {
    SX,
    SY,
    cx,
    cy,
    camX,
    camZ,
    fcx: cx - camX * SX,
    fcy: cy + (FIELD.centerZ - camZ) * SY,
  };
}

export const px = (v: View, x: number) => v.cx + (x - v.camX) * v.SX;
export const py = (v: View, z: number) => v.cy - (z - v.camZ) * v.SY;
export const depth = (z: number) => 1 / (1 + (z - FIELD.centerZ) * 0.007);
export const figureHeight = (v: View) =>
  Math.max(24, Math.min(v.SX * 1.8 * 1.9, 96));

export interface FigureOpts {
  shirt: string;
  shirtDark: string;
  trousers: string;
  skin: string;
  helmet?: string;
  cap?: string;
  pose?: "stand" | "run" | "bat" | "bowl" | "keep" | "dive" | "umpire" | "celebrate";
  phase?: number;
  armAngle?: number;
  crouch?: number;
  bat?: boolean;
  gloves?: boolean;
  pads?: boolean;
  hasBall?: boolean;
  swing?: number;
  face?: "front" | "back";
}

function limb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number,
  color: string,
  width: number,
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.stroke();
}

export function drawFigure(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  h: number,
  o: FigureOpts,
) {
  const pose = o.pose ?? "stand";
  const ph = o.phase ?? 0;
  const crouch = o.crouch ?? 0;
  const hipY = groundY - h * (0.46 - crouch * 0.1);
  const shoulderY = groundY - h * (0.78 - crouch * 0.14);
  const headY = groundY - h * (0.9 - crouch * 0.16);
  const bodyW = h * 0.2;
  const legW = h * 0.085;
  const armW = h * 0.07;

  let legSwing = 0;
  let armSwing = 0;
  if (pose === "run") {
    legSwing = Math.sin(ph * 9) * h * 0.24;
    armSwing = Math.sin(ph * 9 + Math.PI) * h * 0.2;
  } else if (pose === "celebrate") {
    armSwing = Math.sin(ph * 8) * h * 0.18;
    legSwing = 0;
  }

  ctx.save();

  // shadow
  if (o.shirt) {
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = "#0b2a12";
    ctx.beginPath();
    ctx.ellipse(x + h * 0.06, groundY + h * 0.02, h * 0.2, h * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // legs
  const isDive = pose === "dive";
  const diveD = Math.max(0, Math.min(o.armAngle ?? 0, 1));
  if (isDive) {
    ctx.save();
    ctx.translate(x, groundY);
    ctx.rotate(-diveD * 1.05);
    ctx.translate(-x, -groundY);
    ctx.translate(0, diveD * h * 0.04);
  }
  const spread = pose === "bat" || pose === "bowl" ? h * 0.1 : h * 0.06;
  const l1x = x - spread + legSwing;
  const l2x = x + spread - legSwing;
  const kneeY = hipY + h * 0.24;
  const footY = groundY;
  const l1foot = x - spread * 1.25 + legSwing * 1.4;
  const l2foot = x + spread * 1.25 - legSwing * 1.4;
  limb(ctx, x - bodyW * 0.22, hipY, l1x, kneeY, l1foot, footY, o.trousers, legW);
  limb(ctx, x + bodyW * 0.22, hipY, l2x, kneeY, l2foot, footY, o.trousers, legW);

  // boots
  ctx.fillStyle = "#20242b";
  ctx.beginPath();
  ctx.ellipse(l1foot, footY, h * 0.07, h * 0.028, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(l2foot, footY, h * 0.07, h * 0.028, 0, 0, Math.PI * 2);
  ctx.fill();

  // torso
  const grad = ctx.createLinearGradient(x - bodyW, shoulderY, x + bodyW, hipY);
  grad.addColorStop(0, o.shirt);
  grad.addColorStop(1, o.shirtDark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  const topW = bodyW * 0.92;
  const botW = bodyW * 0.78;
  ctx.moveTo(x - topW, shoulderY);
  ctx.lineTo(x + topW, shoulderY);
  ctx.lineTo(x + botW, hipY + h * 0.02);
  ctx.lineTo(x - botW, hipY + h * 0.02);
  ctx.closePath();
  ctx.fill();

  // arms
  const shY = shoulderY + h * 0.03;
  const elbowY = shY + h * 0.18;
  let handL = { x: x - bodyW * 0.9, y: shY + h * 0.3 };
  let handR = { x: x + bodyW * 0.9, y: shY + h * 0.3 };

  if (pose === "bat") {
    // both hands grip the bat handle
    const swing = o.swing ?? 0;
    const ang = swing * 2.3; // -2.3 stance, 0 through the ball, +2.3 follow through
    const gripX = x + Math.sin(swing * 0.55) * h * 0.16;
    const gripY = shY + h * (0.06 + Math.max(0, -swing) * 0.09);
    handL = { x: gripX - h * 0.03, y: gripY };
    handR = { x: gripX + h * 0.03, y: gripY };
    limb(ctx, x - bodyW * 0.8, shY, x - bodyW * 0.85, elbowY, handL.x, handL.y, o.skin, armW);
    limb(ctx, x + bodyW * 0.8, shY, x + bodyW * 0.85, elbowY, handR.x, handR.y, o.skin, armW);
    // bat
    ctx.save();
    ctx.translate(gripX, gripY);
    ctx.rotate(ang);
    ctx.fillStyle = "#c99a55";
    ctx.fillRect(-h * 0.012, -h * 0.02, h * 0.024, h * 0.28);
    ctx.fillStyle = "#3b2a18";
    ctx.fillRect(-h * 0.016, h * 0.22, h * 0.032, h * 0.1);
    ctx.fillStyle = "#e8dcc0";
    ctx.beginPath();
    ctx.moveTo(-h * 0.055, -h * 0.46);
    ctx.quadraticCurveTo(0, -h * 0.55, h * 0.055, -h * 0.46);
    ctx.lineTo(h * 0.038, -h * 0.38);
    ctx.quadraticCurveTo(0, -h * 0.46, -h * 0.038, -h * 0.38);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.15)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  } else if (pose === "bowl") {
    const a = Math.max(0, Math.min(o.armAngle ?? 0, 1));
    // arm goes up and over, then whips down to release
    let hx: number;
    let hy: number;
    if (a < 0.55) {
      const u = a / 0.55;
      hx = x + bodyW * 0.9 - u * bodyW * 0.35;
      hy = shY + h * 0.28 - u * h * 0.62;
    } else {
      const u = (a - 0.55) / 0.45;
      hx = x + bodyW * 0.55 - u * bodyW * 0.95;
      hy = shY - h * 0.34 + u * h * 0.42;
    }
    handR = { x: hx, y: hy };
    handL = { x: x - bodyW * 0.9, y: shY + h * 0.28 };
    limb(ctx, x - bodyW * 0.8, shY, x - bodyW * 0.95, elbowY, handL.x, handL.y, o.skin, armW);
    limb(ctx, x + bodyW * 0.8, shY, x + bodyW * 0.5, elbowY, handR.x, handR.y, o.skin, armW);
    // the ball in the hand
    ctx.fillStyle = "#fdfdfd";
    ctx.beginPath();
    ctx.arc(handR.x, handR.y, Math.max(2, h * 0.035), 0, Math.PI * 2);
    ctx.fill();
  } else if (pose === "keep") {
    handL = { x: x - bodyW * 0.75, y: groundY - h * 0.2 };
    handR = { x: x + bodyW * 0.75, y: groundY - h * 0.2 };
    limb(ctx, x - bodyW * 0.8, shY, x - bodyW * 0.95, elbowY, handL.x, handL.y, o.skin, armW);
    limb(ctx, x + bodyW * 0.8, shY, x + bodyW * 0.95, elbowY, handR.x, handR.y, o.skin, armW);
    // gloves
    ctx.fillStyle = "#f2f2ef";
    ctx.beginPath();
    ctx.arc(handL.x, handL.y, h * 0.075, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(handR.x, handR.y, h * 0.075, 0, Math.PI * 2);
    ctx.fill();
  } else if (pose === "dive") {
    // the keeper springs sideways, arms stretched out for the edge / stumps
    const d = diveD;
    const reach = d * h * 0.5;
    handR = { x: x + bodyW * 0.35, y: shY - h * 0.34 - reach * 0.35 };
    handL = { x: x - bodyW * 0.3, y: shY - h * 0.2 - reach * 0.25 };
    limb(ctx, x + bodyW * 0.8, shY, x + bodyW * 0.55, shY - h * 0.22, handR.x, handR.y, o.skin, armW);
    limb(ctx, x - bodyW * 0.8, shY, x - bodyW * 0.6, shY - h * 0.12, handL.x, handL.y, o.skin, armW);
    // gloves
    ctx.fillStyle = "#f2f2ef";
    ctx.beginPath();
    ctx.arc(handL.x, handL.y, h * 0.075, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(handR.x, handR.y, h * 0.075, 0, Math.PI * 2);
    ctx.fill();
  } else if (pose === "umpire") {
    const raised = (o.armAngle ?? 0) > 0.5;
    handR = raised
      ? { x: x + bodyW * 0.7, y: shY - h * 0.42 }
      : { x: x + bodyW * 0.95, y: shY + h * 0.3 };
    handL = { x: x - bodyW * 0.95, y: shY + h * 0.3 };
    limb(ctx, x - bodyW * 0.8, shY, x - bodyW * 0.95, elbowY, handL.x, handL.y, o.skin, armW);
    limb(ctx, x + bodyW * 0.8, shY, x + bodyW * 0.9, elbowY, handR.x, handR.y, o.skin, armW);
    if (raised) {
      // index finger up: the out signal
      ctx.strokeStyle = o.skin;
      ctx.lineWidth = h * 0.035;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(handR.x, handR.y);
      ctx.lineTo(handR.x + h * 0.01, handR.y - h * 0.17);
      ctx.stroke();
    }
  } else if (pose === "run" || pose === "celebrate") {
    handL = { x: x - bodyW * 0.85, y: shY + h * 0.24 - armSwing };
    handR = { x: x + bodyW * 0.85, y: shY + h * 0.24 + armSwing };
    limb(ctx, x - bodyW * 0.8, shY, x - bodyW * 0.95, elbowY, handL.x, handL.y, o.skin, armW);
    limb(ctx, x + bodyW * 0.8, shY, x + bodyW * 0.9, elbowY, handR.x, handR.y, o.skin, armW);
  } else {
    limb(ctx, x - bodyW * 0.8, shY, x - bodyW * 0.95, elbowY, handL.x, handL.y, o.skin, armW);
    limb(ctx, x + bodyW * 0.8, shY, x + bodyW * 0.9, elbowY, handR.x, handR.y, o.skin, armW);
  }

  if (o.gloves) {
    ctx.fillStyle = "#f4f4ef";
    ctx.beginPath();
    ctx.arc(handL.x, handL.y, h * 0.07, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(handR.x, handR.y, h * 0.07, 0, Math.PI * 2);
    ctx.fill();
  }

  // pads for the batter
  if (o.pads) {
    ctx.fillStyle = "#f0efe6";
    ctx.fillRect(l1foot - h * 0.055, kneeY + h * 0.02, h * 0.11, h * 0.2);
    ctx.fillRect(l2foot - h * 0.055, kneeY + h * 0.02, h * 0.11, h * 0.2);
  }

  // neck + head
  ctx.strokeStyle = o.skin;
  ctx.lineWidth = h * 0.06;
  ctx.beginPath();
  ctx.moveTo(x, shoulderY - h * 0.02);
  ctx.lineTo(x, headY + h * 0.07);
  ctx.stroke();

  ctx.fillStyle = o.skin;
  ctx.beginPath();
  ctx.arc(x, headY, h * 0.085, 0, Math.PI * 2);
  ctx.fill();

  if (o.helmet) {
    ctx.fillStyle = o.helmet;
    ctx.beginPath();
    ctx.arc(x, headY, h * 0.1, Math.PI * 1.05, Math.PI * 2.05);
    ctx.fill();
    ctx.fillRect(x - h * 0.1, headY - h * 0.02, h * 0.2, h * 0.035);
    ctx.strokeStyle = "#20242b";
    ctx.lineWidth = h * 0.018;
    ctx.beginPath();
    ctx.arc(x + h * 0.03, headY + h * 0.03, h * 0.07, -0.6, 1.5);
    ctx.stroke();
  } else if (o.cap) {
    ctx.fillStyle = o.cap;
    ctx.beginPath();
    ctx.arc(x, headY, h * 0.095, Math.PI * 0.95, Math.PI * 2.1);
    ctx.fill();
    ctx.fillRect(x - h * 0.02, headY - h * 0.02, h * 0.16, h * 0.028);
  }

  if (isDive) ctx.restore();

  ctx.restore();
}

const TEAM_A = { shirt: "#2f6fd0", shirtDark: "#1c4b93", trousers: "#f2f4f8", skin: "#c98d63" };
const TEAM_B = { shirt: "#d64545", shirtDark: "#8f2424", trousers: "#1f2a3a", skin: "#b57a52" };
const UMP = { shirt: "#243447", shirtDark: "#141c27", trousers: "#1b2430", skin: "#d3a077" };
const KEEPER_COL = { shirt: "#f0a92b", shirtDark: "#c47f12", trousers: "#2b3550", skin: "#c98d63" };

export function renderScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  game: CricketGame,
  quality: Quality,
) {
  const v = makeView(w, h, game);
  const hi = quality === "pc";
  const t = game.clock;

  // ---------- sky & stands ----------
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#1b3b6f");
  sky.addColorStop(0.35, "#4d86c6");
  sky.addColorStop(1, "#9fc6e4");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // ---------- outfield ----------
  ctx.fillStyle = "#2f7a33";
  ctx.fillRect(0, 0, w, h);

  const rx = FIELD.radius * v.SX;
  const ry = FIELD.radius * v.SY;

  // outfield beyond the rope
  ctx.fillStyle = "#27662b";
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.ellipse(v.fcx, v.fcy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill("evenodd");

  // ---------- stands ----------
  // the stand hugs the far edge of the ground so it is always in frame
  const fieldTop = v.fcy - ry;
  const bandH = Math.min(Math.max(fieldTop, 0), Math.max(40, h * 0.13));
  const bandTop = fieldTop - bandH;

  if (bandTop > 0) {
    const g = ctx.createLinearGradient(0, 0, 0, bandTop);
    g.addColorStop(0, "#0d1a2c");
    g.addColorStop(1, "#2b4570");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, bandTop);
  }

  if (bandH > 8) {
    const g = ctx.createLinearGradient(0, bandTop, 0, fieldTop);
    g.addColorStop(0, "#0f1d31");
    g.addColorStop(1, "#31507f");
    ctx.fillStyle = g;
    ctx.fillRect(0, bandTop, w, bandH);
    if (hi) {
      const skin = ["#e8c9a5", "#c98d63", "#8d5a3b", "#f0d3b3"];
      const shirt = ["#e8e8e8", "#dfe4ea", "#3c4b63", "#7a8aa5", "#c94f4f", "#3f7fc9"];
      const rows = Math.max(2, Math.floor((bandH - 8) / 11));
      for (let r = 0; r < rows; r++) {
        const y = fieldTop - 8 - r * 11;
        for (let c = 0; c < Math.floor(w / 10) + 1; c++) {
          const x = c * 10 + (r % 2) * 5 + 3;
          ctx.fillStyle = skin[(c * 3 + r) % skin.length];
          ctx.beginPath();
          ctx.arc(x, y, 2.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = shirt[(c * 5 + r * 3) % shirt.length];
          ctx.beginPath();
          ctx.arc(x, y + 3.6, 3.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.fillRect(0, fieldTop - 3, w, 3);

    // advertising boards around the boundary
    ctx.strokeStyle = "#12333f";
    ctx.lineWidth = hi ? 8 : 5;
    ctx.beginPath();
    ctx.ellipse(v.fcx, v.fcy, rx + 5, ry + 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // ---------- the playing ellipse ----------
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(v.fcx, v.fcy, rx, ry, 0, 0, Math.PI * 2);
  ctx.clip();

  const grass = ctx.createRadialGradient(v.fcx, v.fcy, 10, v.fcx, v.fcy, rx);
  grass.addColorStop(0, "#3f9440");
  grass.addColorStop(1, "#2f7c33");
  ctx.fillStyle = grass;
  ctx.fillRect(v.fcx - rx, v.fcy - ry, rx * 2, ry * 2);

  // mown stripes radiating from the middle
  const stripes = hi ? 18 : 10;
  for (let i = 0; i < stripes; i++) {
    if (i % 2 === 0) continue;
    ctx.beginPath();
    ctx.moveTo(v.fcx, v.fcy);
    const a0 = (i / stripes) * Math.PI * 2;
    const a1 = ((i + 1) / stripes) * Math.PI * 2;
    ctx.ellipse(v.fcx, v.fcy, rx, ry, 0, a0, a1);
    ctx.closePath();
    ctx.fillStyle = "rgba(255,255,255,0.045)";
    ctx.fill();
  }

  // grass texture (pc only)
  if (hi) {
    ctx.globalAlpha = 0.18;
    ctx.strokeStyle = "#1f6127";
    ctx.lineWidth = 1;
    for (let i = 0; i < 900; i++) {
      const a = Math.random() * Math.PI * 2;
      const rr = Math.sqrt(Math.random());
      const gx = v.fcx + Math.cos(a) * rx * rr;
      const gy = v.fcy + Math.sin(a) * ry * rr;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + (Math.random() - 0.5) * 4, gy - 3 - Math.random() * 4);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // 30 yard circle
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.ellipse(v.fcx, v.fcy, 27.4 * v.SX, 27.4 * v.SY, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // ---------- pitch ----------
  drawPitch(ctx, v, hi);
  ctx.restore();

  // boundary rope
  ctx.strokeStyle = "#e8e8e8";
  ctx.lineWidth = hi ? 5 : 3;
  ctx.beginPath();
  ctx.ellipse(v.fcx, v.fcy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#d63c3c";
  ctx.lineWidth = hi ? 2.5 : 1.5;
  ctx.beginPath();
  ctx.ellipse(v.fcx, v.fcy, rx + 2, ry + 2, 0, 0, Math.PI * 2);
  ctx.stroke();

  // ---------- people ----------
  // everything is drawn back to front (largest z = furthest from the camera)
  const fh = figureHeight(v);
  const batterTeam = game.battingSide === "user" ? TEAM_A : TEAM_B;
  const fieldTeam = game.battingSide === "user" ? TEAM_B : TEAM_A;
  const strikerZ = runningStrikerZ(game) + (game.runsCompleted % 2 === 0 ? 0.9 : 0);
  const nonStrikerZ = FIELD.bowlerStumpZ - 1.4;
  const runUpZ = 27 - 8.2 * Math.min(game.deliveryTime / 1.4, 1);
  const deliveryArm = Math.max(0, Math.min((game.deliveryTime - 0.85) / 0.55, 1));
  const bz = game.phase === "runup" ? runUpZ : FIELD.bowlerStumpZ - 0.9;
  const runUpPose = game.phase === "runup" && game.deliveryTime < 0.95;
  const swing = game.batterSwing > 0 ? Math.min(1, (game.clock - game.hitClock) / 0.45) : -1;
  const batterIsRunning = !!game.activeRun;

  type Actor = { z: number; draw: () => void };
  const actors: Actor[] = [];

  for (const f of game.fielders) {
    actors.push({
      z: f.z,
      draw: () => {
        const fx = px(v, f.x);
        const fy = py(v, f.z);
        const s = fh * depth(f.z);
        const running = f.state === "chase" || f.state === "throw";
        const diving = f.keeper && game.keeperAnim > 0.02;
        drawFigure(ctx, fx, fy, s, {
          shirt: f.keeper ? KEEPER_COL.shirt : fieldTeam.shirt,
          shirtDark: f.keeper ? KEEPER_COL.shirtDark : fieldTeam.shirtDark,
          trousers: fieldTeam.trousers,
          skin: fieldTeam.skin,
          cap: f.keeper ? "#f0a92b" : fieldTeam.shirtDark,
          pose: diving
            ? "dive"
            : f.caught
              ? "celebrate"
              : running
                ? "run"
                : f.keeper
                  ? "keep"
                  : "stand",
          phase: t + f.anim,
          crouch: f.keeper && !diving ? 0.35 : 0,
          armAngle: diving ? game.keeperAnim : undefined,
        });
        if (f.hasBall) {
          ctx.fillStyle = "#fdfdfd";
          ctx.beginPath();
          ctx.arc(fx + s * 0.22, fy - s * 0.4, Math.max(2, s * 0.04), 0, Math.PI * 2);
          ctx.fill();
        }
      },
    });
  }

  // umpires
  const umpZ = FIELD.bowlerStumpZ + 2.2;
  actors.push({
    z: umpZ,
    draw: () =>
      drawFigure(ctx, px(v, 3.9), py(v, umpZ), fh * depth(umpZ), {
        ...UMP,
        cap: "#d8d8d8",
        pose: "umpire",
        armAngle: game.umpireSignal > 0 ? 1 : 0,
      }),
  });
  actors.push({
    z: -5.5,
    draw: () =>
      drawFigure(ctx, px(v, -6.4), py(v, -5.5), fh * depth(-5.5), {
        ...UMP,
        cap: "#d8d8d8",
        pose: "stand",
      }),
  });

  // bowler
  actors.push({
    z: bz,
    draw: () =>
      drawFigure(ctx, px(v, -1.1), py(v, bz), fh * depth(bz), {
        shirt: fieldTeam.shirt,
        shirtDark: fieldTeam.shirtDark,
        trousers: fieldTeam.trousers,
        skin: fieldTeam.skin,
        cap: fieldTeam.shirtDark,
        pose: runUpPose ? "run" : "bowl",
        armAngle: deliveryArm,
        phase: t * 1.4,
      }),
  });

  // non striker
  actors.push({
    z: nonStrikerZ,
    draw: () =>
      drawFigure(ctx, px(v, 2.4), py(v, nonStrikerZ), fh * depth(nonStrikerZ), {
        shirt: batterTeam.shirt,
        shirtDark: batterTeam.shirtDark,
        trousers: batterTeam.trousers,
        skin: batterTeam.skin,
        helmet: batterTeam.shirtDark,
        pose: "bat",
        bat: true,
        swing: -0.95,
      }),
  });

  // striker
  actors.push({
    z: strikerZ,
    draw: () =>
      drawFigure(ctx, px(v, 0.75), py(v, strikerZ), fh * depth(strikerZ), {
        shirt: batterTeam.shirt,
        shirtDark: batterTeam.shirtDark,
        trousers: batterTeam.trousers,
        skin: batterTeam.skin,
        helmet: batterTeam.shirtDark,
        pose: batterIsRunning ? "run" : "bat",
        phase: t,
        swing: swing < 0 ? -1 : swing,
        pads: true,
        gloves: true,
        bat: true,
      }),
  });

  // stumps at the striker's end
  actors.push({
    z: 0,
    draw: () => drawStumps(ctx, v, fh, 0),
  });
  actors.push({
    z: FIELD.bowlerStumpZ,
    draw: () => drawStumps(ctx, v, fh, FIELD.bowlerStumpZ),
  });

  actors.sort((a, b) => b.z - a.z);
  for (const a of actors) a.draw();

  // ---------- ball ----------
  const b = game.ball;
  if (b.visible) {
    if (hi && b.trail.length > 2) {
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < b.trail.length; i++) {
        const p = b.trail[i];
        const tx = px(v, p.x);
        const ty = py(v, p.z) - p.y * fh * 0.45;
        if (i === 0) ctx.moveTo(tx, ty);
        else ctx.lineTo(tx, ty);
      }
      ctx.stroke();
    }
    const bx = px(v, b.x);
    const by = Math.max(4, py(v, b.z) - b.y * fh * 0.45);
    if (hi) {
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = "#0b2a12";
      ctx.beginPath();
      ctx.ellipse(px(v, b.x), py(v, b.z), 3.4, 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    const r = Math.max(3, fh * 0.045);
    const grad = ctx.createRadialGradient(bx - r * 0.3, by - r * 0.3, r * 0.2, bx, by, r);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(1, "#cfd3d6");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#d64545";
    ctx.lineWidth = Math.max(0.7, r * 0.28);
    ctx.beginPath();
    ctx.arc(bx, by, r * 0.62, -1.1, 1.1);
    ctx.stroke();
  }

  // soft vignette
  const vg = ctx.createRadialGradient(v.cx, v.cy, Math.min(w, h) * 0.35, v.cx, v.cy, Math.max(w, h) * 0.75);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(0,20,0,0.28)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);

  // dust particles
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = "#d8c39a";
    ctx.beginPath();
    ctx.arc(px(v, p.x), py(v, p.z) - p.y * fh * 0.45, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function runningStrikerZ(game: CricketGame) {
  const run = game.activeRun;
  if (!run) {
    if (game.runsCompleted % 2 === 1) return FIELD.bowlerStumpZ;
    return 0;
  }
  const k = Math.min(Math.max((game.clock - run.start) / (run.end - run.start), 0), 1);
  const from = game.runsCompleted % 2 === 0 ? 0 : FIELD.bowlerStumpZ;
  const to = from === 0 ? FIELD.bowlerStumpZ : 0;
  return from + (to - from) * k;
}

function drawPitch(ctx: CanvasRenderingContext2D, v: View, hi: boolean) {
  const x0 = px(v, -FIELD.pitchHalfWidth);
  const x1 = px(v, FIELD.pitchHalfWidth);
  const y0 = py(v, 0);
  const y1 = py(v, FIELD.pitchLength);
  const grad = ctx.createLinearGradient(0, y0, 0, y1);
  grad.addColorStop(0, "#c8ac78");
  grad.addColorStop(0.5, "#d8bd8a");
  grad.addColorStop(1, "#c8ac78");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y0);
  ctx.lineTo(x1, y1);
  ctx.lineTo(x0, y1);
  ctx.closePath();
  ctx.fill();

  // worn patches
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = "#8a6f43";
  ctx.beginPath();
  ctx.ellipse((x0 + x1) / 2, y0 + (y1 - y0) * 0.12, Math.abs((x1 - x0) * 0.55), Math.abs((y1 - y0) * 0.08), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse((x0 + x1) / 2, y1 - (y1 - y0) * 0.12, Math.abs((x1 - x0) * 0.55), Math.abs((y1 - y0) * 0.08), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // creases
  ctx.strokeStyle = "rgba(255,255,255,0.95)";
  ctx.lineWidth = 2.4;
  const crease = (z: number, halfWidth: number) => {
    ctx.beginPath();
    ctx.moveTo(px(v, -halfWidth), py(v, z));
    ctx.lineTo(px(v, halfWidth), py(v, z));
    ctx.stroke();
  };
  crease(FIELD.strikerCrease, FIELD.pitchHalfWidth + 0.5);
  crease(FIELD.bowlerCrease, FIELD.pitchHalfWidth + 0.5);
  crease(FIELD.strikerCrease - 0.5, FIELD.pitchHalfWidth);
  crease(FIELD.bowlerCrease + 0.5, FIELD.pitchHalfWidth);
  if (hi) {
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.setLineDash([5, 6]);
    crease(FIELD.strikerCrease - 1.6, FIELD.pitchHalfWidth);
    crease(FIELD.bowlerCrease + 1.6, FIELD.pitchHalfWidth);
    ctx.setLineDash([]);
  }
}

function drawStumps(ctx: CanvasRenderingContext2D, v: View, fh: number, z: number) {
  const s = fh * depth(z) * 0.4;
  const baseY = py(v, z);
  const x = px(v, 0);
  ctx.fillStyle = "#f3ead2";
  ctx.strokeStyle = "#9a7b4a";
  ctx.lineWidth = 1;
  for (let i = -1; i <= 1; i++) {
    ctx.fillRect(x + i * s * 0.3 - s * 0.055, baseY - s, s * 0.11, s);
    ctx.strokeRect(x + i * s * 0.3 - s * 0.055, baseY - s, s * 0.11, s);
  }
  ctx.fillStyle = "#e8dfc4";
  ctx.fillRect(x - s * 0.42, baseY - s * 1.08, s * 0.84, s * 0.08);
}
