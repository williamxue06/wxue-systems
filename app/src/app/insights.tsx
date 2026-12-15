"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Entry } from "../lib/log";
import { exerciseNames, progressPoints, weeklyStats, type ProgressPoint } from "../lib/stats";

const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 });
const dayLabel = (day: string, withYear = false) =>
  new Date(`${day}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", ...(withYear ? { year: "numeric" } : {}) });

/** S9: this week's totals, Monday to Sunday. */
export function WeeklyStatsCard({ entries }: { entries: Entry[] }) {
  const s = weeklyStats(entries);
  const tiles = [
    { label: "Workouts", value: fmt(s.workouts), note: s.workouts === 1 ? "day trained" : "days trained" },
    { label: "Sets", value: fmt(s.sets), note: "logged" },
    { label: "Reps", value: fmt(s.reps), note: "total" },
    { label: "Volume", value: fmt(s.volumeLb), note: "lb (weight × reps)" },
  ];
  return <section className="insight-card" aria-labelledby="week-title">
    <p className="eyebrow">THIS WEEK</p>
    <h2 id="week-title">Weekly stats</h2>
    <p className="muted">{dayLabel(s.start)} – {dayLabel(s.end, true)} (Monday to Sunday)</p>
    <dl className="stat-tiles">
      {tiles.map(t => <div key={t.label} className="stat-tile"><dt>{t.label}</dt><dd><strong>{t.value}</strong><span>{t.note}</span></dd></div>)}
    </dl>
  </section>;
}

/** Rounds the axis to clean steps so ticks read 100 / 120 / 140, not 103.7. */
function niceTicks(min: number, max: number, count = 4): number[] {
  if (min === max) { min = Math.max(0, min - 10); max = max + 10; }
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw) ?? raw;
  const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v * 100) / 100);
  return ticks;
}

const H = 240, PAD = { top: 16, right: 64, bottom: 28, left: 44 };

function Chart({ points, name }: { points: ProgressPoint[]; name: string }) {
  const [active, setActive] = useState<number | null>(null);
  // Draw at the real on-screen width so 13px labels stay 13px on a phone instead of shrinking with the SVG.
  const wrap = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(600);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const measure = () => setW(Math.max(260, Math.round(el.clientWidth)));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const ticks = niceTicks(Math.min(...points.map(p => p.weightLb)), Math.max(...points.map(p => p.weightLb)));
  const yMin = ticks[0], yMax = ticks.at(-1)!;
  const plotW = W - PAD.left - PAD.right, plotH = H - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
  const y = (v: number) => PAD.top + plotH - ((v - yMin) / (yMax - yMin || 1)) * plotH;
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.weightLb).toFixed(1)}`).join(" ");
  const last = points.length - 1;
  const showMarkers = points.length <= 24;

  // The crosshair snaps to the nearest day, so a reader aims at a date, not at a 2px line.
  function pick(clientX: number, svg: SVGSVGElement) {
    const box = svg.getBoundingClientRect();
    const sx = ((clientX - box.left) / box.width) * W;
    let best = 0;
    points.forEach((_, i) => { if (Math.abs(x(i) - sx) < Math.abs(x(best) - sx)) best = i; });
    setActive(best);
  }
  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowRight") { setActive(a => Math.min(last, (a ?? -1) + 1)); e.preventDefault(); }
    if (e.key === "ArrowLeft") { setActive(a => Math.max(0, (a ?? last + 1) - 1)); e.preventDefault(); }
    if (e.key === "Escape") setActive(null);
  }
  const a = active === null ? null : points[active];
  const first = points[0], end = points[last];
  const summary = points.length === 1
    ? `${name}: one day logged, ${fmt(end.weightLb)} lb on ${dayLabel(end.day, true)}.`
    : `${name}: heaviest set per day from ${dayLabel(first.day, true)} (${fmt(first.weightLb)} lb) to ${dayLabel(end.day, true)} (${fmt(end.weightLb)} lb), ${points.length} days.`;

  return <div className="chart-wrap" ref={wrap}>
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="progress-chart" role="img" aria-label={summary} tabIndex={0}
      onPointerMove={e => pick(e.clientX, e.currentTarget)} onPointerDown={e => pick(e.clientX, e.currentTarget)}
      onPointerLeave={e => { if (e.pointerType === "mouse") setActive(null); }} onKeyDown={onKey} onBlur={() => setActive(null)}>
      {ticks.map(t => <g key={t}>
        <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="grid" />
        <text x={PAD.left - 8} y={y(t)} className="axis" textAnchor="end" dominantBaseline="middle">{fmt(t)}</text>
      </g>)}
      <text x={PAD.left} y={H - 6} className="axis" textAnchor="start">{dayLabel(first.day)}</text>
      {last > 0 && <text x={W - PAD.right} y={H - 6} className="axis" textAnchor="end">{dayLabel(end.day)}</text>}
      {a && <line x1={x(active!)} x2={x(active!)} y1={PAD.top} y2={PAD.top + plotH} className="crosshair" />}
      {last > 0 && <path d={path} className="series" />}
      {points.map((p, i) => (showMarkers || i === last || i === active) &&
        <circle key={p.day} cx={x(i)} cy={y(p.weightLb)} r={i === active ? 6 : 4} className="marker" />)}
      <text x={x(last) + 10} y={y(end.weightLb)} className="end-label" dominantBaseline="middle">{fmt(end.weightLb)} lb</text>
    </svg>
    <div className="chart-tooltip" aria-live="polite">
      {a ? <><strong>{dayLabel(a.day, true)}</strong> · {fmt(a.weightLb)} lb × {a.reps} reps</>
        : <span className="muted">Tap or hover the chart (or focus it and use arrow keys) to see each day.</span>}
    </div>
  </div>;
}

/** S8: weight over time for one exercise. */
export function ProgressCard({ entries }: { entries: Entry[] }) {
  const names = useMemo(() => exerciseNames(entries), [entries]);
  const [chosen, setChosen] = useState("");
  const name = names.find(n => n === chosen) ?? names[0] ?? "";
  const points = useMemo(() => (name ? progressPoints(entries, name) : []), [entries, name]);

  return <section className="insight-card" aria-labelledby="progress-title">
    <p className="eyebrow">PROGRESS</p>
    <h2 id="progress-title">Weight over time</h2>
    {!names.length ? <p className="muted">Log a set to see your progress here.</p> : <>
      <label htmlFor="progress-exercise">Exercise</label>
      <select id="progress-exercise" value={name} onChange={e => setChosen(e.target.value)}>
        {names.map(n => <option key={n} value={n}>{n}</option>)}
      </select>
      <p className="muted">Heaviest set each day, in lb.</p>
      <Chart key={name} points={points} name={name} />
      <details className="chart-table">
        <summary>Show as table</summary>
        <table>
          <thead><tr><th scope="col">Day</th><th scope="col">Heaviest (lb)</th><th scope="col">Reps</th></tr></thead>
          <tbody>{[...points].reverse().map(p => <tr key={p.day}><td>{dayLabel(p.day, true)}</td><td>{fmt(p.weightLb)}</td><td>{p.reps}</td></tr>)}</tbody>
        </table>
      </details>
    </>}
  </section>;
}
