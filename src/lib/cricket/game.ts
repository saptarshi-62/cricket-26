export type Quality = "pc" | "mobile";
export type MatchMode = "super" | "two" | "five";
export type Side = "user" | "ai";
export type Phase =
  | "menu"
  | "idle"
  | "runup"
  | "travel"
  | "play"
  | "result"
  | "overend"
  | "inningsend"
  | "matchend";
export type ShotType = "defensive" | "drive" | "loft";
export type Direction = "front" | "left" | "right";
export type Length = "short" | "good" | "full";
export type Line = "off" | "middle" | "leg";
export type Dismissal =
  | "bowled"
  | "caught"
  | "caught_behind"
  | "lbw"
  | "run_out"
  | "stumped";

export interface BallSpec {
  id: string;
  label: string;
  kind: "pace" | "spin";
  /** seconds from release to the bat */
  travel: number;
  /** metres per second of the ball off the pitch */
  speed: number;
  /** lateral drift in metres */
  swing: number;
}

export const BALL_TYPES: BallSpec[] = [
  { id: "fast", label: "Fast", kind: "pace", travel: 0.42, speed: 41, swing: 0 },
  { id: "bouncer", label: "Bouncer", kind: "pace", travel: 0.38, speed: 40, swing: 0 },
  { id: "yorker", label: "Yorker", kind: "pace", travel: 0.4, speed: 39, swing: 0 },
  { id: "swing", label: "Inswinger", kind: "pace", travel: 0.47, speed: 34, swing: 3.2 },
  { id: "slower", label: "Slower Ball", kind: "pace", travel: 0.6, speed: 25, swing: 0 },
  { id: "offspin", label: "Off Spin", kind: "spin", travel: 0.86, speed: 21, swing: 1.8 },
  { id: "legspin", label: "Leg Spin", kind: "spin", travel: 0.9, speed: 22, swing: -2.8 },
  { id: "googly", label: "Googly", kind: "spin", travel: 0.86, speed: 21, swing: 2.8 },
  { id: "arm", label: "Arm Ball", kind: "spin", travel: 0.84, speed: 24, swing: 0 },
];

export interface FieldSpot {
  name: string;
  x: number;
  z: number;
  keeper?: boolean;
  speed?: number;
}

export interface FieldPreset {
  id: string;
  label: string;
  spots: FieldSpot[];
}

const KEEPER: FieldSpot = { name: "Keeper", x: -0.8, z: -2.6, keeper: true, speed: 5.2 };

export const FIELD_PRESETS: FieldPreset[] = [
  {
    id: "attacking",
    label: "Attacking",
    spots: [
      KEEPER,
      { name: "Slip", x: -1.7, z: -1.1, speed: 6 },
      { name: "Gully", x: -3.8, z: 0.4, speed: 6.2 },
      { name: "Point", x: 16, z: 7, speed: 6.6 },
      { name: "Cover", x: 18, z: 25, speed: 6.8 },
      { name: "Mid Off", x: 7, z: 40, speed: 6.8 },
      { name: "Mid On", x: -7, z: 40, speed: 6.8 },
      { name: "Mid Wicket", x: -17, z: 25, speed: 6.9 },
      { name: "Square Leg", x: -23, z: 11, speed: 7 },
      { name: "Third Man", x: 26, z: -5, speed: 7 },
      { name: "Fine Leg", x: -26, z: -5, speed: 7 },
    ],
  },
  {
    id: "balanced",
    label: "Balanced",
    spots: [
      KEEPER,
      { name: "Slip", x: -1.7, z: -1.1, speed: 6 },
      { name: "Point", x: 20, z: 9, speed: 6.5 },
      { name: "Cover", x: 20, z: 26, speed: 6.8 },
      { name: "Extra Cover", x: 13, z: 33, speed: 6.9 },
      { name: "Mid Off", x: 8, z: 47, speed: 7.1 },
      { name: "Mid On", x: -8, z: 47, speed: 7.1 },
      { name: "Mid Wicket", x: -20, z: 26, speed: 6.9 },
      { name: "Square Leg", x: -25, z: 11, speed: 7 },
      { name: "Third Man", x: 29, z: -5, speed: 7.2 },
      { name: "Fine Leg", x: -29, z: -5, speed: 7.2 },
    ],
  },
  {
    id: "defensive",
    label: "Defensive",
    spots: [
      KEEPER,
      { name: "Slip", x: -1.7, z: -1.1, speed: 6 },
      { name: "Point", x: 20, z: 9, speed: 6.5 },
      { name: "Cover", x: 21, z: 26, speed: 6.7 },
      { name: "Extra Cover", x: 14, z: 33, speed: 6.8 },
      { name: "Mid Off", x: 9, z: 48, speed: 7 },
      { name: "Mid On", x: -9, z: 48, speed: 7 },
      { name: "Mid Wicket", x: -21, z: 26, speed: 6.8 },
      { name: "Square Leg", x: -26, z: 11, speed: 6.9 },
      { name: "Long Off", x: 25, z: 56, speed: 7.4 },
      { name: "Long Leg", x: -25, z: 56, speed: 7.4 },
    ],
  },
];

