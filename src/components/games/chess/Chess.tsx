"use client";

/**
 * Avianaa Chess: play against Robo, a friendly computer, on a wooden board.
 * Tap or drag a piece (or use the arrow keys and Enter); legal moves show as dots, and a coach explains what happened.
 * Three levels: Robo Rookie (easy, for beginners: Robo makes mistakes and the board marks safe and risky moves),
 * Robo Knight (medium) and Robo Master (hard). If a move isn't allowed, the coach says why.
 */
import "./chess.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  attacked, clone, colorOf, fromFen, inCheck, kindOf, kingSquare, legalMoves, makeMove, NAME, other, POINTS, positionKey, result, san, sqName, START_FEN, uci,
  type Color, type Kind, type Move, type Piece, type Position, type Result,
} from "@/lib/chess/engine";
import { hint as hintSync, think, type Level } from "@/lib/chess/ai";
import { checkers, explainMove, explainStuck, HOW, risky, threatened } from "@/lib/chess/explain";
import { Confetti, useCelebrate } from "../kit";
import { PieceSvg } from "./Pieces";
import { track } from "@/lib/analytics";

const STORE = "avianaa-chess-v1";
const LEVELS: { id: Level; name: string; robo: string; about: string }[] = [
  { id: "easy", name: "Easy", robo: "Robo Rookie", about: "For beginners: Robo makes mistakes, and the board shows safe moves, risky moves and pieces in danger." },
  { id: "medium", name: "Medium", robo: "Robo Knight", about: "Thinks a couple of moves ahead." },
  { id: "hard", name: "Hard", robo: "Robo Master", about: "Thinks deep. Can you beat it?" },
];
const PROMOS: Kind[] = ["q", "r", "b", "n"];
type Tally = { w: number; d: number; l: number };
interface Saved {
  moves: string[];
  you: Color;
  level: Level;
  sound: boolean;
  stats: Record<Level, Tally>;
}
const blankStats = (): Record<Level, Tally> => ({ easy: { w: 0, d: 0, l: 0 }, medium: { w: 0, d: 0, l: 0 }, hard: { w: 0, d: 0, l: 0 } });

function load(): Saved {
  const base: Saved = { moves: [], you: "w", level: "easy", sound: true, stats: blankStats() };
  try {
    const s = JSON.parse(localStorage.getItem(STORE) ?? "null");
    if (s && Array.isArray(s.moves)) return { ...base, ...s, stats: { ...blankStats(), ...s.stats } };
  } catch {
    /* storage blocked or old data */
  }
  return base;
}

interface Played {
  move: Move;
  san: string;
}
/** Replays saved moves from the start (stops at the first one that isn't legal). */
function replay(ids: string[]) {
  const pos = fromFen(START_FEN);
  const played: Played[] = [];
  const keys = [positionKey(pos)];
  for (const id of ids) {
    const legal = legalMoves(pos);
    const m = legal.find((x) => uci(x) === id);
    if (!m) break;
    played.push({ move: m, san: san(pos, m, legal) });
    makeMove(pos, m);
    keys.push(positionKey(pos));
  }
  return { pos, played, keys };
}

const pieceName = (p: Piece) => `${colorOf(p) === "w" ? "white" : "black"} ${NAME[kindOf(p)]}`;

/** Your piece in the most danger (attacked and not safely defended), if any. */
function danger(pos: Position, you: Color): { sq: number; kind: Kind } | null {
  const p = clone(pos);
  p.turn = other(you);
  p.ep = -1;
  const caps = legalMoves(p, true);
  let worst: { sq: number; kind: Kind } | null = null;
  for (let sq = 0; sq < 64; sq++) {
    const x = pos.board[sq];
    if (!x || colorOf(x) !== you || kindOf(x) === "k") continue;
    const hits = caps.filter((m) => m.to === sq);
    if (!hits.length) continue;
    const cheapest = Math.min(...hits.map((m) => POINTS[kindOf(m.piece)] || 100));
    const defended = attacked(pos, sq, you);
    if (!defended || cheapest < POINTS[kindOf(x)]) if (!worst || POINTS[kindOf(x)] > POINTS[worst.kind]) worst = { sq, kind: kindOf(x) };
  }
  return worst;
}

