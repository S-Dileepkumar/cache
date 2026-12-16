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
    }, 650);
    return () => window.clearInterval(id);
  }, [playing, snapshots.length]);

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
        <p className="font-mono text-xs text-muted">
          access {clampedIdx}/{ops.length}
        </p>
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
          <p className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">
            Tree-PLRU Binary State (3 bits)
          </p>
          <svg viewBox="0 0 240 125" className="mt-2 h-auto w-full" role="img" aria-label="Tree-PLRU state">
            <line x1="120" y1="26" x2="65" y2="62" stroke={cur.plruBits[0] === 0 ? "var(--color-accent)" : "var(--color-border)"} strokeWidth={cur.plruBits[0] === 0 ? 2.5 : 1.2} />
            <line x1="120" y1="26" x2="175" y2="62" stroke={cur.plruBits[0] === 1 ? "var(--color-accent)" : "var(--color-border)"} strokeWidth={cur.plruBits[0] === 1 ? 2.5 : 1.2} />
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
              [35, "W0"],
              [95, "W1"],
              [145, "W2"],
              [205, "W3"],
            ].map(([x, lbl]) => (
              <text key={String(lbl)} x={Number(x)} y="116" textAnchor="middle" fill="var(--color-muted)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
                {lbl}
              </text>
            ))}
          </svg>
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