export const FIELD = {
  radius: 62,
  centerZ: 9.5,
  pitchLength: 20.12,
  pitchHalfWidth: 1.53,
  strikerCrease: 1.22,
  bowlerCrease: 18.9,
  bowlerStumpZ: 20.12,
};

export const DASH = 2.4; // seconds for one completed run
export const REACTION = 0.25; // delay before the batters set off
export const GREEN = 0.42; // half width of the "safe" running window

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Fielder {
  name: string;
  x: number;
  z: number;
  tx: number;
  tz: number;
  speed: number;
  keeper: boolean;
  state: "set" | "chase" | "field" | "throw";
  anim: number;
  hasBall: boolean;
  caught: boolean;
}

export interface Ball {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  bounces: number;
  live: boolean;
  visible: boolean;
  trail: { x: number; y: number; z: number }[];
}

export interface ShotMeter {
  progress: number;
  goodFrom: number;
  goodTo: number;
  perfectFrom: number;
  perfectTo: number;
  done: boolean;
}

export interface RunMeter {
  progress: number;
  safe: boolean;
  index: number;
}

export interface HudState {
  mode: MatchMode;
  quality: Quality;
  phase: Phase;
  innings: number;
  battingSide: Side;
  score: number;
  wickets: number;
  balls: number;
  target: number | null;
  overBalls: { runs: number; wicket: boolean; label: string }[];
  result:
    | { title: string; detail: string; kind: "run" | "wicket" | "extra" | "none" }
    | { title: string; detail: string; kind: "win" | "loss" | "tie" }
    | null;
  commentary: string[];
  shotMeter: ShotMeter | null;
  runMeter: RunMeter | null;
  ballLabel: string;
  assist: boolean;
  fieldPreset: string;
  message: string;
  needsBowl: boolean;
  overText: string;
  userBatsFirst: boolean;
}

export class CricketGame {
  mode: MatchMode = "super";
  quality: Quality = "pc";
  assist = true;
  userBatsFirst = true;
  phase: Phase = "menu";
  innings = 1;
  battingSide: Side = "user";
  target: number | null = null;
  score = 0;
  wickets = 0;
  balls = 0;
  overBalls: { runs: number; wicket: boolean; label: string }[] = [];
  result: HudState["result"] = null;
  commentary: string[] = [];
  message = "";
  fieldPreset = "balanced";
  needsBowl = false;

  // delivery runtime
  ballType: BallSpec = BALL_TYPES[0];
  length: Length = "good";
  line: Line = "off";
  accuracyErr = 0;
  fielders: Fielder[] = [];
  ball: Ball = {
    x: 0,
    y: 2,
    z: 19,
    vx: 0,
    vy: 0,
    vz: 0,
    bounces: 0,
    live: false,
    visible: false,
    trail: [],
  };
  shot: ShotType = "drive";
  direction: Direction = "front";
  contactErr: number | null = null;
  pressTime: number | null = null;
  hitQuality = 0;
  runIndex = 0;
  runsCompleted = 0;
  activeRun: { start: number; end: number; short: boolean } | null = null;
  deadAt: number | null = null;
  boundaryHit: null | { runs: number; airborne: boolean } = null;
  dismissal: Dismissal | null = null;
  bowlerAnim = 0;
  batterAnim = 0;
  batterSwing = 0;
  keeperAnim = 0;
  umpireSignal = 0;
  phaseTimer = 0;
  clock = 0;
  deliveryTime = 0;
  idealContact = 0;
  contactDone = false;
  shotQuality = 0;
  weakShot = false;
  leaveBall = false;
  hitClock = 0;
  deadTimer = 0;
  fielderHasBall: Fielder | null = null;
  fieldedAt = 0;
  throwStarted = false;
  particles: { x: number; y: number; z: number; vx: number; vy: number; life: number }[] = [];
  rng = mulberry32(20240607);
  private listeners = new Set<() => void>();

  constructor() {
    this.resetField();
  }

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit() {
    this.listeners.forEach((l) => l());
  }

  get totalBallsPerInnings() {
    return this.mode === "super" ? 6 : this.mode === "two" ? 12 : 30;
  }

  get maxWickets() {
    return this.mode === "super" ? 2 : 10;
  }

  get overText() {
    return `${Math.floor(this.balls / 6)}.${this.balls % 6}`;
  }

  startMatch(batFirst: boolean) {
    this.userBatsFirst = batFirst;
    this.innings = 1;
    this.battingSide = batFirst ? "user" : "ai";
    this.target = null;
    this.score = 0;
    this.wickets = 0;
    this.balls = 0;
    this.overBalls = [];
    this.commentary = [];
    this.result = null;
    this.phase = "idle";
    this.phaseTimer = 1.2;
    this.clock = 0;
    this.needsBowl = !this.userBatsFirst;
    this.message = this.userBatsFirst
      ? "You are batting. Time the shot as the ball reaches you."
      : "You are bowling. Choose a delivery and bowl.";
    this.resetField();
    this.emit();
  }

