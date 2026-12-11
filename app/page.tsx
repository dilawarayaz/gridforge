"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  COLORS, GridItem, GridState, PRESETS, clampItem, coverage,
  generateCss, generateHtml, generateTailwind, makeItem, overlappingIds,
} from "../lib/grid";

const STORAGE_KEY = "gridforge-layout-v1";
type Tab = "css" | "tailwind" | "html";

export default function Home() {
  const [state, setState] = useState<GridState>(() => PRESETS[0].state());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("css");
  const [copied, setCopied] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as GridState;
        if (parsed && Array.isArray(parsed.items) && parsed.cols >= 1) setState(parsed);
      }
    } catch { /* ignore corrupt storage */ }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* full/blocked */ }
    }
  }, [state, loaded]);

  const selected = state.items.find((i) => i.id === selectedId) ?? null;
  const badIds = useMemo(() => overlappingIds(state.items), [state.items]);
  const cover = useMemo(() => coverage(state), [state]);
  const code = tab === "css" ? generateCss(state) : tab === "tailwind" ? generateTailwind(state) : generateHtml(state);

  function update(patch: Partial<GridState>) {
    setState((s) => {
      const next = { ...s, ...patch };
      next.items = next.items.map((it) => clampItem(it, next.cols, next.rows));
      return next;
    });
  }

  function updateItem(id: string, patch: Partial<GridItem>) {
    setState((s) => ({
      ...s,
      items: s.items.map((it) => (it.id === id ? clampItem({ ...it, ...patch }, s.cols, s.rows) : it)),
    }));
  }

  function addItem(col = 1, row = 1) {
    const n = state.items.length + 1;
    const item = clampItem(
      makeItem({ name: `Block ${n}`, color: COLORS[(n - 1) % COLORS.length], col, row }),
      state.cols, state.rows,
    );
    setState((s) => ({ ...s, items: [...s.items, item] }));
    setSelectedId(item.id);
    setTimeout(() => nameRef.current?.select(), 50);
  }

  function removeItem(id: string) {
    setState((s) => ({ ...s, items: s.items.filter((i) => i.id !== id) }));
    if (selectedId === id) setSelectedId(null);
  }

  function duplicateItem(item: GridItem) {
    const copy = clampItem(
      makeItem({ ...item, name: `${item.name} copy`, col: item.col + 1, row: item.row + 1 }),
      state.cols, state.rows,
    );
    setState((s) => ({ ...s, items: [...s.items, copy] }));
    setSelectedId(copy.id);
  }

  function applyPreset(index: number) {
    setState(PRESETS[index].state());
    setSelectedId(null);
  }

  function onCellClick(col: number, row: number) {
    if (selected) updateItem(selected.id, { col, row });
    else addItem(col, row);
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* clipboard blocked; user can select text manually */ }
  }

  function downloadHtml() {
    const blob = new Blob([generateHtml(state)], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "grid-layout.html";
    a.click();
    URL.revokeObjectURL(url);
  }

  const cells: { col: number; row: number }[] = [];
  for (let r = 1; r <= state.rows; r++) for (let c = 1; c <= state.cols; c++) cells.push({ col: c, row: r });

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-6 text-center">
        <h1 className="text-4xl font-extrabold tracking-tight">
          <span className="text-indigo-600">Grid</span>Forge
        </h1>
        <p className="mt-2 text-slate-600">
          Design a CSS Grid layout visually — place blocks, stretch them, then copy
          production-ready <strong>CSS</strong>, <strong>Tailwind</strong> or a full <strong>HTML file</strong>.
        </p>
        <p className="mt-1 text-sm text-slate-500">
          Free · no sign-up · everything runs in your browser · your layout auto-saves locally
        </p>
      </header>

      <section className="mb-5 flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold text-slate-700">Start from a preset:</span>
        {PRESETS.map((p, i) => (
          <button
            key={p.name}
            onClick={() => applyPreset(i)}
            title={p.desc}
            className="rounded-full border border-indigo-200 bg-white px-3 py-1.5 text-sm font-medium text-indigo-700 shadow-sm transition hover:bg-indigo-600 hover:text-white"
          >
            {p.name}
          </button>
        ))}
        <button
          onClick={() => { setState({ cols: 4, rows: 3, gap: 12, padding: 12, items: [] }); setSelectedId(null); }}
          className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-700 hover:text-white"
        >
          Blank canvas
        </button>
      </section>

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <section className="rounded-2xl bg-white p-4 shadow">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold">Canvas</h2>
            <div className="flex items-center gap-3 text-sm text-slate-600">
              <span>{state.items.length} blocks</span>
              <span>{cover}% covered</span>
              {badIds.size > 0 && (
                <span className="rounded bg-red-100 px-2 py-0.5 font-semibold text-red-700">
                  ⚠ {badIds.size} overlapping
                </span>
              )}
            </div>
          </div>

          <div
            className="relative grid rounded-xl bg-slate-50 outline outline-1 outline-slate-200"
            style={{
              gridTemplateColumns: `repeat(${state.cols}, minmax(0,1fr))`,
              gridTemplateRows: `repeat(${state.rows}, minmax(56px,1fr))`,
              gap: state.gap,
              padding: state.padding,
              minHeight: 380,
            }}
          >
            {cells.map(({ col, row }) => (
              <button
                key={`${col}-${row}`}
                aria-label={`Cell column ${col} row ${row}`}
                title={selected ? `Move “${selected.name}” here` : "Click to add a block here"}
                onClick={() => onCellClick(col, row)}
                className="rounded-md border border-dashed border-slate-300 bg-white/60 text-xs text-slate-400 transition hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-600"
                style={{ gridColumn: col, gridRow: row }}
              >
                {col},{row}
              </button>
            ))}
            {state.items.map((item) => (
              <button
                key={item.id}
                onClick={() => setSelectedId(item.id === selectedId ? null : item.id)}
                className={`z-10 flex flex-col items-center justify-center rounded-lg p-2 text-center font-semibold text-white shadow transition ${
                  item.id === selectedId ? "ring-4 ring-slate-900/70" : "hover:brightness-110"
                } ${badIds.has(item.id) ? "outline outline-2 outline-red-500" : ""}`}
                style={{
                  background: item.color,
                  gridColumn: `${item.col} / span ${item.colSpan}`,
                  gridRow: `${item.row} / span ${item.rowSpan}`,
                }}
              >
                <span className="break-words text-sm leading-tight">{item.name}</span>
                <span className="mt-0.5 text-[11px] font-normal opacity-80">
                  {item.colSpan}×{item.rowSpan}
                </span>
              </button>
            ))}
          </div>
          <p className="mt-3 text-sm text-slate-500">
            {selected
              ? `“${selected.name}” selected — click any empty cell to move it, or use the sliders. Click it again to deselect.`
              : "Click an empty cell to add a block there, or click a block to select and edit it."}
          </p>

          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Slider label={`Columns: ${state.cols}`} min={1} max={12} value={state.cols}
              onChange={(v) => update({ cols: v })} />
            <Slider label={`Rows: ${state.rows}`} min={1} max={8} value={state.rows}
              onChange={(v) => update({ rows: v })} />
            <Slider label={`Gap: ${state.gap}px`} min={0} max={48} value={state.gap}
              onChange={(v) => update({ gap: v })} />
            <Slider label={`Padding: ${state.padding}px`} min={0} max={48} value={state.padding}
              onChange={(v) => update({ padding: v })} />
          </div>
        </section>

        <aside className="space-y-5">
          <section className="rounded-2xl bg-white p-4 shadow">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-bold">Blocks</h2>
              <button onClick={() => addItem()} className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700">
                + Add block
              </button>
            </div>
            {state.items.length === 0 ? (
              <p className="text-sm text-slate-500">No blocks yet — click a cell on the canvas to add your first one.</p>
            ) : (
              <ul className="max-h-44 space-y-1 overflow-auto pr-1">
                {state.items.map((item) => (
                  <li key={item.id}>
                    <button
                      onClick={() => setSelectedId(item.id)}
                      className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm ${
                        item.id === selectedId ? "bg-indigo-50 font-semibold text-indigo-800" : "hover:bg-slate-50"
                      }`}
                    >
                      <span className="h-3.5 w-3.5 shrink-0 rounded" style={{ background: item.color }} />
                      <span className="flex-1 truncate">{item.name}</span>
                      <span className="text-xs text-slate-400">c{item.col} r{item.row} · {item.colSpan}×{item.rowSpan}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {selected && (
              <div className="mt-4 border-t border-slate-100 pt-4">
                <label className="mb-1 block text-sm font-semibold" htmlFor="block-name">Selected block name</label>
                <input
                  id="block-name"
                  ref={nameRef}
                  value={selected.name}
                  onChange={(e) => updateItem(selected.id, { name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  maxLength={40}
                />
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <Slider label={`Column start: ${selected.col}`} min={1} max={state.cols} value={selected.col}
                    onChange={(v) => updateItem(selected.id, { col: v })} />
                  <Slider label={`Row start: ${selected.row}`} min={1} max={state.rows} value={selected.row}
                    onChange={(v) => updateItem(selected.id, { row: v })} />
                  <Slider label={`Width (span): ${selected.colSpan}`} min={1} max={state.cols} value={selected.colSpan}
                    onChange={(v) => updateItem(selected.id, { colSpan: v })} />
                  <Slider label={`Height (span): ${selected.rowSpan}`} min={1} max={state.rows} value={selected.rowSpan}
                    onChange={(v) => updateItem(selected.id, { rowSpan: v })} />
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {COLORS.map((c) => (
                    <button
                      key={c}
                      aria-label={`Set colour ${c}`}
                      onClick={() => updateItem(selected.id, { color: c })}
                      className={`h-6 w-6 rounded-full ${selected.color === c ? "ring-2 ring-slate-900 ring-offset-2" : ""}`}
                      style={{ background: c }}
                    />
                  ))}
                  <input
                    type="color"
                    aria-label="Custom colour"
                    value={selected.color}
                    onChange={(e) => updateItem(selected.id, { color: e.target.value })}
                    className="h-6 w-8 cursor-pointer rounded border border-slate-300 bg-white"
                  />
                </div>
                <div className="mt-4 flex gap-2">
                  <button onClick={() => duplicateItem(selected)}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50">
                    Duplicate
                  </button>
                  <button onClick={() => removeItem(selected.id)}
                    className="flex-1 rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700">
                    Delete
                  </button>
                </div>
              </div>
            )}
          </section>

          <section className="rounded-2xl bg-slate-900 p-4 text-white shadow">
            <h2 className="mb-1 font-bold">How it works</h2>
            <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-300">
              <li>Pick a preset or start blank.</li>
              <li>Click cells to add blocks; select one and stretch it with the span sliders.</li>
              <li>Copy the CSS / Tailwind, or download a ready-to-open HTML file.</li>
            </ol>
          </section>
        </aside>
      </div>

      <section className="mt-5 rounded-2xl bg-white p-4 shadow">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1" role="tablist" aria-label="Code format">
            {(["css", "tailwind", "html"] as Tab[]).map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${
                  tab === t ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {t === "css" ? "CSS" : t === "tailwind" ? "Tailwind" : "Full HTML"}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button onClick={copyCode} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
              {copied ? "Copied ✓" : "Copy code"}
            </button>
            <button onClick={downloadHtml} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50">
              Download .html
            </button>
          </div>
        </div>
        <pre className="max-h-96 overflow-auto rounded-xl bg-slate-950 p-4 text-sm leading-relaxed text-emerald-300">
          {code}
        </pre>
        {tab === "tailwind" && (state.cols > 12 || state.items.some((i) => i.colSpan > 12)) && (
          <p className="mt-2 text-sm text-amber-700">Note: Tailwind&apos;s default grid utilities stop at 12 — larger values need arbitrary values like grid-cols-[repeat(14,1fr)].</p>
        )}
      </section>

      <footer className="mt-8 text-center text-sm text-slate-500">
        Built with Next.js, TypeScript and Tailwind CSS · GridForge runs 100% in your browser — no data leaves your device.
      </footer>
    </main>
  );
}

function Slider({ label, min, max, value, onChange }: {
  label: string; min: number; max: number; value: number; onChange: (v: number) => void;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-slate-700">{label}</span>
      <input
        type="range" min={min} max={max} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
      />
    </label>
  );
}
