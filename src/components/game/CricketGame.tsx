"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BALL_TYPES,
  CricketGame,
  FIELD_PRESETS,
  type Direction,
  type HudState,
  type Length,
  type Line,
  type MatchMode,
  type Quality,
  type ShotType,
} from "@/lib/cricket/game";
import { renderScene, resetCamera } from "./render";

type QualityPref = "auto" | "pc" | "mobile";

const MODES: { id: MatchMode; label: string; sub: string }[] = [
  { id: "super", label: "Super Over", sub: "1 over (6 balls)" },
  { id: "two", label: "2 Overs", sub: "12 balls a side" },
  { id: "five", label: "5 Overs", sub: "30 balls a side" },
];

const SHOTS: { id: ShotType; label: string; hint: string; key: string }[] = [
  { id: "defensive", label: "Defence", hint: "Block it, safe runs", key: "1" },
  { id: "drive", label: "Drive", hint: "Power through the covers", key: "2" },
  { id: "loft", label: "Loft", hint: "Big hit, can be caught", key: "3" },
];

const DIRS: { id: Direction; label: string; key: string }[] = [
  { id: "left", label: "Left", key: "←" },
  { id: "front", label: "Straight", key: "↑" },
  { id: "right", label: "Right", key: "→" },
];

export default function CricketGameUI() {
  const gameRef = useRef<CricketGame | null>(null);
  if (!gameRef.current) gameRef.current = new CricketGame();
  const game = gameRef.current;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [hud, setHud] = useState<HudState>(() => game.getHud());
  const [screen, setScreen] = useState<"menu" | "game" | "end">("menu");
  const [mode, setMode] = useState<MatchMode>("super");
  const [batFirst, setBatFirst] = useState(true);
  const [qualityPref, setQualityPref] = useState<QualityPref>("auto");
  const [isMobile, setIsMobile] = useState(false);
  const [quality, setQuality] = useState<Quality>("pc");
  const [shot, setShot] = useState<ShotType>("drive");
  const [direction, setDirection] = useState<Direction>("front");
  const [delivery, setDelivery] = useState("fast");
  const [length, setLength] = useState<Length>("good");
  const [line, setLine] = useState<Line>("off");
  const [power, setPower] = useState(0.5);
  const [powerActive, setPowerActive] = useState(false);
  const [flash, setFlash] = useState<{ text: string; kind: string } | null>(null);
  const powerRef = useRef(0.5);
  const lastHud = useRef(0);

  // ---- device + quality detection -------------------------------------
  useEffect(() => {
    const detect = () => {
      const touch = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
      const small = window.innerWidth < 820;
      const mobile = touch && small;
      setIsMobile(mobile);
      const q: Quality =
        qualityPref === "auto" ? (mobile ? "mobile" : "pc") : qualityPref;
      setQuality(q);
      game.quality = q;
    };
    detect();
    window.addEventListener("resize", detect);
    return () => window.removeEventListener("resize", detect);
  }, [qualityPref, game]);

  // ---- canvas loop -----------------------------------------------------
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let last = performance.now();

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, quality === "pc" ? 2 : 1.4);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      game.update(dt);

      if (powerActive) {
        powerRef.current = (powerRef.current + dt * 1.35) % 1;
        setPower(powerRef.current);
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.scale(w / wrap.clientWidth || 1, h / wrap.clientHeight || 1);
      renderScene(ctx, wrap.clientWidth, wrap.clientHeight, game, quality);
      ctx.restore();

      if (now - lastHud.current > 70) {
        lastHud.current = now;
        setHud(game.getHud());
      }
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [game, quality, powerActive]);

  // ---- actions ---------------------------------------------------------
  const doShot = useCallback(
    (dirOverride?: Direction) => {
      const g = game;
      if (g.phase !== "travel") return;
      const dir = dirOverride ?? direction;
      g.shot = shot;
      g.direction = dir;
      if (dirOverride && dirOverride !== direction) setDirection(dirOverride);
      const err = g.pressShot();
      if (err === null) return;
      const e = err + 0.12;
      if (e < -0.06) setFlash({ text: "EARLY", kind: "bad" });
      else if (e > 0.06) setFlash({ text: "LATE", kind: "bad" });
      else setFlash({ text: "PERFECT", kind: "good" });
      window.setTimeout(() => setFlash(null), 700);
    },
    [game, shot, direction],
  );

  const doRun = useCallback(() => {
    game.tapRun();
  }, [game]);

  // ---- touch / swipe controls (mobile) ---------------------------------
  const swipeStart = useRef<{ x: number; y: number } | null>(null);

  const onPointerDown = (e: React.PointerEvent) => {
    swipeStart.current = { x: e.clientX, y: e.clientY };
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const s = swipeStart.current;
    swipeStart.current = null;
    if (!s || screen !== "game") return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    const dist = Math.hypot(dx, dy);

    if (dist < 22) {
      if (game.phase === "travel") doShot();
      else if (game.phase === "play") doRun();
      return;
    }

    const vertical = Math.abs(dy) > Math.abs(dx);
    if (vertical && dy < 0) {
      // swipe up: hit the ball (or call for a run)
      if (game.phase === "travel") {
        doShot(dx < -34 ? "left" : dx > 34 ? "right" : "front");
      } else if (game.phase === "play") doRun();
    } else if (!vertical && Math.abs(dx) > 40 && game.phase === "travel") {
      // swipe sideways: place the shot to that side
      doShot(dx > 0 ? "right" : "left");
    }
  };

  // ---- keyboard controls (PC) ------------------------------------------
  const doBowlRef = useRef<() => void>(() => {});

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (screen !== "game") return;
      const k = e.key.toLowerCase();
      const userBatting = hud.battingSide === "user";

      if (e.code === "Space") {
        e.preventDefault();
        if (game.phase === "travel") doShot();
        else if (game.phase === "play") doRun();
        return;
      }
      if (e.code === "KeyR") {
        doRun();
        return;
      }

      if (userBatting) {
        if (k === "1") setShot("defensive");
        else if (k === "2") setShot("drive");
        else if (k === "3") setShot("loft");
        else if (e.code === "ArrowLeft" || k === "a") {
          e.preventDefault();
          setDirection("left");
        } else if (e.code === "ArrowRight" || k === "d") {
          e.preventDefault();
          setDirection("right");
        } else if (e.code === "ArrowUp" || k === "w") {
          e.preventDefault();
          setDirection("front");
        }
        return;
      }

      // bowling keys
      const digit = Number(k);
      if (digit >= 1 && digit <= BALL_TYPES.length) {
        setDelivery(BALL_TYPES[digit - 1].id);
        return;
      }
      if (k === "q") setLength("short");
      else if (k === "w") setLength("good");
      else if (k === "e") setLength("full");
      else if (k === "a") setLine("off");
      else if (k === "s") setLine("middle");
      else if (k === "d") setLine("leg");
      else if (e.code === "Enter") {
        e.preventDefault();
        doBowlRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [game, hud.battingSide, screen, doShot, doRun]);

  const start = () => {
    game.mode = mode;
    game.quality = quality;
    game.startMatch(batFirst);
    resetCamera();
    setScreen("game");
  };

  const restart = () => {
    setScreen("menu");
  };

  const doBowl = () => {
    if (powerActive) {
      const err = (powerRef.current - 0.5) * 1.6;
      setPowerActive(false);
      game.bowl(delivery, length, line, err);
      setFlash({
        text: err > 0.25 ? "TOO WIDE" : err < -0.25 ? "TOO STRAIGHT" : "GOOD DELIVERY",
        kind: Math.abs(err) < 0.25 ? "good" : "bad",
      });
      window.setTimeout(() => setFlash(null), 900);
    } else {
      powerRef.current = 0;
      setPowerActive(true);
    }
  };

  doBowlRef.current = doBowl;

  const batting = hud.battingSide === "user";
  const canBat = screen === "game" && batting;
  const canBowl = screen === "game" && !batting && hud.needsBowl;
  const runRate =
    hud.balls > 0 ? ((hud.score / hud.balls) * 6).toFixed(2) : "0.00";

  const overBalls = useMemo(() => hud.overBalls, [hud.overBalls]);

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#071018] text-white">
      {/* ---------------- top bar ---------------- */}
      <header className="z-20 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-white/10 bg-[#0b1622] px-3 py-2 shadow-lg">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 text-sm font-black text-emerald-950">
            🏏
          </div>
          <div className="leading-none">
            <div className="text-[11px] font-semibold uppercase tracking-widest text-emerald-400">
              {screen === "menu" ? "Browser Cricket" : `Innings ${hud.innings}`}
            </div>
            <div className="text-[10px] text-slate-400">
              {MODES.find((m) => m.id === hud.mode)?.label}
              {hud.target !== null && screen === "game" ? ` • Target ${hud.target}` : ""}
            </div>
          </div>
        </div>

        {screen !== "menu" && (
          <div className="flex items-center gap-3 rounded-lg bg-white/5 px-3 py-1.5">
            <div className="text-center">
              <div className="text-[9px] uppercase tracking-wider text-slate-400">Score</div>
              <div className="text-xl font-black tabular-nums text-emerald-300">
                {hud.score}
                <span className="text-sm text-slate-400">/{hud.wickets}</span>
              </div>
            </div>
            <div className="h-8 w-px bg-white/10" />
            <div className="text-center">
              <div className="text-[9px] uppercase tracking-wider text-slate-400">Overs</div>
              <div className="text-xl font-black tabular-nums">{hud.overText}</div>
            </div>
            <div className="h-8 w-px bg-white/10" />
            <div className="text-center">
              <div className="text-[9px] uppercase tracking-wider text-slate-400">RR</div>
              <div className="text-xl font-black tabular-nums">{runRate}</div>
            </div>
          </div>
        )}

        <div className="ml-auto flex items-center gap-2">
          <div className="flex overflow-hidden rounded-lg border border-white/10">
            {(["auto", "pc", "mobile"] as QualityPref[]).map((q) => (
              <button
                key={q}
                onClick={() => setQualityPref(q)}
                className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition ${
                  qualityPref === q
                    ? "bg-emerald-500 text-emerald-950"
                    : "bg-white/5 text-slate-300 hover:bg-white/10"
                }`}
              >
                {q}
              </button>
            ))}
          </div>
          {screen === "game" && (
            <button
              onClick={() => {
                game.assist = !game.assist;
                setHud(game.getHud());
              }}
              className={`rounded-lg border border-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                game.assist ? "bg-sky-500/20 text-sky-200" : "bg-white/5 text-slate-400"
              }`}
            >
              Auto run {game.assist ? "on" : "off"}
            </button>
          )}
        </div>
      </header>

      {/* ---------------- pitch ---------------- */}
      <main className="relative min-h-0 flex-1">
        <div
          ref={wrapRef}
          className="absolute inset-0 touch-none"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            swipeStart.current = null;
          }}
        >
          <canvas ref={canvasRef} className="block h-full w-full" />
        </div>

        {/* over strip */}
        {screen === "game" && (
          <div className="pointer-events-none absolute left-1/2 top-2 flex -translate-x-1/2 gap-1.5">
            {Array.from({ length: 6 }).map((_, i) => {
              const b = overBalls[i];
              const isW = b?.wicket;
              return (
                <div
                  key={i}
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-black shadow-lg transition ${
                    isW
                      ? "bg-rose-500 text-white"
                      : b
                        ? "bg-white text-slate-900"
                        : "bg-black/45 text-white/50"
                  }`}
                >
                  {b ? b.label : i + 1}
                </div>
              );
            })}
          </div>
        )}

        {/* timing feedback */}
        {flash && (
          <div
            className={`pointer-events-none absolute left-1/2 top-16 -translate-x-1/2 text-3xl font-black tracking-widest drop-shadow-lg ${
              flash.kind === "good" ? "text-emerald-300" : "text-rose-400"
            }`}
          >
            {flash.text}
          </div>
        )}

        {/* result banner */}
        {screen === "game" && hud.phase === "result" && hud.result && (
          <div className="pointer-events-none absolute left-1/2 top-16 w-[min(92%,340px)] -translate-x-1/2 rounded-xl border border-white/15 bg-black/70 px-3 py-2 text-center backdrop-blur">
            <div
              className={`text-xl font-black tracking-wider ${
                hud.result.kind === "wicket"
                  ? "text-rose-400"
                  : hud.result.kind === "run"
                    ? "text-emerald-300"
                    : "text-slate-100"
              }`}
            >
              {hud.result.title}
            </div>
            <div className="mt-0.5 text-[11px] leading-tight text-slate-300">{hud.result.detail}</div>
          </div>
        )}

        {/* side panel (desktop) */}
        {screen === "game" && !isMobile && (
          <aside className="absolute right-3 top-3 hidden w-56 flex-col gap-3 lg:flex">
            <div className="rounded-xl border border-white/10 bg-black/45 p-3 backdrop-blur">
              <div className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Commentary
              </div>
              <ul className="space-y-1.5 text-[11px] leading-snug text-slate-300">
                {hud.commentary.length === 0 && <li className="text-slate-500">Play begins...</li>}
                {hud.commentary.map((c, i) => (
                  <li key={i} className={i === 0 ? "text-emerald-200" : ""}>
                    {c}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/45 p-3 backdrop-blur">
              <div className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Field
              </div>
              <div className="flex flex-col gap-1">
                {FIELD_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    disabled={batting}
                    onClick={() => {
                      game.setFieldPreset(p.id);
                      setHud(game.getHud());
                    }}
                    className={`rounded-md px-2 py-1.5 text-left text-[11px] font-semibold transition disabled:opacity-40 ${
                      hud.fieldPreset === p.id
                        ? "bg-emerald-500 text-emerald-950"
                        : "bg-white/5 text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[10px] leading-snug text-slate-400">
                {batting ? "The captain sets the field." : "Choose how you spread them out."}
              </p>
            </div>
          </aside>
        )}
      </main>

      {/* ---------------- controls ---------------- */}
      {screen === "game" && (
        <footer className="z-20 border-t border-white/10 bg-[#0b1622] px-3 py-2 sm:py-2.5">
          {/* shot timing meter */}
          {hud.shotMeter && (
            <div className="mx-auto mb-2 w-full max-w-xl">
              <div className="relative h-7 overflow-hidden rounded-lg border border-white/15 bg-black/50 sm:h-8">
                <div
                  className="absolute inset-y-0 bg-emerald-500/25"
                  style={{
                    left: `${hud.shotMeter.goodFrom * 100}%`,
                    width: `${Math.max(0, (hud.shotMeter.goodTo - hud.shotMeter.goodFrom) * 100)}%`,
                  }}
                />
                <div
                  className="absolute inset-y-0 bg-emerald-400/45"
                  style={{
                    left: `${hud.shotMeter.perfectFrom * 100}%`,
                    width: `${Math.max(0, (hud.shotMeter.perfectTo - hud.shotMeter.perfectFrom) * 100)}%`,
                  }}
                />
                <div
                  className="absolute inset-y-0 w-1.5 bg-white shadow-[0_0_10px_2px_rgba(255,255,255,0.6)]"
                  style={{ left: `${Math.min(hud.shotMeter.progress, 1) * 100}%` }}
                />
                <div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold uppercase tracking-widest text-white/80">
                  {hud.shotMeter.done ? "shot played" : "time your shot"}
                </div>
              </div>
            </div>
          )}

          {/* run meter */}
          {hud.runMeter && (
            <div className="mx-auto mb-2 w-full max-w-xl">
              <div className="relative h-6 overflow-hidden rounded-lg border border-white/15 bg-black/50 sm:h-7">
                <div
                  className={`absolute inset-y-0 ${hud.runMeter.safe ? "bg-emerald-500/25" : "bg-rose-500/25"}`}
                  style={{ left: "0%", width: "39%" }}
                />
                <div
                  className="absolute inset-y-0 w-1.5 bg-white shadow-[0_0_10px_2px_rgba(255,255,255,0.6)]"
                  style={{ left: `${Math.min(hud.runMeter.progress, 1) * 100}%` }}
                />
                <div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold uppercase tracking-widest text-white/80">
                  {hud.runMeter.safe ? "run! (space)" : "risky run!"}
                </div>
              </div>
            </div>
          )}

          {canBat && (
            <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-2">
              <div className="flex gap-1 rounded-xl bg-white/5 p-1">
                {SHOTS.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setShot(s.id)}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition sm:px-3 sm:py-2 sm:text-xs ${
                      shot === s.id ? "bg-emerald-500 text-emerald-950" : "text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    {s.label}
                    {!isMobile && (
                      <span className="ml-1 opacity-60">{s.key}</span>
                    )}
                  </button>
                ))}
              </div>
              {!isMobile && (
                <div className="flex gap-1 rounded-xl bg-white/5 p-1">
                  {DIRS.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => setDirection(d.id)}
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition sm:px-3 sm:py-2 sm:text-xs ${
                        direction === d.id ? "bg-sky-500 text-sky-950" : "text-slate-300 hover:bg-white/10"
                      }`}
                    >
                      {d.label}
                      <span className="ml-1 opacity-60">{d.key}</span>
                    </button>
                  ))}
                </div>
              )}
              {!isMobile && (
                <button
                  onClick={() => doShot()}
                  disabled={hud.phase !== "travel"}
                  className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-black uppercase tracking-wider text-amber-950 shadow-lg transition active:scale-95 disabled:opacity-40 sm:px-6 sm:py-3 sm:text-sm"
                >
                  Play shot
                  <span className="ml-1 opacity-70">Space</span>
                </button>
              )}
              <button
                onClick={doRun}
                disabled={hud.phase !== "play"}
                className="rounded-xl bg-rose-500 px-4 py-2 text-xs font-black uppercase tracking-wider text-white shadow-lg transition active:scale-95 disabled:opacity-40 sm:px-5 sm:py-3 sm:text-sm"
              >
                Run
                {!isMobile && <span className="ml-1 opacity-70">R</span>}
              </button>
              <div className="w-full text-center text-[10px] text-slate-400">
                {isMobile ? (
                  <>
                    Swipe <span className="font-semibold text-emerald-300">up</span> on the
                    field to hit • swipe{" "}
                    <span className="font-semibold text-emerald-300">left/right</span> to aim •
                    tap <span className="font-semibold text-emerald-300">RUN</span> to run
                  </>
                ) : (
                  <>
                    <span className="font-semibold text-emerald-300">1/2/3</span> shot •{" "}
                    <span className="font-semibold text-emerald-300">← ↑ →</span> aim •{" "}
                    <span className="font-semibold text-emerald-300">Space</span> hit •{" "}
                    <span className="font-semibold text-emerald-300">R</span> run
                  </>
                )}
              </div>
              {isMobile && (
                <div className="w-full text-center text-[10px] text-slate-500">
                  Aiming:{" "}
                  <span className="font-semibold text-sky-300">
                    {DIRS.find((d) => d.id === direction)?.label}
                  </span>{" "}
                  — swipe left or right while hitting to change it
                </div>
              )}
              <div className="w-full text-center text-[10px] text-slate-500">
                Field set by the captain:{" "}
                <span className="font-semibold text-violet-300">
                  {FIELD_PRESETS.find((p) => p.id === hud.fieldPreset)?.label}
                </span>
              </div>
            </div>
          )}

          {canBowl && (
            <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-2">
              <select
                value={delivery}
                onChange={(e) => setDelivery(e.target.value)}
                className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold text-white"
              >
                {BALL_TYPES.map((b, i) => (
                  <option key={b.id} value={b.id} className="bg-[#0b1622]">
                    {b.label}
                    {!isMobile ? ` (${i + 1})` : ""}
                  </option>
                ))}
              </select>
              <div className="flex gap-1 rounded-xl bg-white/5 p-1">
                {(["short", "good", "full"] as Length[]).map((l, i) => (
                  <button
                    key={l}
                    onClick={() => setLength(l)}
                    className={`rounded-lg px-3 py-2 text-xs font-bold capitalize transition ${
                      length === l ? "bg-emerald-500 text-emerald-950" : "text-slate-300"
                    }`}
                  >
                    {l}
                    {!isMobile && <span className="ml-1 opacity-60">{["Q", "W", "E"][i]}</span>}
                  </button>
                ))}
              </div>
              <div className="flex gap-1 rounded-xl bg-white/5 p-1">
                {(["off", "middle", "leg"] as Line[]).map((l, i) => (
                  <button
                    key={l}
                    onClick={() => setLine(l)}
                    className={`rounded-lg px-3 py-2 text-xs font-bold capitalize transition ${
                      line === l ? "bg-sky-500 text-sky-950" : "text-slate-300"
                    }`}
                  >
                    {l}
                    {!isMobile && <span className="ml-1 opacity-60">{["A", "S", "D"][i]}</span>}
                  </button>
                ))}
              </div>
              <div className="flex gap-1 rounded-xl bg-white/5 p-1">
                {FIELD_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      game.setFieldPreset(p.id);
                      setHud(game.getHud());
                    }}
                    className={`rounded-lg px-2.5 py-2 text-xs font-bold transition ${
                      hud.fieldPreset === p.id
                        ? "bg-violet-500 text-white"
                        : "text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="relative h-9 w-40 overflow-hidden rounded-xl border border-white/15 bg-black/60">
                <div className="absolute inset-y-0 left-[35%] w-[30%] bg-emerald-400/35" />
                <div
                  className="absolute inset-y-0 w-1.5 bg-white"
                  style={{ left: `${power * 100}%` }}
                />
                <div className="absolute inset-0 flex items-center justify-center text-[9px] font-bold uppercase tracking-widest text-white/70">
                  accuracy
                </div>
              </div>
              <button
                onClick={doBowl}
                className="rounded-xl bg-amber-400 px-6 py-3 text-sm font-black uppercase tracking-wider text-amber-950 shadow-lg transition active:scale-95"
              >
                {powerActive ? "Release" : "Bowl"}
                {!isMobile && <span className="ml-1 opacity-70">⏎</span>}
              </button>
              <div className="w-full text-center text-[10px] text-slate-400">
                {isMobile ? (
                  <>
                    Tap <span className="font-semibold text-emerald-300">Bowl</span>, wait for
                    the accuracy meter, tap{" "}
                    <span className="font-semibold text-emerald-300">Release</span> in the green
                  </>
                ) : (
                  <>
                    <span className="font-semibold text-emerald-300">1–9</span> ball type •{" "}
                    <span className="font-semibold text-emerald-300">Q W E</span> length •{" "}
                    <span className="font-semibold text-emerald-300">A S D</span> line •{" "}
                    <span className="font-semibold text-emerald-300">Enter</span> bowl/release
                  </>
                )}
              </div>
            </div>
          )}

          {!canBat && !canBowl && (
            <div className="mx-auto max-w-xl text-center text-xs text-slate-400">
              {hud.phase === "runup" && "The bowler is running in..."}
              {hud.phase === "travel" && "Here comes the ball!"}
              {hud.phase === "play" && "Ball in play"}
              {hud.phase === "idle" && hud.message}
              {hud.phase === "result" && "..."}
            </div>
          )}
        </footer>
      )}

      {/* ---------------- menu ---------------- */}
      {screen === "menu" && (
        <div className="absolute inset-0 z-30 flex items-center justify-center overflow-y-auto bg-gradient-to-b from-[#071018]/95 via-[#071018]/85 to-[#071018] p-4">
          <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0b1622]/95 p-5 shadow-2xl">
            <div className="mb-1 text-[11px] font-bold uppercase tracking-[0.3em] text-emerald-400">
              Browser Cricket
            </div>
            <h1 className="mb-1 text-3xl font-black tracking-tight">Cricket 26</h1>
            <p className="mb-4 text-xs leading-relaxed text-slate-400">
              Time the shot, place the ball in the gaps and run hard. Fielders chase it down,
              catch it, or throw it back in time to run you out.
            </p>

            <div className="mb-4">
              <div className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Match format
              </div>
              <div className="grid grid-cols-3 gap-2">
                {MODES.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setMode(m.id)}
                    className={`rounded-xl border px-2 py-3 text-center transition ${
                      mode === m.id
                        ? "border-emerald-400 bg-emerald-500/15 text-emerald-300"
                        : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    <div className="text-xs font-black uppercase tracking-wide">{m.label}</div>
                    <div className="mt-0.5 text-[10px] text-slate-400">{m.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <div className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                You
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setBatFirst(true)}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                    batFirst
                      ? "border-emerald-400 bg-emerald-500/15 text-emerald-300"
                      : "border-white/10 bg-white/5 text-slate-300"
                  }`}
                >
                  Bat first
                </button>
                <button
                  onClick={() => setBatFirst(false)}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                    !batFirst
                      ? "border-emerald-400 bg-emerald-500/15 text-emerald-300"
                      : "border-white/10 bg-white/5 text-slate-300"
                  }`}
                >
                  Bowl first
                </button>
              </div>
            </div>

            <div className="mb-5">
              <div className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Graphics
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(["auto", "pc", "mobile"] as QualityPref[]).map((q) => (
                  <button
                    key={q}
                    onClick={() => setQualityPref(q)}
                    className={`rounded-xl border px-2 py-2.5 text-xs font-bold uppercase transition ${
                      qualityPref === q
                        ? "border-sky-400 bg-sky-500/15 text-sky-300"
                        : "border-white/10 bg-white/5 text-slate-300"
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[10px] leading-snug text-slate-500">
                PC mode adds crowd, grass detail, shadows, ball trails and a higher resolution.
                Mobile mode keeps it light for phones.
              </p>
            </div>

            <div className="mb-5">
              <div className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Controls
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    Keyboard — PC
                  </div>
                  <ul className="space-y-1 text-[11px] leading-snug text-slate-300">
                    <li>
                      <span className="font-semibold text-white">Space</span> — play the shot
                    </li>
                    <li>
                      <span className="font-semibold text-white">R</span> — call for a run
                    </li>
                    <li>
                      <span className="font-semibold text-white">1 / 2 / 3</span> — defence,
                      drive, loft
                    </li>
                    <li>
                      <span className="font-semibold text-white">← ↑ →</span> — aim left,
                      straight, right
                    </li>
                    <li>
                      <span className="font-semibold text-white">1–9 / Q W E / A S D / Enter</span>{" "}
                      — ball, length, line, bowl
                    </li>
                  </ul>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                    Touch — Mobile
                  </div>
                  <ul className="space-y-1 text-[11px] leading-snug text-slate-300">
                    <li>
                      <span className="font-semibold text-white">Swipe up</span> — play the shot
                    </li>
                    <li>
                      <span className="font-semibold text-white">Swipe left / right</span> — aim
                      the shot
                    </li>
                    <li>
                      <span className="font-semibold text-white">Tap</span> the field — quick shot
                    </li>
                    <li>
                      <span className="font-semibold text-white">RUN</span> button — run between
                      the wickets
                    </li>
                    <li>
                      <span className="font-semibold text-white">Buttons</span> — shot type,
                      delivery, length, line and field
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            <button
              onClick={start}
              className="w-full rounded-xl bg-emerald-500 py-3.5 text-sm font-black uppercase tracking-widest text-emerald-950 shadow-lg transition active:scale-[0.98]"
            >
              Play
            </button>
          </div>
        </div>
      )}

      {/* ---------------- match end ---------------- */}
      {screen === "game" && hud.phase === "matchend" && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#0b1622] p-6 text-center shadow-2xl">
            <div
              className={`text-[11px] font-bold uppercase tracking-[0.3em] ${
                hud.result?.kind === "win"
                  ? "text-emerald-400"
                  : hud.result?.kind === "loss"
                    ? "text-rose-400"
                    : hud.result?.kind === "tie"
                      ? "text-amber-400"
                      : "text-slate-400"
              }`}
            >
              {hud.result?.kind === "win"
                ? "Victory"
                : hud.result?.kind === "loss"
                  ? "Defeat"
                  : hud.result?.kind === "tie"
                    ? "Tie"
                    : "Match complete"}
            </div>
            <h2
              className={`mt-2 text-3xl font-black ${
                hud.result?.kind === "win"
                  ? "text-emerald-300"
                  : hud.result?.kind === "loss"
                    ? "text-rose-300"
                    : hud.result?.kind === "tie"
                      ? "text-amber-300"
                      : "text-white"
              }`}
            >
              {hud.result?.title ?? "Match over"}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {hud.result?.detail ?? "Thanks for playing."}
            </p>
            <div className="mt-4 rounded-xl bg-white/5 p-3 text-xs text-slate-300">
              {hud.userBatsFirst ? "Your first innings" : "Chasing innings"} finished.{" "}
              {hud.target !== null ? `Target was ${hud.target}.` : ""}
            </div>
            <button
              onClick={restart}
              className="mt-4 w-full rounded-xl bg-emerald-500 py-3 text-sm font-black uppercase tracking-widest text-emerald-950"
            >
              Play again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