  resetField() {
    const preset =
      FIELD_PRESETS.find((p) => p.id === this.fieldPreset) ?? FIELD_PRESETS[1];
    this.fielders = preset.spots.map((s) => ({
      name: s.name,
      x: s.x,
      z: s.z,
      tx: s.x,
      tz: s.z,
      speed: s.speed ?? 6.8,
      keeper: !!s.keeper,
      state: "set",
      anim: 0,
      hasBall: false,
      caught: false,
    }));
  }

  setFieldPreset(id: string) {
    this.fieldPreset = id;
    this.resetField();
    this.emit();
  }

  // ------------------------------------------------------------------
  // Delivery lifecycle
  // ------------------------------------------------------------------

  private pickAiDelivery() {
    const pace = this.balls % 3 !== 2;
    const pool = pace
      ? BALL_TYPES.filter((b) => b.kind === "pace")
      : BALL_TYPES.filter((b) => b.kind === "spin");
    const b = pool[Math.floor(this.rng() * pool.length)];
    this.ballType = b;
    const r = this.rng();
    this.length = r < 0.22 ? "short" : r < 0.72 ? "good" : "full";
    const l = this.rng();
    this.line = l < 0.3 ? "off" : l < 0.62 ? "middle" : "leg";
    const preset = this.balls < 8 ? "attacking" : this.balls < 22 ? "balanced" : "defensive";
    if (preset !== this.fieldPreset) {
      this.fieldPreset = preset;
      this.resetField();
    }
  }

  private clearDeliveryState() {
    this.contactErr = null;
    this.pressTime = null;
    this.contactDone = false;
    this.hitQuality = 0;
    this.runIndex = 0;
    this.runsCompleted = 0;
    this.activeRun = null;
    this.deadAt = null;
    this.boundaryHit = null;
    this.dismissal = null;
    this.bowlerAnim = 0;
    this.batterAnim = 0;
    this.batterSwing = 0;
    this.keeperAnim = 0;
    this.umpireSignal = 0;
    this.particles = [];
    this.fielderHasBall = null;
    this.throwStarted = false;
    this.leaveBall = false;
    this.deadTimer = 0;
    this.aiSwingAt = null;
    this.ball = {
      x: 0,
      y: 2.1,
      z: 19.1,
      vx: 0,
      vy: 0,
      vz: 0,
      bounces: 0,
      live: false,
      visible: false,
      trail: [],
    };
    this.deliveryTime = 0;
  }

  beginDelivery() {
    if (this.battingSide === "user") this.pickAiDelivery();
    this.resetField();
    this.clearDeliveryState();
    this.phase = "runup";
    this.emit();
  }

  /** Called when the batter swings. Returns the timing error in seconds. */
  pressShot() {
    if (this.phase !== "travel" || this.contactDone || this.pressTime !== null) return null;
    this.pressTime = this.deliveryTime;
    return this.deliveryTime - this.idealContact;
  }

  /** Called when the batters attempt a run. */
  tapRun() {
    if (this.phase !== "play" || this.activeRun || this.leaveBall) return;
    const now = this.clock;
    const idealStart = this.hitClock + REACTION + this.runIndex * DASH;
    const err = now - idealStart;
    if (err < -GREEN) return; // too early, nothing happens
    const late = err > GREEN;
    // a badly timed call leaves them short of the crease
    const dur = DASH + (late ? 0.7 : 0);
    this.activeRun = { start: now, end: now + dur, short: late };
    this.runIndex += 1;
    this.emit();
  }

  /** The user's bowling action (innings two). */
  bowl(typeId: string, length: Length, line: Line, accuracyErr: number) {
    if (this.phase !== "idle" || this.battingSide !== "ai") return;
    this.ballType = BALL_TYPES.find((b) => b.id === typeId) ?? BALL_TYPES[0];
    this.length = length;
    this.line = line;
    this.accuracyErr = accuracyErr;
    this.resetField();
    this.clearDeliveryState();
    this.phase = "runup";
    this.emit();
  }

  // ------------------------------------------------------------------
  // Main update
  // ------------------------------------------------------------------

