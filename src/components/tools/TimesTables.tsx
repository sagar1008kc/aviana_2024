"use client";

import { useState } from "react";

const N = 12;

function Practice({ table }: { table: number }) {
  const [b, setB] = useState(() => 1 + Math.floor(Math.random() * N));
  const [answer, setAnswer] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [score, setScore] = useState(0);

  const check = (e: React.FormEvent) => {
    e.preventDefault();
    if (!answer) return;
    const ok = Number(answer) === table * b;
    setMsg({ ok, text: ok ? "Correct! 🎉" : `Not quite: ${table} × ${b} = ${table * b}` });
    if (ok) setScore((s) => s + 1);
    setAnswer("");
    setB(1 + Math.floor(Math.random() * N));
  };

  return (
    <form onSubmit={check} className="card-flat space-y-3 p-4 text-center">
      <p className="font-display text-lg font-semibold">Practice the {table} times table <span className="chip ml-1">Score {score}</span></p>
      <p className="font-display text-4xl font-bold tabular-nums">{table} × {b} = ?</p>
      <label className="mx-auto block max-w-40"><span className="sr-only">Your answer</span>
        <input className="field text-center text-2xl" inputMode="numeric" value={answer} onChange={(e) => setAnswer(e.target.value.replace(/\D/g, ""))} placeholder="?" />
      </label>
      <button type="submit" className="btn btn-primary btn-sm">Check</button>
      {msg && <p role="status" className={`font-bold ${msg.ok ? "text-mint-700" : "text-coral-700"}`}>{msg.text}</p>}
    </form>
  );
}

export default function TimesTables() {
  const [table, setTable] = useState(2);
  const [cell, setCell] = useState<[number, number] | null>(null);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <p className="mb-2 font-display text-lg font-semibold">Pick a times table:</p>
        <div className="grid grid-cols-6 gap-2 sm:grid-cols-12">
          {Array.from({ length: N }, (_, i) => i + 1).map((t) => (
            <button key={t} type="button" aria-pressed={table === t} onClick={() => { setTable(t); setCell(null); }}
              className={`min-h-11 rounded-xl border-2 font-display text-lg font-bold ${table === t ? "border-ink bg-sun-500" : "border-ink/15 bg-white"}`}>{t}</button>
          ))}
        </div>
      </div>

      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3" aria-label={`${table} times table`}>
        {Array.from({ length: N }, (_, i) => i + 1).map((b) => (
          <li key={b} className="rounded-xl border-2 border-sky-200 bg-white px-3 py-2 text-center font-display text-xl font-semibold tabular-nums">
            {table} × {b} = <span className="text-sky-700">{table * b}</span>
          </li>
        ))}
      </ul>

      <Practice key={table} table={table} />

      <details className="card-flat p-4">
        <summary className="cursor-pointer font-display text-lg font-semibold">Show the big 12 × 12 chart</summary>
        <p className="mt-2 text-sm text-ink-soft">Tap any square to see its sum.</p>
        <div className="mt-2 overflow-x-auto">
          <table className="border-collapse text-center text-sm tabular-nums">
            <thead><tr><th className="h-8 w-8 bg-ink text-white">×</th>{Array.from({ length: N }, (_, c) => <th key={c} scope="col" className="h-8 w-8 bg-sky-200">{c + 1}</th>)}</tr></thead>
            <tbody>
              {Array.from({ length: N }, (_, r) => (
                <tr key={r}>
                  <th scope="row" className="h-8 w-8 bg-sky-200">{r + 1}</th>
                  {Array.from({ length: N }, (_, c) => {
                    const hl = cell && (cell[0] === r || cell[1] === c);
                    const on = cell && cell[0] === r && cell[1] === c;
                    return (
                      <td key={c} className="p-0">
                        <button type="button" onClick={() => setCell([r, c])} aria-label={`${r + 1} times ${c + 1} is ${(r + 1) * (c + 1)}`}
                          className={`h-8 w-8 border border-paper-line ${on ? "bg-sun-500 font-bold" : hl ? "bg-sun-100" : "bg-white"}`}>{(r + 1) * (c + 1)}</button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {cell && <p className="mt-2 font-display text-xl font-semibold" role="status">{cell[0] + 1} × {cell[1] + 1} = {(cell[0] + 1) * (cell[1] + 1)}</p>}
      </details>
    </div>
  );
}