// ── sounds: soft wooden clicks made on the fly (no files) ──
let audio: AudioContext | null = null;
function tone(freq: number, at: number, dur: number, vol: number, type: OscillatorType = "triangle") {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, audio.currentTime + at);
  o.frequency.exponentialRampToValueAtTime(freq * 0.6, audio.currentTime + at + dur);
  g.gain.setValueAtTime(vol, audio.currentTime + at);
  g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + at + dur);
  o.connect(g).connect(audio.destination);
  o.start(audio.currentTime + at);
  o.stop(audio.currentTime + at + dur + 0.02);
}
function sound(kind: "move" | "capture" | "check" | "win" | "lose") {
  try {
    if (!audio) {
      const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audio = new C();
    }
    if (audio.state === "suspended") void audio.resume();
  } catch {
    return;
  }
  if (kind === "move") tone(420, 0, 0.08, 0.18);
  if (kind === "capture") {
    tone(320, 0, 0.09, 0.22);
    tone(240, 0.06, 0.1, 0.18);
  }
  if (kind === "check") {
    tone(660, 0, 0.12, 0.12, "sine");
    tone(880, 0.1, 0.16, 0.12, "sine");
  }
  if (kind === "win") [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.25, 0.12, "sine"));
  if (kind === "lose") [392, 330, 262].forEach((f, i) => tone(f, i * 0.16, 0.3, 0.1, "sine"));
}

// ── the computer, in a worker when the browser allows ──
type Ask = { kind: "move" | "hint"; position: Position; level: Level; seen: string[] };
function useRobo() {
  const worker = useRef<Worker | null>(null);
  const waiting = useRef(new Map<number, (m: Move | null) => void>());
  const next = useRef(1);
  useEffect(() => {
    try {
      const w = new Worker(new URL("./chess.worker.ts", import.meta.url));
      w.onmessage = (e: MessageEvent<{ id: number; move: Move | null }>) => {
        waiting.current.get(e.data.id)?.(e.data.move);
        waiting.current.delete(e.data.id);
      };
      worker.current = w;
    } catch {
      worker.current = null;
    }
    return () => worker.current?.terminate();
  }, []);
  return useCallback((a: Ask) => new Promise<Move | null>((resolve) => {
    const id = next.current++;
    if (worker.current) {
      waiting.current.set(id, resolve);
      worker.current.postMessage({ id, ...a });
    } else {
      setTimeout(() => resolve(a.kind === "hint" ? hintSync(a.position, a.seen) : (think(a.position, a.level, a.seen)?.move ?? null)), 30);
    }
  }), []);
}