  update(dt: number) {
    dt = Math.min(dt, 0.05);
    this.clock += dt;
    switch (this.phase) {
      case "idle":
        this.bowlerAnim += dt * 0.8;
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          if (this.battingSide === "user") {
            this.beginDelivery();
          } else {
            this.needsBowl = true;
            this.emit();
          }
        }
        break;
      case "runup":
        this.updateRunup(dt);
        break;
      case "travel":
        this.updateTravel(dt);
        break;
      case "play":
        this.updatePlay(dt);
        break;
      case "result":
      case "overend":
      case "inningsend":
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) this.advance();
        break;
      default:
        break;
    }
    this.updateParticles(dt);

    // celebration / signal animations decay over time
    if (this.keeperAnim > 0) this.keeperAnim = Math.max(0, this.keeperAnim - dt * 1.1);
    if (this.umpireSignal > 0) this.umpireSignal = Math.max(0, this.umpireSignal - dt * 0.8);
  }

  private updateRunup(dt: number) {
    this.deliveryTime += dt;
    this.bowlerAnim += dt;
    const T = 1.4;
    if (this.deliveryTime >= T) {
      this.deliveryTime = 0;
      this.phase = "travel";
      const travel = this.ballType.travel * (this.length === "short" ? 0.92 : 1);
      this.idealContact = travel;
      this.ball.visible = true;
      this.ball.live = true;
      this.ball.x = this.lineX();
      this.ball.y = 2.05;
      this.ball.z = 19.1;
      this.emit();
    }
  }

  private lineX() {
    const base = this.line === "off" ? 0.5 : this.line === "leg" ? -0.5 : 0;
    return base + this.accuracyErr * 0.9;
  }

  private updateTravel(dt: number) {
    this.deliveryTime += dt;

    // the AI batter decides when to swing
    if (this.battingSide === "ai" && this.pressTime === null) {
      if (!this.aiSwingAt) {
        // a well-bowled ball on a good length beats the bat far more often
        let beatChance = 0.2 - Math.abs(this.accuracyErr) * 0.45;
        if (this.length === "good") beatChance += 0.05;
        if (this.length === "short") beatChance -= 0.08;
        if (this.ballType.kind === "spin") beatChance += 0.06;
        if (this.ballType.id === "yorker" && this.line === "middle") beatChance += 0.05;
        beatChance = Math.max(0.02, Math.min(0.24, beatChance));

        const beaten = this.rng() < beatChance;
        const err = beaten ? 0.95 : (this.rng() - 0.5) * 0.22;
        this.aiSwingAt = this.idealContact + err;
      }
      if (this.deliveryTime >= this.aiSwingAt) {
        this.pressTime = this.deliveryTime;
      }
    }

    const t = Math.min(this.deliveryTime / this.idealContact, 1.4);
    const from = { x: this.lineX(), y: 2.05, z: 19.1 };
    const to = { x: this.lineX() + this.ballType.swing * 0.35, y: 0.62, z: 1.05 };
    const k = Math.min(t, 1);
    this.ball.x = from.x + (to.x - from.x) * k;
    this.ball.z = from.z + (to.z - from.z) * k;
    const bounceAt = this.ballType.kind === "spin" ? 0.62 : 0.5;
    let y = from.y + (to.y - from.y) * k;
    if (k > bounceAt) {
      const u = (k - bounceAt) / (1 - bounceAt);
      const peak = this.ballType.kind === "spin" ? 0.55 : 0.85;
      y = to.y + Math.sin(u * Math.PI) * peak;
    }
    this.ball.y = y;

    if (!this.contactDone) {
      if (this.pressTime !== null) {
        if (this.deliveryTime >= this.pressTime + 0.12) {
          this.contactDone = true;
          this.resolveContact(this.pressTime + 0.12 - this.idealContact);
        }
      } else if (this.deliveryTime > this.idealContact + 0.34) {
        this.contactDone = true;
        this.resolveContact(0.99); // beaten
      }
    }
  }

  aiSwingAt: number | null = null;

  private resolveContact(err: number) {
    this.contactErr = err;
    const q = Math.max(0, 1 - Math.abs(err) / 0.26);
    this.hitQuality = q;
    this.batterSwing = 1;

    if (err > 0.85) {
      this.missOutcome();
      return;
    }

    if (Math.abs(err) > 0.15) {
      // edge or mistimed contact
      const edgeChance = 0.45;
      if (this.rng() < edgeChance) {
        const keeper = this.fielders.find((f) => f.keeper);
        const slip = this.fielders.find((f) => f.name === "Slip");
        const toKeeper = this.rng() < 0.62;
        if (toKeeper && keeper) {
          this.dismissal = "caught_behind";
          this.keeperAnim = 1;
          this.ball.live = false;
          this.ball.x = keeper.x;
          this.ball.z = keeper.z;
          this.ball.y = 1.2;
          this.finishDelivery(0, "caught_behind");
        } else {
          const f = slip ?? this.fielders[1];
          if (f) {
            f.caught = true;
            f.hasBall = true;
            f.state = "field";
            this.ball.live = false;
            this.ball.x = f.x;
            this.ball.z = f.z;
            this.ball.y = 1.35;
            this.finishDelivery(0, "caught");
          }
        }
        return;
      }
      this.startShot(q * 0.5, true);
      return;
    }

    this.startShot(q, false);
  }

  private missOutcome() {
    const kind = this.ballType.kind;
    const length = this.length;
    const line = this.line;
    const r = this.rng();

    // short balls skid on and can beat the keeper / slip cordon
    if (length === "short") {
      if (r < 0.55) {
        this.dismissal = "caught_behind";
        this.keeperAnim = 1;
        this.finishDelivery(0, "caught_behind");
      } else {
        const slip = this.fielders.find((f) => f.name === "Slip");
        if (slip) {
          slip.caught = true;
          slip.hasBall = true;
          slip.state = "field";
          this.ball.live = false;
          this.ball.x = slip.x;
          this.ball.z = slip.z;
          this.ball.y = 1.35;
        }
        this.finishDelivery(0, "caught");
      }
      return;
    }

    // spin that beats the outside edge takes the edge, or spins past the bat
    // to the keeper
    if (kind === "spin") {
      if (r < 0.4) {
        this.keeperAnim = 1;
        this.finishDelivery(0, "stumped");
        return;
      }
      if (r < 0.62) {
        this.finishDelivery(0, "lbw");
        return;
      }
      if (r < 0.78) {
        const slip = this.fielders.find((f) => f.name === "Slip");
        if (slip) {
          slip.caught = true;
          slip.hasBall = true;
          slip.state = "field";
          this.ball.live = false;
          this.ball.x = slip.x;
          this.ball.z = slip.z;
          this.ball.y = 1.35;
        }
        this.finishDelivery(0, "caught");
        return;
      }
    } else if (line === "middle" && r < 0.6) {
      // a straight ball on the stumps hits them
      this.finishDelivery(0, "bowled");
      return;
    } else if (line === "off" && r < 0.45) {
      // seamer that nips back past the outside edge
      this.dismissal = "caught_behind";
      this.keeperAnim = 1;
      this.ball.live = false;
      const keeper = this.fielders.find((f) => f.keeper);
      if (keeper) {
        this.ball.x = keeper.x;
        this.ball.z = keeper.z;
        this.ball.y = 1.2;
      }
      this.finishDelivery(0, "caught_behind");
      return;
    } else if (line !== "leg" && r < 0.72) {
      this.finishDelivery(0, "bowled");
      return;
    } else if (r < 0.85) {
      this.finishDelivery(0, "lbw");
      return;
    }

    // left alone
    this.phase = "play";
    this.hitClock = this.clock;
    this.ball.live = true;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    this.ball.bounces = 2;
    this.ball.y = 0.09;
    this.ball.x = this.lineX();
    this.ball.z = 0.2;
    this.leaveBall = true;
    this.deadTimer = 1.2;
    this.emit();
  }

  private startShot(q: number, weak: boolean) {
    const early = (this.contactErr ?? 0) < 0;
    let dir: ShotType = this.shot;
    let ang: number;
    const baseAngle: Record<Direction, number> = { front: 0, left: -0.95, right: 0.95 };
    ang = baseAngle[this.direction];

    if (this.battingSide === "ai") {
      const gaps = [
        { d: "front" as Direction, gap: this.gapScore(0) },
        { d: "left" as Direction, gap: this.gapScore(-0.95) },
        { d: "right" as Direction, gap: this.gapScore(0.95) },
      ].sort((a, b) => b.gap - a.gap);
      ang = baseAngle[gaps[0].d];
      const r = this.rng();
      dir = r < 0.2 ? "loft" : r < 0.62 ? "drive" : "defensive";
    }

    if (dir === "defensive") ang *= 0.45;
    if (dir === "loft") ang *= 0.85;

    let speed: number;
    let vy: number;
    if (dir === "loft") {
      speed = 24 + q * 9;
      vy = 8 + q * 4.5;
    } else if (dir === "drive") {
      speed = 17 + q * 12;
      vy = 2.5 + q * 3.5;
    } else {
      speed = 7 + q * 8;
      vy = 0.6 + q * 1.4;
    }
    if (weak) {
      speed *= 0.45;
      vy *= 0.3;
    }
    if (!weak) {
      if (early) ang += dir === "loft" ? 0.1 : -0.55;
      else ang += dir === "loft" ? -0.1 : 0.18;
    }
    if (this.battingSide === "ai") {
      ang += (this.rng() - 0.5) * 0.3;
      speed *= 0.85 + this.rng() * 0.3;
    }

    const dx = Math.sin(ang);
    const dz = Math.cos(ang);
    this.ball.vx = dx * speed;
    this.ball.vz = dz * speed;
    this.ball.vy = vy;
    this.ball.x = 0.35;
    this.ball.z = 0.9;
    this.ball.y = 0.7;
    this.ball.bounces = 0;
    this.ball.live = true;
    this.ball.visible = true;
    this.phase = "play";
    this.hitClock = this.clock;
    this.shotQuality = q;
    this.weakShot = weak;
    this.leaveBall = false;
    this.deadTimer = 0;
    this.spawnDust(0.35, 0.9);
    for (const f of this.fielders) {
      if (!f.keeper) {
        f.state = "chase";
        f.tx = f.x;
        f.tz = f.z;
      }
    }
    this.emit();
  }

  private gapScore(angle: number) {
    const dx = Math.sin(angle);
    const dz = Math.cos(angle);
    let best = 999;
    for (const f of this.fielders) {
      if (f.keeper) continue;
      const rx = f.x;
      const rz = f.z - 1;
      const proj = rx * dx + rz * dz;
      if (proj <= 2) continue;
      const perp = Math.abs(rx * dz - rz * dx);
      best = Math.min(best, perp + proj * 0.25);
    }
    return best;
  }

  private updatePlay(dt: number) {
    const b = this.ball;

    // complete a run that has finished
    if (this.activeRun && this.clock >= this.activeRun.end) {
      this.runsCompleted += 1;
      this.activeRun = null;
    }

    // auto run assist (and the AI batter always runs)
    if (!this.activeRun && !this.leaveBall && !this.boundaryHit) {
      const idealStart = this.hitClock + REACTION + this.runIndex * DASH;
      const near = Math.abs(this.clock - idealStart) < 0.12;
      if (near && (this.assist || this.battingSide === "ai")) {
        const wantsRun =
          this.battingSide === "ai"
            ? this.runIndex < Math.min(this.estimateCap(), 2)
            : this.runIndex < this.estimateCap();
        if (wantsRun) this.tapRun();
      }
    }

    if (this.leaveBall) {
      this.deadTimer -= dt;
      if (this.deadTimer <= 0) this.finishDelivery(0, null);
      return;
    }

    if (b.live) {
      if (b.bounces === 0) {
        b.vy -= 9.81 * dt;
        b.y += b.vy * dt;
        if (b.y <= 0.09 && b.vy < 0) {
          b.y = 0.09;
          b.vy = -b.vy * 0.5;
          b.vx *= 0.78;
          b.vz *= 0.78;
          b.bounces = 1;
        }
      } else if (b.bounces === 1) {
        b.vy -= 9.81 * dt;
        b.y += b.vy * dt;
        if (b.y <= 0.09 && b.vy < 0) {
          b.y = 0.09;
          b.vy = 0;
          b.vx *= 0.72;
          b.vz *= 0.72;
          b.bounces = 2;
        }
      } else {
        b.vx *= 1 - 0.62 * dt;
        b.vz *= 1 - 0.62 * dt;
        b.y = 0.09;
      }
      b.x += b.vx * dt;
      b.z += b.vz * dt;

      if (this.quality === "pc" && b.trail.length < 24) b.trail.push({ x: b.x, y: b.y, z: b.z });

      const dx = b.x;
      const dz = b.z - FIELD.centerZ;
      if (Math.hypot(dx, dz) > FIELD.radius) {
        this.boundaryHit = { runs: b.bounces === 0 ? 6 : 4, airborne: b.bounces === 0 };
        b.live = false;
        b.vx = 0;
        b.vz = 0;
        this.resolvePlayEnd();
        return;
      }

      // fielders sprint towards the ball
      for (const f of this.fielders) {
        if (f.state !== "chase" || f.keeper) continue;
        f.anim += dt;
        const lead = Math.min(0.7, 0.12 + Math.hypot(b.vx, b.vz) * 0.014);
        const tx = b.x + b.vx * lead;
        const tz = b.z + b.vz * lead;
        const dx = tx - f.x;
        const dz = tz - f.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.08) {
          const step = Math.min(d, f.speed * dt);
          f.x += (dx / d) * step;
          f.z += (dz / d) * step;
        }
      }

      for (const f of this.fielders) {
        if (f.keeper && b.z > 0.5) continue;
        if (f.hasBall) continue;
        const dist = Math.hypot(f.x - b.x, f.z - b.z);
        if (dist < 1.2) {
          if (b.y > 0.8 && b.bounces === 0) {
            const catchChance = this.shot === "loft" ? 0.25 + (1 - this.shotQuality) * 0.55 : 0.1;
            if (this.rng() < catchChance) {
              f.caught = true;
              f.hasBall = true;
              f.state = "field";
              b.live = false;
              b.x = f.x;
              b.z = f.z;
              b.y = 1.25;
              this.finishDelivery(0, "caught");
              return;
            }
          }
          f.hasBall = true;
          f.state = "field";
          b.live = false;
          b.vx = 0;
          b.vz = 0;
          b.vy = 0;
          b.x = f.x;
          b.z = f.z;
          b.y = 0.25;
          this.fielderHasBall = f;
          this.fieldedAt = this.clock;
          return;
        }
      }
    }

    // the throw comes back to the keeper
    if (this.fielderHasBall) {
      const keeper = this.fielders.find((f) => f.keeper)!;
      const f = this.fielderHasBall;
      if (!this.throwStarted) {
        if (this.clock - this.fieldedAt > 0.45) {
          this.throwStarted = true;
          f.state = "throw";
          f.tx = keeper.x;
          f.tz = keeper.z;
        }
        return;
      }
      const dxk = keeper.x - b.x;
      const dzk = keeper.z - b.z;
      const dist = Math.hypot(dxk, dzk);
      const move = 22 * dt;
      if (dist <= move) {
        b.x = keeper.x;
        b.z = keeper.z;
        b.y = 1.0;
        this.deadAt = this.clock;
        this.resolvePlayEnd();
        return;
      }
      b.x += (dxk / dist) * move;
      b.z += (dzk / dist) * move;
      b.y = 1.15;
    }
  }

  /** Cheap forward simulation of the ball path, used for run estimates. */
  private simulatePath() {
    const b = this.ball;
    let x = b.x;
    let y = b.y;
    let z = b.z;
    let vx = b.vx;
    let vy = b.vy;
    let vz = b.vz;
    let bounces = b.bounces;
    const pts: { t: number; x: number; z: number }[] = [{ t: 0, x, z }];
    const dt = 0.12;
    for (let i = 0; i < 30; i++) {
      if (bounces === 0) {
        vy -= 9.81 * dt;
        y += vy * dt;
        if (y <= 0.09 && vy < 0) {
          y = 0.09;
          vy = -vy * 0.5;
          vx *= 0.78;
          vz *= 0.78;
          bounces = 1;
        }
      } else if (bounces === 1) {
        vy -= 9.81 * dt;
        y += vy * dt;
        if (y <= 0.09 && vy < 0) {
          y = 0.09;
          vy = 0;
          vx *= 0.72;
          vz *= 0.72;
          bounces = 2;
        }
      } else {
        vx *= 1 - 0.62 * dt;
        vz *= 1 - 0.62 * dt;
        y = 0.09;
      }
      x += vx * dt;
      z += vz * dt;
      pts.push({ t: (i + 1) * dt, x, z });
    }
    return pts;
  }

  /** Estimate when the ball will be back with the keeper. */
  estimateDeadTime() {
    const now = this.clock;
    if (this.boundaryHit) return now + 1;
    if (this.fielderHasBall) {
      const keeper = this.fielders.find((f) => f.keeper);
      const d = keeper
        ? Math.hypot(keeper.x - this.fielderHasBall.x, keeper.z - this.fielderHasBall.z)
        : 20;
      return now + d / 22;
    }
    const pts = this.simulatePath();
    let bestT = Infinity;
    let bx = 0;
    let bz = 0;
    let boundary = false;
    for (const f of this.fielders) {
      if (f.keeper) continue;
      for (const p of pts) {
        if (Math.hypot(p.x, p.z - FIELD.centerZ) > FIELD.radius) {
          boundary = true;
          break;
        }
        const d = Math.hypot(f.x - p.x, f.z - p.z);
        if (d <= f.speed * p.t + 0.6) {
          if (p.t < bestT) {
            bestT = p.t;
            bx = p.x;
            bz = p.z;
          }
          break;
        }
      }
      if (boundary) break;
    }
    if (boundary || !isFinite(bestT)) return now + 6;
    const throwD = Math.hypot(bx, bz + 2.4);
    return now + bestT + 0.45 + throwD / 22;
  }

  /** Roughly how many runs the current field setting allows. */
  estimateCap() {
    const dead = this.estimateDeadTime();
    const avail = dead - (this.hitClock + REACTION);
    return Math.max(0, Math.min(4, Math.floor(avail / DASH)));
  }

  private resolvePlayEnd() {
    if (this.phase !== "play") return;
    let runs = 0;
    let out: Dismissal | null = null;
    if (this.boundaryHit) {
      runs = this.boundaryHit.runs;
    } else {
      const dead = this.deadAt ?? this.clock;
      if (this.activeRun && this.activeRun.end > dead) out = "run_out";
      runs = this.runsCompleted + (this.activeRun && this.activeRun.end <= dead ? 1 : 0);
    }
    this.finishDelivery(runs, out);
  }

  private finishDelivery(runs: number, out: Dismissal | null) {
    this.phase = "result";
    this.phaseTimer = 2.4;
    this.runsCompleted = runs;
    this.dismissal = out;
    this.ball.live = false;

    if (out) {
      this.wickets += 1;
      this.umpireSignal = 1;
      const title =
        out === "bowled"
          ? "BOWLED!"
          : out === "caught"
            ? "CAUGHT!"
            : out === "caught_behind"
              ? "CAUGHT BEHIND!"
              : out === "lbw"
                ? "LBW!"
                : out === "stumped"
                  ? "STUMPED!"
                  : "RUN OUT!";
      const detail =
        out === "caught_behind"
          ? "Edge and the keeper takes a sharp catch"
          : out === "caught"
            ? "Straight down the throat of a fielder"
            : out === "lbw"
              ? "Trapped in front by a straight ball"
              : out === "stumped"
                ? "Beaten in the flight, the keeper does the rest"
                : out === "run_out"
                  ? "Direct hit, the batsman was short of the crease"
                  : "Timber! The stumps are shattered";
      this.result = { title, detail, kind: "wicket" };
      this.pushComment(`${title} ${this.ballType.label}!`);
    } else {
      this.score += runs;
      this.result = {
        title:
          runs === 0
            ? "DOT BALL"
            : runs === 4
              ? "FOUR!"
              : runs === 6
                ? "SIX!"
                : `${runs} RUN${runs > 1 ? "S" : ""}`,
        detail:
          runs === 4
            ? "The fielder had no chance, the ball beat them to the rope"
            : runs === 6
              ? "Clean strike, sailed over the rope for six"
              : runs === 0
                ? "Straight to the fielder, no run"
                : "They hustle through for the runs",
        kind: runs >= 4 ? "run" : "none",
      };
      this.pushComment(runs === 0 ? "No run from that one" : `${runs} run${runs > 1 ? "s" : ""} off the ball`);
    }

    this.balls += 1;
    this.overBalls.push({ runs, wicket: !!out, label: out ? "W" : String(runs) });
    if (this.overBalls.length > 6) this.overBalls.shift();
    this.emit();
  }

  private pushComment(text: string) {
    this.commentary.unshift(text);
    if (this.commentary.length > 6) this.commentary.pop();
  }

  /** Works out the final verdict from the player's point of view. */
  private setMatchResult() {
    const first = (this.target ?? this.score + 1) - 1; // first innings total
    const userChasing = this.battingSide === "user";
    const tie = this.score === first;
    const chaseDone = this.score > first; // reached the target
    const userWon = !tie && userChasing === chaseDone;
    const wktsLeft = Math.max(0, this.maxWickets - this.wickets);
    const shortBy = first - this.score;
    if (tie) {
      this.result = {
        title: "MATCH TIED!",
        detail: `Scores level — both teams finished on ${first}`,
        kind: "tie",
      };
    } else if (userWon) {
      this.result = {
        title: "YOU WIN!",
        detail: userChasing
          ? `You chased the target of ${this.target} with ${wktsLeft} wicket${wktsLeft === 1 ? "" : "s"} in hand`
          : `Defended ${first} — the opponents fell ${shortBy} run${shortBy === 1 ? "" : "s"} short`,
        kind: "win",
      };
    } else {
      this.result = {
        title: "YOU LOSE!",
        detail: userChasing
          ? `You fell ${shortBy} run${shortBy === 1 ? "" : "s"} short of the target of ${this.target}`
          : `The opponents chased the target of ${this.target} with ${wktsLeft} wicket${wktsLeft === 1 ? "" : "s"} in hand`,
        kind: "loss",
      };
    }
  }

  private advance() {
    if (this.phase === "result") {
      const overDone = this.balls % 6 === 0;
      const inningsDone = this.balls >= this.totalBallsPerInnings || this.wickets >= this.maxWickets;
      // target reached mid-chase (works for both innings-two sides)
      if (this.target !== null && this.score >= this.target) {
        this.phase = "matchend";
        this.setMatchResult();
        this.emit();
        return;
      }
      if (inningsDone) {
        this.phase = "inningsend";
        this.phaseTimer = 2.8;
        this.emit();
        return;
      }
      if (overDone) {
        this.phase = "overend";
        this.phaseTimer = 1.9;
        this.emit();
        return;
      }
      this.phase = "idle";
      this.phaseTimer = 1;
      this.emit();
      return;
    }
    if (this.phase === "overend") {
      this.overBalls = [];
      this.phase = "idle";
      this.phaseTimer = 0.8;
      this.emit();
      return;
    }
    if (this.phase === "inningsend") {
      if (this.innings === 1) {
        this.target = this.score + 1;
        this.innings = 2;
        this.battingSide = this.userBatsFirst ? "ai" : "user";
        this.score = 0;
        this.wickets = 0;
        this.balls = 0;
        this.overBalls = [];
        this.needsBowl = this.battingSide === "ai";
        this.phase = "idle";
        this.phaseTimer = 1.2;
        this.message = this.needsBowl
          ? "Your turn to bowl. Pick a delivery and bowl."
          : "You are chasing the target. Time your shots.";
        this.emit();
        return;
      }
      this.phase = "matchend";
      this.setMatchResult();
      this.emit();
      return;
    }
    this.emit();
  }

  private spawnDust(x: number, z: number) {
    const n = this.quality === "pc" ? 16 : 5;
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x: x + (this.rng() - 0.5) * 0.5,
        y: 0.1,
        z: z + (this.rng() - 0.5) * 0.4,
        vx: (this.rng() - 0.5) * 3,
        vy: this.rng() * 2.2,
        life: 0.5 + this.rng() * 0.4,
      });
    }
  }

  private updateParticles(dt: number) {
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy -= 4 * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  // ------------------------------------------------------------------
  // HUD
  // ------------------------------------------------------------------

  getHud(): HudState {
    const shotMeter: ShotMeter | null =
      this.phase === "travel"
        ? (() => {
            const T = Math.max(this.idealContact, 0.2);
            const p = Math.min(this.deliveryTime / T, 1.2);
            const good = 0.19 / T;
            const perfect = 0.06 / T;
            const centre = 1 - 0.12 / T;
            return {
              progress: p,
              goodFrom: Math.max(0, centre - good),
              goodTo: Math.min(1, centre + good),
              perfectFrom: Math.max(0, centre - perfect),
              perfectTo: Math.min(1, centre + perfect),
              done: this.contactDone,
            };
          })()
        : null;

    let runMeter: RunMeter | null = null;
    if (this.phase === "play" && !this.boundaryHit && !this.leaveBall) {
      const cycleStart = this.hitClock + REACTION + this.runIndex * DASH;
      const raw = ((this.clock - cycleStart + GREEN) % DASH + DASH) % DASH;
      const progress = raw / DASH;
      runMeter = {
        progress,
        safe: this.runIndex < this.estimateCap(),
        index: this.runIndex,
      };
    }

    return {
      mode: this.mode,
      quality: this.quality,
      phase: this.phase,
      innings: this.innings,
      battingSide: this.battingSide,
      score: this.score,
      wickets: this.wickets,
      balls: this.balls,
      target: this.target,
      overBalls: this.overBalls,
      result: this.result,
      commentary: this.commentary,
      shotMeter,
      runMeter,
      ballLabel: `${this.ballType.label} • ${this.length} • ${this.line}`,
      assist: this.assist,
      fieldPreset: this.fieldPreset,
      message: this.message,
      needsBowl: this.needsBowl,
      overText: this.overText,
      userBatsFirst: this.userBatsFirst,
    };
  }
}
