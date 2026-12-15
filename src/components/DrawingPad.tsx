"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";

const COLORS = ["#1D1640", "#FF6B57", "#FFC43D", "#1FC9A0", "#3AA8F5", "#8358F0", "#E2459A", "#7A4B2A"];

/** Simple, touch-friendly drawing area. Emits a PNG data URL when a stroke ends. */
export function DrawingPad({ value, onChange }: { value?: string; onChange: (dataUrl: string | undefined) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [color, setColor] = useState(COLORS[0]);
  const [size, setSize] = useState(6);
  const [eraser, setEraser] = useState(false);

  useEffect(() => {
    const c = canvas.current!;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    if (value) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, c.width, c.height);
      img.src = value;
    }
    // Only load the initial value once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pos = (e: React.PointerEvent) => {
    const c = canvas.current!;
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height };
  };
  const down = (e: React.PointerEvent) => {
    canvas.current!.setPointerCapture(e.pointerId);
    drawing.current = true;
    last.current = pos(e);
    move(e);
  };
  const move = (e: React.PointerEvent) => {
    if (!drawing.current) return;
    const ctx = canvas.current!.getContext("2d")!;
    const p = pos(e);
    ctx.strokeStyle = eraser ? "#fff" : color;
    ctx.lineWidth = eraser ? size * 3 : size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(last.current!.x, last.current!.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
  };
  const up = () => {
    if (!drawing.current) return;
    drawing.current = false;
    onChange(canvas.current!.toDataURL("image/png"));
  };
  const clear = () => {
    const c = canvas.current!;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    onChange(undefined);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Drawing tools">
        {COLORS.map((c) => (
          <button key={c} type="button" onClick={() => { setColor(c); setEraser(false); }} aria-label={`Color ${c}`} aria-pressed={!eraser && color === c}
            className={`h-10 w-10 rounded-full border-2 border-ink ${!eraser && color === c ? "ring-4 ring-sky-500 ring-offset-2" : ""}`} style={{ background: c }} />
        ))}
        <button type="button" className={`btn btn-sm ${eraser ? "btn-sun" : "btn-ghost"}`} aria-pressed={eraser} onClick={() => setEraser(!eraser)}><Icon name="eraser" size={18} /> Eraser</button>
        <label className="flex items-center gap-2 text-sm font-bold">Size
          <input type="range" min={2} max={20} value={size} onChange={(e) => setSize(Number(e.target.value))} className="accent-grape-600" />
        </label>
        <button type="button" className="btn btn-ghost btn-sm" onClick={clear}><Icon name="trash" size={18} /> Clear</button>
      </div>
      <canvas ref={canvas} width={800} height={500} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} onPointerCancel={up}
        className="aspect-[8/5] w-full touch-none rounded-2xl border-2 border-ink bg-white" aria-label="Drawing area. Draw with your finger, pen or mouse." role="img" />
    </div>
  );
}