export default function Chess() {
  const [saved, setSaved] = useState<Saved>(load);
  const { moves, you, level, sound: soundOn, stats } = saved;
  const game = useMemo(() => replay(moves), [moves]);
  const { pos, played, keys } = game;
  const res: Result = useMemo(() => result(pos, keys), [pos, keys]);
  const legal = useMemo(() => (res.over ? [] : legalMoves(clone(pos))), [pos, res.over]);
  const yourTurn = pos.turn === you && !res.over;
  const robo = LEVELS.find((l) => l.id === level)!;
  const easy = level === "easy";

  const [selected, setSelected] = useState<number | null>(null);
  const [focusSq, setFocusSq] = useState(you === "w" ? 52 : 12);
  const [promo, setPromo] = useState<{ from: number; to: number } | null>(null);
  const [thinking, setThinking] = useState(false);
  const [hintMove, setHintMove] = useState<Move | null>(null);
  const [coach, setCoach] = useState(() => (moves.length ? "Welcome back! Your game is just as you left it." : startTip(you)));
  const [drag, setDrag] = useState<{ from: number; sx: number; sy: number; x: number; y: number; on: boolean } | null>(null);
  const [instant, setInstant] = useState(false);
  /** A square that just refused a move: it flashes, while the coach explains why. */
  const [nope, setNope] = useState<{ sq: number; n: number } | null>(null);
  /** The piece that caused the last refusal (a guard, a pinning piece, a blocker), outlined until the next move. */
  const [culprit, setCulprit] = useState<number | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const ask = useRobo();
  const token = useRef(0);
  const counted = useRef(moves.length && res.over ? moves.join() : "");

  const update = useCallback((patch: Partial<Saved>) => setSaved((s) => ({ ...s, ...patch })), []);
  useEffect(() => {
    try {
      localStorage.setItem(STORE, JSON.stringify(saved));
    } catch {
      /* storage full or blocked */
    }
  }, [saved]);

  // On a laptop the bottom of the board can start below the fold: bring the whole game into view once.
  useEffect(() => {
    const el = boardRef.current?.closest<HTMLElement>(".chess-game");
    if (!el || window.scrollY > 0) return;
    const r = el.querySelector(".chess-main")!.getBoundingClientRect();
    // Phones have a tab bar along the bottom: the board and the coach bubble under it should both clear it.
    const tabs = document.querySelector<HTMLElement>('nav[aria-label="Main"].fixed');
    const tabH = tabs && getComputedStyle(tabs).display !== "none" ? tabs.getBoundingClientRect().height : 0;
    if (r.bottom <= window.innerHeight - tabH) return;
    const header = document.querySelector("header")?.getBoundingClientRect().height ?? 64;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: Math.max(0, r.top + window.scrollY - header - 12), behavior: reduce ? "auto" : "smooth" });
  }, []);

  const youWon = res.over && res.winner === you;
  const celebrate = useCelebrate(youWon ? moves.join() : null);

  // Count the result once, and say how it ended.
  useEffect(() => {
    if (!res.over || counted.current === moves.join()) return;
    counted.current = moves.join();
    const key: keyof Tally = res.winner === null ? "d" : res.winner === you ? "w" : "l";
    setSaved((s) => ({ ...s, stats: { ...s.stats, [s.level]: { ...s.stats[s.level], [key]: s.stats[s.level][key] + 1 } } }));
    track("chess_result", { level, you, result: key === "w" ? "won" : key === "l" ? "lost" : "draw", moves: moves.length });
    if (soundOn) sound(key === "w" ? "win" : key === "l" ? "lose" : "move");
    setCoach(endLine(res, you, robo.robo));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [res.over]);

  const play = useCallback((m: Move, by: "you" | "robo", fromDrag = false) => {
    const before = clone(pos);
    const after = clone(pos);
    makeMove(after, m);
    setInstant(fromDrag);
    setSelected(null);
    setHintMove(null);
    setCulprit(null);
    setSaved((s) => ({ ...s, moves: [...s.moves, uci(m)] }));
    if (soundOn) sound(inCheck(after) ? "check" : m.captured ? "capture" : "move");
    setCoach(moveLine(before, after, m, by, you, robo.robo));
  }, [pos, soundOn, you, robo.robo]);

  // Robo's turn: think in the background, then move (after a short pause, like a real player).
  useEffect(() => {
    if (res.over || pos.turn === you) return;
    const my = ++token.current;
    setThinking(true);
    const started = Date.now();
    void ask({ kind: "move", position: pos, level, seen: keys }).then((m) => {
      const wait = Math.max(0, 550 - (Date.now() - started));
      setTimeout(() => {
        if (my !== token.current) return;
        setThinking(false);
        if (m) play(m, "robo");
      }, wait);
    });
    return () => {
      token.current++;
      setThinking(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos, res.over, you, level]);

  const targets = useMemo(() => (selected === null ? [] : legal.filter((m) => m.from === selected)), [legal, selected]);
  // Easy mode helpers: risky landing squares, your pieces in danger, and who is giving check.
  const riskyTo = useMemo(() => new Set(easy ? targets.filter((m) => risky(pos, m)).map((m) => m.to) : []), [easy, targets, pos]);
  const inDanger = useMemo(() => new Set(easy && yourTurn ? threatened(pos, you) : []), [easy, yourTurn, pos, you]);
  const attackers = useMemo(() => new Set(!res.over && inCheck(pos) ? checkers(pos) : []), [pos, res.over]);
  useEffect(() => {
    if (!nope) return;
    const t = setTimeout(() => setNope(null), 650);
    return () => clearTimeout(t);
  }, [nope]);

  const tryMove = (from: number, to: number, fromDrag = false) => {
    const options = legal.filter((m) => m.from === from && m.to === to);
    if (!options.length) return false;
    if (options[0].promo) {
      setPromo({ from, to });
      setSelected(null);
      return true;
    }
    play(options[0], "you", fromDrag);
    return true;
  };

  /** Says why a move isn't allowed and keeps the piece picked, so the child can try another square. */
  const refuse = (from: number, to: number) => {
    const why = explainMove(pos, from, to);
    setCoach(why.text);
    setCulprit(why.at ?? null);
    setNope((n) => ({ sq: to, n: (n?.n ?? 0) + 1 }));
    setSelected(from);
  };

  const tapSquare = (sq: number) => {
    setFocusSq(sq);
    if (promo || !yourTurn) {
      if (!res.over && !yourTurn) setCoach(`${robo.robo} is thinking… wait for your turn.`);
      return;
    }
    const x = pos.board[sq];
    if (selected !== null && selected !== sq) {
      if (tryMove(selected, sq)) return;
      if (!x || colorOf(x) !== you) return refuse(selected, sq);
    }
    if (x && colorOf(x) === you) {
      if (selected === sq) return setSelected(null);
      setSelected(sq);
      const mine = legal.filter((m) => m.from === sq);
      setCulprit(null);
      if (!mine.length) {
        const why = explainStuck(pos, sq);
        setCoach(why.text);
        setCulprit(why.at ?? null);
      } else if (easy) {
        const k = kindOf(x);
        const safe = mine.filter((m) => !risky(pos, m)).length;
        setCoach(`${NAME[k][0].toUpperCase()}${NAME[k].slice(1)}: ${HOW[k]}${safe < mine.length ? ` Orange dots are risky: ${robo.robo} could take it there.` : ""}`);
      }
      return;
    }
    if (x) setCoach(`That's ${robo.robo}'s ${NAME[kindOf(x)]}. Tap one of your own ${you === "w" ? "white" : "black"} pieces first.`);
    setSelected(null);
  };

  // Which square is under a point on the board (for dragging).
  const sqAt = (clientX: number, clientY: number) => {
    const r = boardRef.current!.getBoundingClientRect();
    const col = Math.floor(((clientX - r.left) / r.width) * 8), row = Math.floor(((clientY - r.top) / r.height) * 8);
    if (col < 0 || col > 7 || row < 0 || row > 7) return -1;
    return you === "w" ? row * 8 + col : 63 - (row * 8 + col);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const sq = sqAt(e.clientX, e.clientY);
    if (sq < 0) return;
    const x = pos.board[sq];
    if (yourTurn && !promo && x && colorOf(x) === you && legal.some((m) => m.from === sq)) {
      const r = boardRef.current!.getBoundingClientRect();
      const x0 = e.clientX - r.left, y0 = e.clientY - r.top;
      setDrag({ from: sq, sx: x0, sy: y0, x: x0, y: y0, on: false });
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const r = boardRef.current!.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const far = drag.on || Math.hypot(x - drag.sx, y - drag.sy) > r.width / 40;
    if (far && !drag.on) setSelected(drag.from);
    setDrag({ ...drag, x, y, on: far });
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag;
    setDrag(null);
    const sq = sqAt(e.clientX, e.clientY);
    if (d?.on) {
      if (sq >= 0 && sq !== d.from) {
        if (tryMove(d.from, sq, true)) return;
        const x = pos.board[sq];
        if (!x || colorOf(x) !== you) return refuse(d.from, sq);
      }
      setSelected(d.from);
      return;
    }
    if (sq >= 0) tapSquare(sq);
  };

  // Arrow keys move around the board as you see it; Enter or Space picks.
  const onKey = (e: React.KeyboardEvent) => {
    const dirs: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    const d = dirs[e.key];
    if (d) {
      e.preventDefault();
      const flip = you === "b" ? -1 : 1;
      const r = Math.min(7, Math.max(0, (focusSq >> 3) + d[0] * flip)), c = Math.min(7, Math.max(0, (focusSq & 7) + d[1] * flip));
      const n = r * 8 + c;
      setFocusSq(n);
      boardRef.current?.querySelector<HTMLElement>(`[data-sq="${n}"]`)?.focus();
    } else if (e.key === "Escape") setSelected(null);
  };

  const newGame = (patch: Partial<Saved> = {}) => {
    token.current++;
    setThinking(false);
    setSelected(null);
    setHintMove(null);
    setPromo(null);
    setCulprit(null);
    counted.current = "";
    const side = patch.you ?? you;
    update({ ...patch, moves: [] });
    setFocusSq(side === "w" ? 52 : 12);
    setCoach(startTip(side));
  };

  const undo = () => {
    if (!moves.length) return;
    token.current++;
    setThinking(false);
    // Take back to your last turn (your move and Robo's answer).
    let n = moves.length - 1;
    const turnAt = (k: number) => (k % 2 === 0 ? "w" : "b");
    while (n > 0 && turnAt(n) !== you) n--;
    if (turnAt(n) !== you) return;
    counted.current = "";
    setSelected(null);
    setHintMove(null);
    setCulprit(null);
    update({ moves: moves.slice(0, n) });
    setCoach("Move taken back. Try a different idea!");
  };

  const askHint = () => {
    if (!yourTurn) return;
    setCoach("Let me think of a good move…");
    const my = token.current;
    void ask({ kind: "hint", position: pos, level: "hard", seen: keys }).then((m) => {
      if (!m || my !== token.current) return;
      setHintMove(m);
      setCoach(`Hint: try your ${NAME[kindOf(m.piece)]} from ${sqName(m.from)} to ${sqName(m.to)}${m.captured ? `, taking a ${NAME[kindOf(m.captured)]}` : ""}.`);
    });
  };

  const last = played.at(-1)?.move;
  const checkSq = !res.over || res.reason === "checkmate" ? (inCheck(pos) ? kingSquare(pos, pos.turn) : -1) : -1;
  const lost = useMemo(() => capturedBy(pos), [pos]);
  const material = (c: Color) => lost[other(c)].reduce((a, k) => a + POINTS[k], 0);
  const diff = material(you) - material(other(you));
  const order = useMemo(() => Array.from({ length: 64 }, (_, i) => (you === "w" ? i : 63 - i)), [you]);
  const view = (sq: number) => {
    const i = order.indexOf(sq);
    return { row: i >> 3, col: i & 7 };
  };
  const tally = stats[level];
  const started = moves.length > 0 && !res.over;

  const status = res.over ? endTitle(res, you) : thinking ? `${robo.robo} is thinking…` : yourTurn ? (inCheck(pos) ? "Check! Your move" : "Your move") : "";

  return (
    <div className="chess-game">
      <Confetti show={celebrate} />
      <div className="chess-main">
        <PlayerBar who="robo" name={robo.robo} level={robo.name} color={other(you)} captured={lost[you]} plus={-diff} active={!res.over && !yourTurn} thinking={thinking} />
        <div className="chess-frame">
          <div
            ref={boardRef}
            className={`chess-board ${drag?.on ? "is-dragging" : ""}`}
            role="group"
            aria-label={`Chess board. You play ${you === "w" ? "white" : "black"}. ${status}`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={() => setDrag(null)}
            onKeyDown={onKey}
          >
            {[0, 1, 2, 3, 4, 5, 6, 7].map((r) => (
              <div key={r} className="chess-row">
                {order.slice(r * 8, r * 8 + 8).map((sq) => {
                  const x = pos.board[sq];
                  const dark = ((sq >> 3) + (sq & 7)) % 2 === 1;
                  const target = targets.find((m) => m.to === sq);
                  const isLast = last && (last.from === sq || last.to === sq);
                  const { row, col } = view(sq);
                  const slide = last && last.to === sq && !instant ? { dx: view(last.from).col - col, dy: view(last.from).row - row } : null;
                  const dragging = drag?.on && drag.from === sq;
                  return (
                    <button
                      key={sq}
                      type="button"
                      data-sq={sq}
                      tabIndex={sq === focusSq ? 0 : -1}
                      aria-label={`${sqName(sq)}, ${x ? pieceName(x) : "empty"}${inDanger.has(sq) ? ", in danger" : ""}${attackers.has(sq) ? ", giving check" : culprit === sq ? ", the reason" : ""}${target ? (target.captured ? ", can capture" : ", can move here") + (riskyTo.has(sq) ? " (risky)" : "") : ""}`}
                      aria-pressed={selected === sq}
                      className={`chess-sq ${dark ? "dark" : "light"} ${isLast ? "last" : ""} ${selected === sq ? "sel" : ""} ${checkSq === sq ? "check" : ""} ${hintMove && (hintMove.from === sq || hintMove.to === sq) ? "hint" : ""} ${inDanger.has(sq) ? "danger" : ""} ${attackers.has(sq) || culprit === sq ? "attacker" : ""} ${nope?.sq === sq ? `nope nope-${nope.n % 2}` : ""}`}
                      onClick={(e) => {
                        if (e.detail === 0) tapSquare(sq); // keyboard; pointer taps are handled on the board
                      }}
                    >
                      {col === 0 && <span className="chess-rank" aria-hidden="true">{8 - (sq >> 3)}</span>}
                      {row === 7 && <span className="chess-file" aria-hidden="true">{"abcdefgh"[sq & 7]}</span>}
                      {x && (
                        <span
                          key={`${sq}-${moves.length}`}
                          className={`chess-pc ${slide ? "slide" : ""} ${dragging ? "lifted" : ""}`}
                          style={slide ? ({ "--dx": slide.dx, "--dy": slide.dy } as React.CSSProperties) : undefined}
                        >
                          <PieceSvg kind={kindOf(x)} white={colorOf(x) === "w"} />
                        </span>
                      )}
                      {target && <span className={`${target.captured ? "chess-ring" : "chess-dot"}${riskyTo.has(sq) ? " risky" : ""}`} aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            ))}
            {drag?.on && pos.board[drag.from] && (
              <span className="chess-ghost" style={{ left: drag.x, top: drag.y }} aria-hidden="true">
                <PieceSvg kind={kindOf(pos.board[drag.from]!)} white={colorOf(pos.board[drag.from]!) === "w"} />
              </span>
            )}
            {hintMove && <Arrow from={view(hintMove.from)} to={view(hintMove.to)} />}
            {promo && (
              <div className="chess-promo" role="dialog" aria-label="Choose a piece for your pawn">
                <p>Your pawn reached the end! Pick a new piece:</p>
                <div>
                  {PROMOS.map((k, i) => (
                    <button
                      key={k}
                      type="button"
                      autoFocus={i === 0}
                      aria-label={NAME[k]}
                      onClick={() => {
                        const m = legal.find((x) => x.from === promo.from && x.to === promo.to && x.promo && kindOf(x.promo) === k)!;
                        setPromo(null);
                        play(m, "you");
                      }}
                    >
                      <PieceSvg kind={k} white={you === "w"} />
                      <span>{NAME[k]}</span>
                    </button>
                  ))}
                </div>
                <button type="button" className="chess-link" onClick={() => setPromo(null)}>Cancel</button>
              </div>
            )}
          </div>
        </div>
        <PlayerBar who="you" name="You" color={you} captured={lost[other(you)]} plus={diff} active={yourTurn} />
        {/* Phones and tablets: the coach's words right under the board, where the child is looking (the side panel is further down). */}
        <p className={`chess-near ${nope || culprit !== null ? "is-why" : ""}`} aria-hidden="true">
          <span>{res.over ? (youWon ? "🏆" : res.winner ? "🤖" : "🤝") : thinking ? "🤔" : "🦉"}</span>
          {coach}
        </p>
      </div>

      <aside className="chess-side">
        <div className={`chess-coach ${res.over ? (youWon ? "win" : res.winner ? "lose" : "draw") : ""}`}>
          <span className="chess-coach-face" aria-hidden="true">{res.over ? (youWon ? "🏆" : res.winner ? "🤖" : "🤝") : thinking ? "🤔" : "🦉"}</span>
          <div>
            <p className="chess-status">{status}</p>
            <p role="status" aria-live="polite" className="chess-say">{coach}</p>
          </div>
        </div>
        {easy && !res.over && (
          <ul className="chess-legend" aria-label="What the board marks mean">
            <li><i className="lg-dot" aria-hidden="true" />Safe move</li>
            <li><i className="lg-dot risky" aria-hidden="true" />Risky: Robo can take it</li>
            <li><i className="lg-danger" aria-hidden="true" />Your piece in danger</li>
          </ul>
        )}

        <div className="chess-actions">
          <button type="button" className="btn btn-primary" onClick={() => newGame()}>{res.over ? "Play again" : "New game"}</button>
          <button type="button" className="chess-btn" onClick={askHint} disabled={!yourTurn}>💡 Hint</button>
          <button type="button" className="chess-btn" onClick={undo} disabled={!moves.some((_, k) => (k % 2 === 0 ? "w" : "b") === you)}>↩ Undo</button>
          <button type="button" className="chess-btn" aria-pressed={soundOn} onClick={() => update({ sound: !soundOn })}>{soundOn ? "🔊 Sound" : "🔇 Sound"}</button>
        </div>

        <fieldset className="chess-pick">
          <legend>Computer level</legend>
          <div className="chess-levels">
            {LEVELS.map((l) => (
              <label key={l.id} className={level === l.id ? "on" : ""}>
                <input type="radio" name="chess-level" className="sr-only" checked={level === l.id} onChange={() => (started ? update({ level: l.id }) : newGame({ level: l.id }))} />
                <span className="chess-lv">{l.name}</span>
                <span className="chess-robo">{l.robo}</span>
              </label>
            ))}
          </div>
          <p className="chess-about">{robo.about}{started ? " (A new level starts with Robo's next move.)" : ""}</p>
        </fieldset>

        <fieldset className="chess-pick">
          <legend>Your pieces</legend>
          <div className="chess-colors">
            {(["w", "b"] as Color[]).map((c) => (
              <label key={c} className={you === c ? "on" : ""}>
                <input type="radio" name="chess-color" className="sr-only" checked={you === c} onChange={() => newGame({ you: c })} />
                <PieceSvg kind="k" white={c === "w"} />
                {c === "w" ? "White (move first)" : "Black"}
              </label>
            ))}
          </div>
          {started && <p className="chess-about">Changing colour starts a new game.</p>}
        </fieldset>

        <div className="chess-score" aria-label={`Your score against ${robo.robo}`}>
          <span><b>{tally.w}</b> won</span>
          <span><b>{tally.d}</b> draw</span>
          <span><b>{tally.l}</b> lost</span>
        </div>

        <details className="chess-moves" open={played.length > 0}>
          <summary>Moves ({Math.ceil(played.length / 2)})</summary>
          {played.length ? (
            <ol>
              {Array.from({ length: Math.ceil(played.length / 2) }, (_, i) => (
                <li key={i}><b>{i + 1}.</b><span>{played[i * 2]?.san}</span><span>{played[i * 2 + 1]?.san ?? ""}</span></li>
              ))}
            </ol>
          ) : <p className="chess-about">No moves yet.</p>}
        </details>

        <details className="chess-help">
          <summary>How to play</summary>
          <ul>
            <li>Tap a piece, then tap a dot to move it. You can also drag pieces, or use the arrow keys and Enter.</li>
            <li>If a move isn't allowed, the owl tells you why (for example, a king can't take a piece that is protected).</li>
            <li>New to chess? Play on <b>Easy</b>: Robo makes mistakes, and the board marks safe moves, risky moves and pieces in danger. Undo is always there.</li>
            <li>Win by <b>checkmate</b>: the king is attacked and has no escape.</li>
            <li>Piece points: pawn 1, knight 3, bishop 3, rook 5, queen 9.</li>
            <li>Tips: control the middle, bring out knights and bishops early, castle to keep your king safe, and check what Robo is attacking after every move.</li>
          </ul>
        </details>
      </aside>
    </div>
  );
}

function PlayerBar({ who, name, level, color, captured, plus, active, thinking }: { who: "you" | "robo"; name: string; level?: string; color: Color; captured: Kind[]; plus: number; active: boolean; thinking?: boolean }) {
  const sorted = [...captured].sort((a, b) => POINTS[b] - POINTS[a]);
  return (
    <div className={`chess-player ${active ? "active" : ""}`}>
      <span className={`chess-avatar ${who}`} aria-hidden="true">{who === "robo" ? "🤖" : "😊"}</span>
      <span className="chess-pname">
        {name}
        {level && <small>{level}</small>}
        {thinking && <span className="chess-dots" aria-hidden="true"><i /><i /><i /></span>}
      </span>
      <span className="chess-caps" aria-label={captured.length ? `Captured: ${sorted.map((k) => NAME[k]).join(", ")}` : undefined}>
        {sorted.map((k, i) => <PieceSvg key={i} kind={k} white={color !== "w"} />)}
        {plus > 0 && <b>+{plus}</b>}
      </span>
    </div>
  );
}

function Arrow({ from, to }: { from: { row: number; col: number }; to: { row: number; col: number } }) {
  const x1 = from.col * 12.5 + 6.25, y1 = from.row * 12.5 + 6.25, x2 = to.col * 12.5 + 6.25, y2 = to.row * 12.5 + 6.25;
  const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len;
  return (
    <svg className="chess-arrow" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <marker id="chess-head" markerWidth="4" markerHeight="4" refX="2" refY="2" orient="auto">
          <path d="M0,0 L4,2 L0,4 Z" fill="#2e9e5b" />
        </marker>
      </defs>
      <line x1={x1} y1={y1} x2={x2 - ux * 3} y2={y2 - uy * 3} stroke="#2e9e5b" strokeWidth="2.4" strokeLinecap="round" markerEnd="url(#chess-head)" opacity="0.85" />
    </svg>
  );
}

/** Pieces each side has lost so far (compared with a full set). */
function capturedBy(pos: Position): Record<Color, Kind[]> {
  const full: Record<Kind, number> = { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 };
  const out: Record<Color, Kind[]> = { w: [], b: [] };
  for (const c of ["w", "b"] as Color[]) {
    for (const k of ["q", "r", "b", "n", "p"] as Kind[]) {
      const have = pos.board.filter((x) => x && colorOf(x) === c && kindOf(x) === k).length;
      // Promoted pawns can make "have" bigger than a full set; never show negative losses.
      for (let i = have; i < full[k]; i++) out[c].push(k);
    }
  }
  return out;
}

function startTip(you: Color) {
  return you === "w"
    ? "You play White, so you move first. Tip: push a middle pawn (e4 or d4), then bring out your knights!"
    : "You play Black. Robo moves first. Tip: answer in the middle and get your knights out!";
}

function endTitle(r: Result, you: Color) {
  if (!r.over) return "";
  if (r.winner === you) return "You won! 🎉";
  if (r.winner) return "Robo won this time";
  return "It's a draw 🤝";
}

function endLine(r: Result, you: Color, robo: string) {
  if (!r.over) return "";
  if (r.reason === "checkmate") return r.winner === you ? `Checkmate! You beat ${robo}! Amazing thinking. Try a harder level next?` : `Checkmate. ${robo} won this time. Every game makes you stronger: try Undo to see what else you could do, or play again!`;
  if (r.reason === "stalemate") return "Stalemate: the king is not in check but has no safe move, so it's a draw. Tip: when you're winning, leave the king a square to move!";
  if (r.reason === "repetition") return "The same position came up three times, so it's a draw.";
  if (r.reason === "fifty") return "50 moves with no capture or pawn move: it's a draw.";
  return "Not enough pieces left for anyone to checkmate: it's a draw.";
}

function moveLine(before: Position, after: Position, m: Move, by: "you" | "robo", you: Color, robo: string) {
  const k = kindOf(m.piece);
  const mate = inCheck(after) && legalMoves(after).length === 0;
  if (mate) return by === "you" ? "Checkmate!" : "Checkmate.";
  const check = inCheck(after);
  if (by === "you") {
    if (m.promo) return `Your pawn became a ${NAME[kindOf(m.promo)]}! ${check ? "And it's check!" : ""}`;
    if (m.flag === "castle") return "You castled: your king is safe and your rook is ready. Great habit!";
    if (check) return `Check! ${robo}'s king is under attack.`;
    if (m.captured) return `Great capture! You won a ${NAME[kindOf(m.captured)]} (+${POINTS[kindOf(m.captured)]}).`;
    return pick([`You moved your ${NAME[k]} to ${sqName(m.to)}.`, `${NAME[k][0].toUpperCase()}${NAME[k].slice(1)} to ${sqName(m.to)}. Nice!`, `Good move! Your ${NAME[k]} is on ${sqName(m.to)}.`]);
  }
  // Robo moved: say what it did, then the most useful warning for your next move.
  let line = m.flag === "castle" ? `${robo} castled.` : m.captured ? `${robo} took your ${NAME[kindOf(m.captured)]} with its ${NAME[k]}.` : `${robo} moved its ${NAME[k]} to ${sqName(m.to)}.`;
  if (check) return `${line} Check! Keep your king safe: move it, block, or capture the attacker.`;
  const d = danger(after, you);
  if (d) line += ` Careful: your ${NAME[d.kind]} on ${sqName(d.sq)} can be taken!`;
  else if (m.captured) line += " Can you win it back?";
  else {
    const free = freeCapture(after, you);
    if (free) line += ` Look closely: ${robo}'s ${NAME[free]} looks unprotected…`;
  }
  void before;
  return line;
}

/** An enemy piece you could take for free (it isn't defended), if any. */
function freeCapture(pos: Position, you: Color): Kind | null {
  const caps = legalMoves(clone(pos), true);
  let best: Kind | null = null;
  for (const m of caps) {
    if (!m.captured || attacked(pos, m.to, other(you))) continue;
    const k = kindOf(m.captured);
    if (!best || POINTS[k] > POINTS[best]) best = k;
  }
  return best && POINTS[best] >= 3 ? best : null;
}

const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];
