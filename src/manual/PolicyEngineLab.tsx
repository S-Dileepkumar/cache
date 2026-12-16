import { useEffect, useMemo, useState } from "react";

type Policy = "LRU" | "Tree-PLRU" | "FIFO" | "SRRIP";
type WriteMode = "WB_WA" | "WT_NWA";

interface AccessOp {
  op: "R" | "W";
  tag: number;
  raw: string;
}

interface WaySlot {
  valid: boolean;
  dirty: boolean;
  tag: number | null;
  age: number; // LRU / FIFO counter
  rrpv: number; // 2-bit RRPV for SRRIP (0..3)
}

interface SimState {
  ways: WaySlot[];
  plruBits: [number, number, number]; // binary tree for 4 ways: b0=root, b1=left(0,1), b2=right(2,3)
  hits: number;
  misses: number;
  evictions: number;
  dirtyWritebacks: number;
  busBytes: number;
  lastEvent: string;
  clock: number;
}

const DEFAULT_TRACE = "R 0x100, W 0x100, R 0x200, R 0x300, R 0x400, R 0x100, R 0x500, W 0x200, R 0x600";

function parseTrace(input: string): AccessOp[] {
  return input
    .split(/[,\n;]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((tok) => {
      const m = tok.match(/^([RrWw])\s+(0x[0-9a-fA-F]+|\d+)$/);
      if (!m) return { op: "R" as const, tag: 0, raw: tok };
      const op = m[1].toUpperCase() === "W" ? ("W" as const) : ("R" as const);
      const addr = m[2].toLowerCase().startsWith("0x")
        ? Number.parseInt(m[2], 16)
        : Number.parseInt(m[2], 10);
      return { op, tag: (addr >> 6) & 0xfffff, raw: `${op} 0x${addr.toString(16).toUpperCase()}` };
    });
}

function makeEmpty(): SimState {
  return {
    ways: Array.from({ length: 4 }, () => ({ valid: false, dirty: false, tag: null, age: 0, rrpv: 3 })),
    plruBits: [0, 0, 0],
    hits: 0,
    misses: 0,
    evictions: 0,
    dirtyWritebacks: 0,
    busBytes: 0,
    lastEvent: "Set initialized empty (4-way, 64 B lines).",
    clock: 0,
  };
}

function stepPolicy(prev: SimState, access: AccessOp, policy: Policy, writeMode: WriteMode): SimState {
  const ways = prev.ways.map((w) => ({ ...w }));
  const plruBits: [number, number, number] = [...prev.plruBits] as [number, number, number];
  const clk = prev.clock + 1;
  let { hits, misses, evictions, dirtyWritebacks, busBytes } = prev;
  const hitIdx = ways.findIndex((w) => w.valid && w.tag === access.tag);

  const touchPlru = (way: number) => {
    // Point tree arrows AWAY from MRU way
    if (way < 2) {
      plruBits[0] = 1; // point right
      plruBits[1] = way === 0 ? 1 : 0;
    } else {
      plruBits[0] = 0; // point left
      plruBits[2] = way === 2 ? 1 : 0;
    }
  };

  if (hitIdx !== -1) {
    hits += 1;
    const w = ways[hitIdx];
    if (policy === "LRU") w.age = clk;
    if (policy === "Tree-PLRU") touchPlru(hitIdx);
    if (policy === "SRRIP") w.rrpv = 0;
    if (access.op === "W") {
      if (writeMode === "WB_WA") {
        w.dirty = true;
      } else {
        busBytes += 8; // write-through store beat to L2
      }
    }
    return {
      ways,
      plruBits,
      hits,
      misses,
      evictions,
      dirtyWritebacks,
      busBytes,
      clock: clk,
      lastEvent: `${access.raw}: HIT in Way ${hitIdx}${access.op === "W" && writeMode === "WT_NWA" ? " (+8 B write-through)" : ""}.`,
    };
  }

  // Miss path
  misses += 1;
  if (access.op === "W" && writeMode === "WT_NWA") {
    busBytes += 8; // no-write-allocate: write around cache
    return {
      ways,
      plruBits,
      hits,
      misses,
      evictions,
      dirtyWritebacks,
      busBytes,
      clock: clk,
      lastEvent: `${access.raw}: WRITE MISS (No-Write-Allocate) → bypassed to L2 (+8 B), no line allocated.`,
    };
  }

  // Fill 64 B line
  busBytes += 64;
  let victim = ways.findIndex((w) => !w.valid);
  let evictedDesc = "";

  if (victim === -1) {
    evictions += 1;
    if (policy === "LRU" || policy === "FIFO") {
      victim = ways.reduce((minI, w, i, arr) => (w.age < arr[minI].age ? i : minI), 0);
    } else if (policy === "Tree-PLRU") {
      victim = plruBits[0] === 0 ? (plruBits[1] === 0 ? 0 : 1) : plruBits[2] === 0 ? 2 : 3;
    } else {
      // SRRIP: increment all RRPV until an entry hits 3
      while (!ways.some((w) => w.rrpv >= 3)) {
        for (const w of ways) w.rrpv = Math.min(3, w.rrpv + 1);
      }
      victim = ways.findIndex((w) => w.rrpv >= 3);
    }
    const old = ways[victim];
    if (old.dirty && writeMode === "WB_WA") {
      dirtyWritebacks += 1;
      busBytes += 64;
      evictedDesc = ` Evicted dirty tag 0x${(old.tag ?? 0).toString(16).toUpperCase()} from Way ${victim} (+64 B writeback).`;
    } else {
      evictedDesc = ` Evicted clean tag 0x${(old.tag ?? 0).toString(16).toUpperCase()} from Way ${victim}.`;
    }
  }

  ways[victim] = {
    valid: true,
    dirty: access.op === "W" && writeMode === "WB_WA",
    tag: access.tag,
    age: clk,
    rrpv: 2, // SRRIP inserts with distant-future RRPV = 2 (M-1)
  };
  if (policy === "Tree-PLRU") touchPlru(victim);

  return {
    ways,
    plruBits,
    hits,
    misses,
    evictions,
    dirtyWritebacks,
    busBytes,
    clock: clk,
    lastEvent: `${access.raw}: MISS → allocated Way ${victim} (+64 B refill).${evictedDesc}`,
  };
}

export function PolicyEngineLab() {
  const [traceText, setTraceText] = useState(DEFAULT_TRACE);
  const [policy, setPolicy] = useState<Policy>("Tree-PLRU");
  const [writeMode, setWriteMode] = useState<WriteMode>("WB_WA");
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.25 | 0.5 | 1 | 2>(1);

  const ops = useMemo(() => parseTrace(traceText), [traceText]);

  const snapshots = useMemo(() => {
    const out: SimState[] = [makeEmpty()];
    for (const op of ops) {
      out.push(stepPolicy(out[out.length - 1], op, policy, writeMode));
    }
    return out;
  }, [ops, policy, writeMode]);

  const clampedIdx = Math.min(stepIdx, snapshots.length - 1);
  const cur = snapshots[clampedIdx] ?? snapshots[0];

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setStepIdx((s) => {
        if (s >= snapshots.length - 1) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, Math.round(650 / speed));
    return () => window.clearInterval(id);
  }, [playing, snapshots.length, speed]);

  const hitRate = cur.hits + cur.misses > 0 ? ((cur.hits / (cur.hits + cur.misses)) * 100).toFixed(1) : "0.0";

  return (
    <section id="lab-policy" className="scroll-mt-24 my-10 rounded-lg border border-accent/40 bg-surface">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-border px-4 py-4">
        <div>
          <p className="font-mono text-[0.7rem] tracking-[0.16em] text-accent uppercase">
            Module 3 lab — Replacement &amp; write-policy engine
          </p>
          <h3 className="text-xl font-semibold text-fg">Cycle-by-cycle replacement &amp; write-policy simulator</h3>
          <p className="max-w-2xl text-sm text-muted">
            Single 4-way set, 64 B lines. Compare LRU, Tree-PLRU, FIFO, and SRRIP under Write-Back + Write-Allocate versus Write-Through + No-Write-Allocate.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded border border-border bg-bg p-0.5 font-mono text-[0.68rem]" role="group" aria-label="Playback speed">
            {([0.25, 0.5, 1, 2] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSpeed(sp)}
                className={`whitespace-nowrap rounded px-2 py-1 tabular-nums ${
                  speed === sp ? "bg-accent text-accent-fg font-semibold" : "text-muted hover:text-fg"
                }`}
              >
                {sp}×
              </button>
            ))}
          </div>
          <p className="font-mono text-xs text-muted tabular-nums">
            access {clampedIdx}/{ops.length}
          </p>
        </div>
      </header>

      <div className="grid gap-3 border-b border-border px-4 py-4 lg:grid-cols-3">
        <label className="block lg:col-span-2">
          <span className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">Access trace (R/W addr)</span>
          <input
            value={traceText}
            onChange={(e) => {
              setPlaying(false);
              setStepIdx(0);
              setTraceText(e.target.value);
            }}
            className="mt-1 min-h-10 w-full rounded-md border border-border bg-bg px-3 font-mono text-xs text-fg outline-none focus:border-accent"
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">Replacement</span>
            <select
              value={policy}
              onChange={(e) => {
                setPlaying(false);
                setPolicy(e.target.value as Policy);
              }}
              className="mt-1 min-h-10 w-full rounded-md border border-border bg-bg px-2 font-mono text-xs text-fg"
            >
              {(["LRU", "Tree-PLRU", "FIFO", "SRRIP"] as Policy[]).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">Write Policy</span>
            <select
              value={writeMode}
              onChange={(e) => {
                setPlaying(false);
                setWriteMode(e.target.value as WriteMode);
              }}
              className="mt-1 min-h-10 w-full rounded-md border border-border bg-bg px-2 font-mono text-xs text-fg"
            >
              <option value="WB_WA">WB + WA</option>
              <option value="WT_NWA">WT + NWA</option>
            </select>
          </label>
        </div>
      </div>

      {/* Trace ribbon */}
      <div className="flex flex-wrap gap-1.5 px-4 pt-3">
        {ops.map((op, i) => {
          const done = i < clampedIdx;
          const active = i === clampedIdx - 1;
          return (
            <button
              key={`${op.raw}-${i}`}
              type="button"
              onClick={() => {
                setPlaying(false);
                setStepIdx(i + 1);
              }}
              className={`rounded border px-2 py-1 font-mono text-xs ${
                active
                  ? "border-accent bg-accent text-accent-fg font-semibold"
                  : done
                    ? "border-border bg-surface-2 text-fg"
                    : "border-border bg-bg text-muted"
              }`}
            >
              {op.raw}
            </button>
          );
        })}
      </div>

      {/* Way array + Tree-PLRU view */}
      <div className="grid gap-4 p-4 lg:grid-cols-3">
        <div className="grid gap-2 sm:grid-cols-2 lg:col-span-2">
          {cur.ways.map((w, idx) => (
            <div key={idx} className="rounded-md border border-border bg-bg px-3 py-2.5 font-mono text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-fg">Way {idx}</span>
                <span className="flex gap-2">
                  <span className={w.valid ? "text-good" : "text-muted"}>V={w.valid ? 1 : 0}</span>
                  <span className={w.dirty ? "text-bad" : "text-muted"}>D={w.dirty ? 1 : 0}</span>
                </span>
              </div>
              <p className="mt-1 text-muted">
                Line Tag: <span className="text-fg">{w.tag !== null ? `0x${w.tag.toString(16).toUpperCase()}` : "EMPTY"}</span>
              </p>
              <p className="mt-1 text-muted">
                {policy === "SRRIP"
                  ? `RRPV=${w.rrpv} (evict @ 3)`
                  : policy === "Tree-PLRU"
                    ? `PLRU path: b0=${cur.plruBits[0]}, ${idx < 2 ? `b1=${cur.plruBits[1]}` : `b2=${cur.plruBits[2]}`}`
                    : `${policy === "FIFO" ? "Fill" : "Use"} clk=${w.age}`}
              </p>
            </div>
          ))}
        </div>

        <div className="rounded-md border border-border bg-bg p-3">
          {policy === "Tree-PLRU" ? (
            <>
              <p className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">
                Tree-PLRU Victim Pointer (3 bits)
              </p>
              <svg viewBox="0 0 240 128" className="mt-2 h-auto w-full" role="img" aria-label="Tree-PLRU state">
                {(() => {
                  const nextVictim =
                    cur.plruBits[0] === 0 ? (cur.plruBits[1] === 0 ? 0 : 1) : cur.plruBits[2] === 0 ? 2 : 3;
                  return (
                    <>
                      <line x1="120" y1="26" x2="65" y2="62" stroke={cur.plruBits[0] === 0 ? "var(--color-accent)" : "var(--color-border)"} strokeWidth={cur.plruBits[0] === 0 ? 2.6 : 1.2} />
                      <line x1="120" y1="26" x2="175" y2="62" stroke={cur.plruBits[0] === 1 ? "var(--color-accent)" : "var(--color-border)"} strokeWidth={cur.plruBits[0] === 1 ? 2.6 : 1.2} />
                      <line x1="65" y1="62" x2="35" y2="98" stroke={cur.plruBits[1] === 0 ? "var(--color-trace-bl)" : "var(--color-border)"} strokeWidth={cur.plruBits[1] === 0 ? 2.2 : 1.2} />
                      <line x1="65" y1="62" x2="95" y2="98" stroke={cur.plruBits[1] === 1 ? "var(--color-trace-bl)" : "var(--color-border)"} strokeWidth={cur.plruBits[1] === 1 ? 2.2 : 1.2} />
                      <line x1="175" y1="62" x2="145" y2="98" stroke={cur.plruBits[2] === 0 ? "var(--color-trace-bl)" : "var(--color-border)"} strokeWidth={cur.plruBits[2] === 0 ? 2.2 : 1.2} />
                      <line x1="175" y1="62" x2="205" y2="98" stroke={cur.plruBits[2] === 1 ? "var(--color-trace-bl)" : "var(--color-border)"} strokeWidth={cur.plruBits[2] === 1 ? 2.2 : 1.2} />
                      <circle cx="120" cy="24" r="13" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
                      <text x="120" y="28" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
                        b0={cur.plruBits[0]}
                      </text>
                      <circle cx="65" cy="62" r="12" fill="var(--color-surface-2)" stroke="var(--color-border)" />
                      <text x="65" y="66" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
                        b1={cur.plruBits[1]}
                      </text>
                      <circle cx="175" cy="62" r="12" fill="var(--color-surface-2)" stroke="var(--color-border)" />
                      <text x="175" y="66" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
                        b2={cur.plruBits[2]}
                      </text>
                      {[
                        [35, "W0", 0],
                        [95, "W1", 1],
                        [145, "W2", 2],
                        [205, "W3", 3],
                      ].map(([x, lbl, idx]) => {
                        const vic = Number(idx) === nextVictim;
                        return (
                          <g key={String(lbl)}>
                            <rect
                              x={Number(x) - 16}
                              y="102"
                              width="32"
                              height="18"
                              rx="3"
                              fill={vic ? "var(--color-bad)" : "var(--color-surface-2)"}
                              fillOpacity={vic ? 0.2 : 1}
                              stroke={vic ? "var(--color-bad)" : "var(--color-border)"}
                            />
                            <text x={Number(x)} y="114" textAnchor="middle" fill={vic ? "var(--color-bad)" : "var(--color-muted)"} fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                              {lbl}{vic ? "*" : ""}
                            </text>
                          </g>
                        );
                      })}
                    </>
                  );
                })()}
              </svg>
            </>
          ) : policy === "SRRIP" ? (
            <>
              <p className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">
                SRRIP Prediction Ladder (Evict RRPV=3)
              </p>
              <svg viewBox="0 0 240 128" className="mt-2 h-auto w-full" role="img" aria-label="SRRIP RRPV ladder">
                {[0, 1, 2, 3].map((idx) => {
                  const w = cur.ways[idx];
                  const barH = 16 + w.rrpv * 20;
                  const y = 100 - barH;
                  const col = w.rrpv >= 3 ? "var(--color-bad)" : w.rrpv === 0 ? "var(--color-good)" : "var(--color-trace-bl)";
                  return (
                    <g key={idx}>
                      <rect x={22 + idx * 54} y={y} width="38" height={barH} rx="4" fill={col} fillOpacity="0.24" stroke={col} />
                      <text x={41 + idx * 54} y={y + 13} textAnchor="middle" fill={col} fontSize="10" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
                        R={w.rrpv}
                      </text>
                      <text x={41 + idx * 54} y="116" textAnchor="middle" fill="var(--color-muted)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                        W{idx}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </>
          ) : (
            <>
              <p className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">
                {policy} Age Order (Lowest Clk = Victim)
              </p>
              <svg viewBox="0 0 240 128" className="mt-2 h-auto w-full" role="img" aria-label="LRU FIFO age order">
                {[...cur.ways]
                  .map((w, idx) => ({ ...w, idx }))
                  .sort((a, b) => b.age - a.age)
                  .map((w, rank) => {
                    const y = 10 + rank * 28;
                    const isVic = rank === 3;
                    const col = isVic ? "var(--color-bad)" : rank === 0 ? "var(--color-good)" : "var(--color-trace-bl)";
                    return (
                      <g key={w.idx}>
                        <rect x="12" y={y} width="216" height="22" rx="4" fill={col} fillOpacity="0.16" stroke={col} />
                        <text x="22" y={y + 14.5} fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                          {rank === 0 ? "MRU" : isVic ? "VICTIM" : `#${rank + 1}`} · W{w.idx} ({w.tag !== null ? `0x${w.tag.toString(16).toUpperCase()}` : "EMP"})
                        </text>
                        <text x="218" y={y + 14.5} textAnchor="end" fill={col} fontSize="9" fontFamily="IBM Plex Mono, monospace">
                          t={w.age}
                        </text>
                      </g>
                    );
                  })}
              </svg>
            </>
          )}
        </div>
      </div>

      {/* Live L2 Bus Traffic & Hit/Miss Visual Bar */}
      <div className="px-4 pb-3">
        <div className="rounded-md border border-border bg-bg p-3">
          {(() => {
            const totalAcc = Math.max(1, cur.hits + cur.misses);
            const hitW = Math.round((cur.hits / totalAcc) * 280);
            const refillBytes = cur.misses > 0 ? Math.max(0, cur.busBytes - cur.dirtyWritebacks * 64 - (writeMode === "WT_NWA" ? cur.hits * 0 : 0)) : 0;
            const wbBytes = cur.dirtyWritebacks * 64;
            const maxBus = Math.max(64, cur.busBytes);
            const refW = Math.round((refillBytes / maxBus) * 280);
            const wbW = Math.round((wbBytes / maxBus) * 280);
            return (
              <svg viewBox="0 0 640 46" className="h-auto w-full" role="img" aria-label="Hit rate and bus traffic telemetry bars">
                <text x="8" y="14" fill="var(--color-muted)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
                  HIT / MISS RATIO ({cur.hits}H / {cur.misses}M)
                </text>
                <rect x="8" y="20" width="280" height="16" rx="3" fill="var(--color-bad)" fillOpacity="0.22" stroke="var(--color-bad)" />
                <rect x="8" y="20" width={hitW} height="16" rx="3" fill="var(--color-good)" fillOpacity="0.32" stroke="var(--color-good)" />
                <text x="148" y="31" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
                  {hitRate}% Hits
                </text>

                <text x="340" y="14" fill="var(--color-muted)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
                  L2 BUS TRAFFIC ({cur.busBytes} B = Refill/WT + {wbBytes} B Dirty WB)
                </text>
                <rect x="340" y="20" width="280" height="16" rx="3" fill="var(--color-surface-2)" stroke="var(--color-border)" />
                {cur.busBytes > 0 ? (
                  <>
                    <rect x="340" y="20" width={Math.max(4, refW)} height="16" rx="2" fill="var(--color-trace-bl)" fillOpacity="0.4" />
                    {wbBytes > 0 ? (
                      <rect x={340 + refW} y="20" width={Math.max(4, wbW)} height="16" rx="2" fill="var(--color-bad)" fillOpacity="0.45" />
                    ) : null}
                  </>
                ) : null}
                <text x="480" y="31" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
                  {cur.busBytes} Bytes Total
                </text>
              </svg>
            );
          })()}
        </div>
      </div>

      <div className="grid gap-3 px-4 pb-2 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["HITS / MISSES", `${cur.hits} / ${cur.misses} (${hitRate}%)`],
          ["EVICTIONS", `${cur.evictions}`],
          ["DIRTY WRITEBACKS", `${cur.dirtyWritebacks}`],
          ["L2 BUS TRAFFIC", `${cur.busBytes} B`],
        ].map(([k, v]) => (
          <div key={k} className="rounded-md border border-border bg-bg px-3 py-2">
            <p className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">{k}</p>
            <p className="font-mono text-base text-fg">{v}</p>
          </div>
        ))}
      </div>

      <p className="px-4 py-3 text-sm leading-relaxed text-fg">{cur.lastEvent}</p>

      <div className="flex flex-wrap gap-2 border-t border-border px-4 py-4">
        <button
          type="button"
          className="min-h-11 rounded-md border border-border bg-surface-2 px-4 text-sm text-fg"
          onClick={() => {
            setPlaying(false);
            setStepIdx(0);
          }}
        >
          Reset
        </button>
        <button
          type="button"
          className="min-h-11 rounded-md border border-border bg-surface-2 px-4 text-sm text-fg"
          onClick={() => {
            setPlaying(false);
            setStepIdx((n) => Math.min(snapshots.length - 1, n + 1));
          }}
        >
          Step Forward
        </button>
        <button
          type="button"
          className="min-h-11 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg"
          onClick={() => {
            if (stepIdx >= snapshots.length - 1) setStepIdx(0);
            setPlaying((p) => !p);
          }}
        >
          {playing ? "Pause" : "Auto-Play"}
        </button>
      </div>
    </section>
  );
}
