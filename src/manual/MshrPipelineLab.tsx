import { useEffect, useRef, useState } from "react";

interface MshrEntry {
  id: number;
  valid: boolean;
  lineAddr: string;
  primaryRob: string;
  coalesced: string[];
  remainingCycles: number;
}

interface SbEntry {
  id: number;
  addr: string;
  byteMask: string;
  data: string;
  committed: boolean;
}

interface PacketSpec {
  id: string;
  label: string;
  from: [number, number];
  to: [number, number];
  color: string;
  phase: 0 | 1;
}

interface CycleFrame {
  cycle: number;
  shortTag: string;
  event: string;
  pipeOp: string;
  l1Status: string;
  sbHit: boolean;
  l2Active: boolean;
  l1Active: boolean;
  mshrActive: boolean;
  sbActive: boolean;
  muxActive: boolean;
  l2Progress: number; // 0..1 fill countdown progress
  activeWires: string[];
  packets: PacketSpec[];
  mshrs: MshrEntry[];
  sb: SbEntry[];
  completed: string[];
}

const NODE_XY = {
  rob: [68, 56] as [number, number],
  agu: [176, 56] as [number, number],
  l1d: [316, 56] as [number, number],
  mshr: [316, 146] as [number, number],
  l2: [536, 146] as [number, number],
  sb: [316, 214] as [number, number],
  mux: [536, 56] as [number, number],
};

const FRAMES: CycleFrame[] = [
  {
    cycle: 0,
    shortTag: "IDLE",
    event: "Idle pipeline. Store Buffer holds one uncommitted store (ROB#11: ST 0x2000 [0xFF] = 0xCAFE_BABE).",
    pipeOp: "—",
    l1Status: "IDLE",
    sbHit: false,
    l2Active: false,
    l1Active: false,
    mshrActive: false,
    sbActive: true,
    muxActive: false,
    l2Progress: 0,
    activeWires: [],
    packets: [],
    mshrs: [
      { id: 0, valid: false, lineAddr: "—", primaryRob: "—", coalesced: [], remainingCycles: 0 },
      { id: 1, valid: false, lineAddr: "—", primaryRob: "—", coalesced: [], remainingCycles: 0 },
    ],
    sb: [{ id: 0, addr: "0x2000", byteMask: "1111_0000", data: "0xCAFE_BABE", committed: false }],
    completed: [],
  },
  {
    cycle: 1,
    shortTag: "MISS ALLOC",
    event: "ROB#12 issues LD 0x1000 (Line 0x1000). L1D tag compare misses → allocates MSHR #0 (Primary Miss, 4-cycle L2 latency).",
    pipeOp: "ROB#12 LD 0x1000",
    l1Status: "MISS → MSHR#0 ALLOC",
    sbHit: false,
    l2Active: true,
    l1Active: true,
    mshrActive: true,
    sbActive: false,
    muxActive: false,
    l2Progress: 0.15,
    activeWires: ["rob-agu", "agu-l1d", "l1d-mshr", "mshr-l2"],
    packets: [
      { id: "p1", label: "LD 0x1000", from: NODE_XY.rob, to: NODE_XY.l1d, color: "var(--color-trace-bl)", phase: 0 },
      { id: "p2", label: "Alloc MSHR#0", from: NODE_XY.l1d, to: NODE_XY.mshr, color: "var(--color-bad)", phase: 1 },
      { id: "p3", label: "L2 RdLine", from: NODE_XY.mshr, to: NODE_XY.l2, color: "var(--color-accent)", phase: 1 },
    ],
    mshrs: [
      { id: 0, valid: true, lineAddr: "0x1000", primaryRob: "ROB#12 (+0x00)", coalesced: [], remainingCycles: 4 },
      { id: 1, valid: false, lineAddr: "—", primaryRob: "—", coalesced: [], remainingCycles: 0 },
    ],
    sb: [{ id: 0, addr: "0x2000", byteMask: "1111_0000", data: "0xCAFE_BABE", committed: false }],
    completed: [],
  },
  {
    cycle: 2,
    shortTag: "HIT-UNDER-MISS",
    event: "Hit-Under-Miss! While MSHR#0 waits on L2, ROB#13 issues LD 0x3040. Non-blocking L1D tag array hits → completes immediately!",
    pipeOp: "ROB#13 LD 0x3040",
    l1Status: "HIT UNDER MISS",
    sbHit: false,
    l2Active: true,
    l1Active: true,
    mshrActive: true,
    sbActive: false,
    muxActive: true,
    l2Progress: 0.4,
    activeWires: ["rob-agu", "agu-l1d", "l1d-mux", "mshr-l2"],
    packets: [
      { id: "p1", label: "LD 0x3040", from: NODE_XY.agu, to: NODE_XY.l1d, color: "var(--color-good)", phase: 0 },
      { id: "p2", label: "L1 Hit → PRF", from: NODE_XY.l1d, to: NODE_XY.mux, color: "var(--color-good)", phase: 1 },
    ],
    mshrs: [
      { id: 0, valid: true, lineAddr: "0x1000", primaryRob: "ROB#12 (+0x00)", coalesced: [], remainingCycles: 3 },
      { id: 1, valid: false, lineAddr: "—", primaryRob: "—", coalesced: [], remainingCycles: 0 },
    ],
    sb: [{ id: 0, addr: "0x2000", byteMask: "1111_0000", data: "0xCAFE_BABE", committed: false }],
    completed: ["ROB#13 (L1 Hit)"],
  },
  {
    cycle: 3,
    shortTag: "COALESCE",
    event: "Secondary Miss Coalescing! ROB#14 issues LD 0x1018 (same 64 B line 0x1000). MSHR CAM matches MSHR#0 — merges as sub-entry without issuing a duplicate L2 request!",
    pipeOp: "ROB#14 LD 0x1018",
    l1Status: "COALESCED → MSHR#0",
    sbHit: false,
    l2Active: true,
    l1Active: true,
    mshrActive: true,
    sbActive: false,
    muxActive: false,
    l2Progress: 0.65,
    activeWires: ["rob-agu", "agu-l1d", "l1d-mshr"],
    packets: [
      { id: "p1", label: "LD 0x1018", from: NODE_XY.agu, to: NODE_XY.l1d, color: "var(--color-trace-blb)", phase: 0 },
      { id: "p2", label: "CAM Hit → Merge", from: NODE_XY.l1d, to: NODE_XY.mshr, color: "var(--color-trace-blb)", phase: 1 },
    ],
    mshrs: [
      { id: 0, valid: true, lineAddr: "0x1000", primaryRob: "ROB#12 (+0x00)", coalesced: ["ROB#14 (+0x18)"], remainingCycles: 2 },
      { id: 1, valid: false, lineAddr: "—", primaryRob: "—", coalesced: [], remainingCycles: 0 },
    ],
    sb: [{ id: 0, addr: "0x2000", byteMask: "1111_0000", data: "0xCAFE_BABE", committed: false }],
    completed: ["ROB#13 (L1 Hit)"],
  },
  {
    cycle: 4,
    shortTag: "SB FORWARD",
    event: "Store-to-Load Forwarding! ROB#15 issues LD 0x2000 [mask 1111_0000]. L1D misses/stale, but Store Buffer CAM matches addr + superset byte-mask → forwards 0xCAFE_BABE directly!",
    pipeOp: "ROB#15 LD 0x2000",
    l1Status: "SB FORWARD HIT",
    sbHit: true,
    l2Active: true,
    l1Active: false,
    mshrActive: true,
    sbActive: true,
    muxActive: true,
    l2Progress: 0.88,
    activeWires: ["rob-agu", "agu-sb", "sb-mux"],
    packets: [
      { id: "p1", label: "LD 0x2000", from: NODE_XY.agu, to: NODE_XY.sb, color: "var(--color-accent)", phase: 0 },
      { id: "p2", label: "0xCAFE_BABE", from: NODE_XY.sb, to: NODE_XY.mux, color: "var(--color-good)", phase: 1 },
    ],
    mshrs: [
      { id: 0, valid: true, lineAddr: "0x1000", primaryRob: "ROB#12 (+0x00)", coalesced: ["ROB#14 (+0x18)"], remainingCycles: 1 },
      { id: 1, valid: false, lineAddr: "—", primaryRob: "—", coalesced: [], remainingCycles: 0 },
    ],
    sb: [{ id: 0, addr: "0x2000", byteMask: "1111_0000", data: "0xCAFE_BABE", committed: true }],
    completed: ["ROB#13 (L1 Hit)", "ROB#15 (SB Forward)"],
  },
  {
    cycle: 5,
    shortTag: "REFILL + DRAIN",
    event: "L2 Line Fill returns 64 B for 0x1000! Critical-word bypass wakes ROB#12 and coalesced ROB#14 simultaneously; MSHR#0 retires; committed SB#0 drains to L1D.",
    pipeOp: "REFILL 0x1000 + SB DRAIN",
    l1Status: "REFILL COMPLETE",
    sbHit: false,
    l2Active: true,
    l1Active: true,
    mshrActive: true,
    sbActive: true,
    muxActive: true,
    l2Progress: 1,
    activeWires: ["mshr-l2", "mshr-mux", "sb-l1d", "l1d-mshr"],
    packets: [
      { id: "p1", label: "64B Fill", from: NODE_XY.l2, to: NODE_XY.mshr, color: "var(--color-good)", phase: 0 },
      { id: "p2", label: "Wake #12,#14", from: NODE_XY.mshr, to: NODE_XY.mux, color: "var(--color-good)", phase: 1 },
      { id: "p3", label: "SB Drain", from: NODE_XY.sb, to: NODE_XY.l1d, color: "var(--color-accent)", phase: 1 },
    ],
    mshrs: [
      { id: 0, valid: false, lineAddr: "—", primaryRob: "—", coalesced: [], remainingCycles: 0 },
      { id: 1, valid: false, lineAddr: "—", primaryRob: "—", coalesced: [], remainingCycles: 0 },
    ],
    sb: [],
    completed: ["ROB#13 (L1 Hit)", "ROB#15 (SB Forward)", "ROB#12 (Fill Bypass)", "ROB#14 (Coalesced)"],
  },
];

export function MshrPipelineLab() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.25 | 0.5 | 1 | 2>(1);
  const [animT, setAnimT] = useState(1); // 0..1 across 2 phases
  const rafRef = useRef<number | null>(null);

  const cur = FRAMES[step] ?? FRAMES[0];

  const triggerCycleAnim = (nextCycle: number) => {
    setStep(nextCycle);
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    const frame = FRAMES[nextCycle];
    if (!frame || frame.packets.length === 0) {
      setAnimT(1);
      return;
    }
    setAnimT(0);
    const duration = Math.round(920 / speed);
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      setAnimT(p);
      if (p < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setStep((s) => {
        if (s >= FRAMES.length - 1) {
          setPlaying(false);
          return s;
        }
        const nxt = s + 1;
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
        setAnimT(0);
        const duration = Math.round(920 / speed);
        const t0 = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - t0) / duration);
          setAnimT(p);
          if (p < 1) {
            rafRef.current = requestAnimationFrame(tick);
          } else {
            rafRef.current = null;
          }
        };
        rafRef.current = requestAnimationFrame(tick);
        return nxt;
      });
    }, Math.round(1250 / speed));
    return () => window.clearInterval(id);
  }, [playing, speed]);

  const wireOn = (id: string) => cur.activeWires.includes(id);

  return (
    <section id="lab-mshr" className="scroll-mt-24 my-10 rounded-lg border border-accent/40 bg-surface">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-border px-4 py-4">
        <div>
          <p className="font-mono text-[0.7rem] tracking-[0.16em] text-accent uppercase">
            Module 4 lab — Non-blocking cache, MSHR &amp; store buffer
          </p>
          <h3 className="text-xl font-semibold text-fg">Hit-under-miss, MSHR coalescing &amp; store-to-load forwarding</h3>
          <p className="max-w-2xl text-sm text-muted">
            Step through a 6-cycle out-of-order memory trace with live datapath packet animation: primary miss allocation, hit-under-miss, secondary miss coalescing, and byte-masked Store Buffer forwarding.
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
          <p className="font-mono text-xs text-muted">
            cycle {cur.cycle} / {FRAMES.length - 1} · {cur.shortTag}
          </p>
        </div>
      </header>

      <div className="flex flex-wrap gap-1.5 px-4 pt-3">
        {FRAMES.map((f) => (
          <button
            key={f.cycle}
            type="button"
            onClick={() => {
              setPlaying(false);
              triggerCycleAnim(f.cycle);
            }}
            className={`min-h-9 rounded border px-3 font-mono text-xs transition-colors ${
              step === f.cycle ? "border-accent bg-accent text-accent-fg font-semibold" : "border-border bg-surface-2 text-fg hover:border-accent"
            }`}
          >
            C{f.cycle} · {f.shortTag}
          </button>
        ))}
      </div>

      {/* Live Animated Non-Blocking Datapath SVG */}
      <div className="px-4 pt-4">
        <div className="rounded-md border border-border bg-bg p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">
            <span>Animated Non-Blocking L1D / MSHR / Store-Buffer Datapath</span>
            <span className="text-accent">{cur.l1Status}</span>
          </div>
          <svg viewBox="0 0 640 250" className="h-auto w-full" role="img" aria-label="Animated MSHR and Store Buffer datapath">
            <defs>
              <marker id="mshr-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-muted)" />
              </marker>
            </defs>

            {/* Connecting wires */}
            <line
              x1={NODE_XY.rob[0] + 38}
              y1={NODE_XY.rob[1]}
              x2={NODE_XY.agu[0] - 38}
              y2={NODE_XY.agu[1]}
              stroke={wireOn("rob-agu") ? "var(--color-trace-bl)" : "var(--color-border)"}
              strokeWidth={wireOn("rob-agu") ? 2.8 : 1.4}
              markerEnd="url(#mshr-arrow)"
            />
            <line
              x1={NODE_XY.agu[0] + 40}
              y1={NODE_XY.agu[1]}
              x2={NODE_XY.l1d[0] - 66}
              y2={NODE_XY.l1d[1]}
              stroke={wireOn("agu-l1d") ? "var(--color-trace-bl)" : "var(--color-border)"}
              strokeWidth={wireOn("agu-l1d") ? 2.8 : 1.4}
              markerEnd="url(#mshr-arrow)"
            />
            <path
              d={`M ${NODE_XY.agu[0]} ${NODE_XY.agu[1] + 24} L ${NODE_XY.agu[0]} ${NODE_XY.sb[1]} L ${NODE_XY.sb[0] - 74} ${NODE_XY.sb[1]}`}
              fill="none"
              stroke={wireOn("agu-sb") ? "var(--color-accent)" : "var(--color-border)"}
              strokeWidth={wireOn("agu-sb") ? 2.8 : 1.3}
              markerEnd="url(#mshr-arrow)"
            />
            <line
              x1={NODE_XY.l1d[0]}
              y1={NODE_XY.l1d[1] + 24}
              x2={NODE_XY.mshr[0]}
              y2={NODE_XY.mshr[1] - 26}
              stroke={wireOn("l1d-mshr") ? "var(--color-bad)" : "var(--color-border)"}
              strokeWidth={wireOn("l1d-mshr") ? 2.6 : 1.3}
            />
            <line
              x1={NODE_XY.sb[0]}
              y1={NODE_XY.sb[1] - 24}
              x2={NODE_XY.l1d[0]}
              y2={NODE_XY.l1d[1] + 24}
              stroke={wireOn("sb-l1d") ? "var(--color-accent)" : "var(--color-border)"}
              strokeWidth={wireOn("sb-l1d") ? 2.4 : 1.1}
              strokeDasharray="4 3"
              opacity={wireOn("sb-l1d") ? 0.95 : 0.25}
            />
            <line
              x1={NODE_XY.mshr[0] + 74}
              y1={NODE_XY.mshr[1]}
              x2={NODE_XY.l2[0] - 58}
              y2={NODE_XY.l2[1]}
              stroke={wireOn("mshr-l2") ? "var(--color-accent)" : "var(--color-border)"}
              strokeWidth={wireOn("mshr-l2") ? 2.8 : 1.4}
            />
            <line
              x1={NODE_XY.l1d[0] + 66}
              y1={NODE_XY.l1d[1]}
              x2={NODE_XY.mux[0] - 58}
              y2={NODE_XY.mux[1]}
              stroke={wireOn("l1d-mux") ? "var(--color-good)" : "var(--color-border)"}
              strokeWidth={wireOn("l1d-mux") ? 2.8 : 1.4}
            />
            <path
              d={`M ${NODE_XY.mshr[0] + 74} ${NODE_XY.mshr[1] - 10} L 435 ${NODE_XY.mshr[1] - 10} L 435 ${NODE_XY.mux[1] + 12} L ${NODE_XY.mux[0] - 58} ${NODE_XY.mux[1] + 12}`}
              fill="none"
              stroke={wireOn("mshr-mux") ? "var(--color-good)" : "var(--color-border)"}
              strokeWidth={wireOn("mshr-mux") ? 2.8 : 1.2}
            />
            <path
              d={`M ${NODE_XY.sb[0] + 74} ${NODE_XY.sb[1]} L 462 ${NODE_XY.sb[1]} L 462 ${NODE_XY.mux[1] + 24} L ${NODE_XY.mux[0] - 20} ${NODE_XY.mux[1] + 24}`}
              fill="none"
              stroke={wireOn("sb-mux") ? "var(--color-good)" : "var(--color-border)"}
              strokeWidth={wireOn("sb-mux") ? 2.8 : 1.2}
            />

            {/* Blocks */}
            <rect x="26" y="30" width="84" height="52" rx="6" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
            <text x="68" y="52" textAnchor="middle" fill="var(--color-fg)" fontSize="11" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
              ROB / LQ
            </text>
            <text x="68" y="68" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              OoO Issue
            </text>

            <rect x="134" y="30" width="84" height="52" rx="6" fill="var(--color-surface-2)" stroke="var(--color-border)" />
            <text x="176" y="52" textAnchor="middle" fill="var(--color-fg)" fontSize="11" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
              AGU
            </text>
            <text x="176" y="68" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              EA + Mask
            </text>

            <rect
              x="250"
              y="30"
              width="132"
              height="52"
              rx="6"
              fill={cur.l1Active ? "var(--color-surface)" : "var(--color-surface-2)"}
              stroke={cur.l1Status.includes("HIT") || cur.l1Status.includes("REFILL") ? "var(--color-good)" : cur.l1Active ? "var(--color-accent)" : "var(--color-border)"}
              strokeWidth={cur.l1Active ? 2 : 1.2}
            />
            <text x="316" y="51" textAnchor="middle" fill="var(--color-fg)" fontSize="11" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
              L1D Tag &amp; Data
            </text>
            <text x="316" y="68" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              {cur.l1Status}
            </text>

            <rect
              x="242"
              y="118"
              width="148"
              height="56"
              rx="6"
              fill="var(--color-surface-2)"
              stroke={cur.mshrActive ? "var(--color-trace-bl)" : "var(--color-border)"}
              strokeWidth={cur.mshrActive ? 2 : 1.2}
            />
            <text x="316" y="139" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="10.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
              MSHR CAM + LFB
            </text>
            <text x="316" y="154" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              {cur.mshrs[0].valid
                ? `#0:${cur.mshrs[0].lineAddr} (${cur.mshrs[0].coalesced.length ? "1+1 coal." : "1 pri."})`
                : cur.cycle === 5
                  ? "Refill Wakeup → Free"
                  : "2 Slots Free"}
            </text>
            {/* L2 Countdown progress bar inside MSHR */}
            <rect x="256" y="162" width="120" height="5" rx="2.5" fill="var(--color-bg)" />
            <rect
              x="256"
              y="162"
              width={Math.round(120 * cur.l2Progress)}
              height="5"
              rx="2.5"
              fill={cur.l2Progress >= 1 ? "var(--color-good)" : "var(--color-accent)"}
            />

            <rect
              x="478"
              y="118"
              width="120"
              height="56"
              rx="6"
              fill="var(--color-surface-2)"
              stroke={cur.l2Active ? "var(--color-accent)" : "var(--color-border)"}
              strokeWidth={cur.l2Active ? 2 : 1.2}
            />
            <text x="538" y="140" textAnchor="middle" fill="var(--color-fg)" fontSize="11" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
              L2 / Coherent Bus
            </text>
            <text x="538" y="157" textAnchor="middle" fill="var(--color-accent)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              {cur.mshrs[0].valid ? `In-Flight (${cur.mshrs[0].remainingCycles} cyc)` : cur.cycle === 5 ? "64B Beat Returned" : "Idle"}
            </text>

            <rect
              x="242"
              y="190"
              width="148"
              height="48"
              rx="6"
              fill={cur.sbHit ? "var(--color-surface)" : "var(--color-surface-2)"}
              stroke={cur.sbHit ? "var(--color-good)" : cur.sbActive ? "var(--color-accent)" : "var(--color-border)"}
              strokeWidth={cur.sbHit ? 2.2 : 1.2}
            />
            <text x="316" y="210" textAnchor="middle" fill="var(--color-accent)" fontSize="10.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
              Store Buffer CAM
            </text>
            <text x="316" y="226" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              {cur.sb.length ? `SB#0 ${cur.sb[0].addr} [${cur.sb[0].byteMask.slice(0, 4)}]` : "Drained to L1D"}
            </text>

            <rect
              x="478"
              y="30"
              width="120"
              height="52"
              rx="6"
              fill="var(--color-surface-2)"
              stroke={cur.muxActive ? "var(--color-good)" : "var(--color-border)"}
              strokeWidth={cur.muxActive ? 2.2 : 1.2}
            />
            <text x="538" y="51" textAnchor="middle" fill="var(--color-fg)" fontSize="10.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
              Bypass MUX → PRF
            </text>
            <text x="538" y="67" textAnchor="middle" fill="var(--color-good)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              {cur.completed.length} Completed
            </text>

            {/* Animated flying packets */}
            {animT < 1 &&
              cur.packets.map((pkt) => {
                const startT = pkt.phase === 0 ? 0 : 0.45;
                const endT = pkt.phase === 0 ? 0.52 : 1;
                if (animT < startT || animT > endT) return null;
                const u = (animT - startT) / (endT - startT);
                const ease = u * (2 - u);
                const px = pkt.from[0] + (pkt.to[0] - pkt.from[0]) * ease;
                const py = pkt.from[1] + (pkt.to[1] - pkt.from[1]) * ease;
                return (
                  <g key={pkt.id} transform={`translate(${px}, ${py})`}>
                    <circle r="11" fill={pkt.color} opacity="0.22" />
                    <rect x="-42" y="-11" width="84" height="22" rx="11" fill="var(--color-surface)" stroke={pkt.color} strokeWidth="2" />
                    <text x="0" y="3.5" textAnchor="middle" fill={pkt.color} fontSize="8.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                      {pkt.label}
                    </text>
                  </g>
                );
              })}
          </svg>
        </div>
      </div>

      <div className="grid gap-4 p-4 lg:grid-cols-2">
        {/* MSHR File */}
        <div className="rounded-md border border-border bg-bg p-3">
          <p className="font-mono text-[0.65rem] tracking-[0.14em] text-accent uppercase">
            Miss Status Holding Registers (MSHR File)
          </p>
          <div className="mt-2 space-y-2">
            {cur.mshrs.map((m) => (
              <div
                key={m.id}
                className={`rounded border px-3 py-2 font-mono text-xs transition-colors ${
                  m.valid ? "border-trace-bl bg-surface-2" : "border-border opacity-60"
                }`}
              >
                <div className="flex justify-between">
                  <span className="font-semibold text-fg">MSHR #{m.id}</span>
                  <span className={m.valid ? "text-trace-bl" : "text-muted"}>
                    {m.valid ? `L2 ETA: ${m.remainingCycles} cyc` : "FREE"}
                  </span>
                </div>
                <p className="mt-1 text-muted">
                  Line: <span className="text-fg">{m.lineAddr}</span> · Primary:{" "}
                  <span className="text-fg">{m.primaryRob}</span>
                </p>
                <p className="mt-0.5 text-muted">
                  Coalesced:{" "}
                  <span className={m.coalesced.length ? "text-accent" : "text-muted"}>
                    {m.coalesced.length ? m.coalesced.join(", ") : "none"}
                  </span>
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Store Buffer */}
        <div className="rounded-md border border-border bg-bg p-3">
          <p className="font-mono text-[0.65rem] tracking-[0.14em] text-trace-q uppercase">
            Store Buffer (CAM + Byte-Mask Forward)
          </p>
          {cur.sb.length === 0 ? (
            <p className="mt-4 font-mono text-xs text-muted">Store Buffer drained to L1D.</p>
          ) : (
            <div className="mt-2 space-y-2">
              {cur.sb.map((s) => (
                <div
                  key={s.id}
                  className={`rounded border px-3 py-2 font-mono text-xs transition-colors ${
                    cur.sbHit ? "border-good bg-good/10" : "border-border bg-surface-2"
                  }`}
                >
                  <div className="flex justify-between">
                    <span className="font-semibold text-fg">SB #{s.id} · {s.addr}</span>
                    <span className={s.committed ? "text-good" : "text-accent"}>
                      {s.committed ? "COMMITTED" : "SPECULATIVE"}
                    </span>
                  </div>
                  <p className="mt-1 text-muted">
                    Mask: <span className="text-fg">{s.byteMask}</span> · Data: <span className="text-fg">{s.data}</span>
                  </p>
                  {cur.sbHit ? (
                    <p className="mt-1 text-good">→ Forwarded to ROB#15 (0-cycle bypass vs L1 miss)</p>
                  ) : null}
                </div>
              ))}
            </div>
          )}

          <div className="mt-3 border-t border-border pt-2">
            <p className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">Retired Load Completions</p>
            <p className="mt-1 font-mono text-xs text-good">
              {cur.completed.length ? cur.completed.join(" · ") : "none yet"}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-3 px-4 pb-2 sm:grid-cols-3">
        {[
          ["ACTIVE PIPE OP", cur.pipeOp],
          ["CACHE STATUS", cur.l1Status],
          ["ACTIVE MSHRs", `${cur.mshrs.filter((m) => m.valid).length} / 2`],
        ].map(([k, v]) => (
          <div key={k} className="rounded-md border border-border bg-bg px-3 py-2">
            <p className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">{k}</p>
            <p className="font-mono text-sm text-fg">{v}</p>
          </div>
        ))}
      </div>

      <p className="px-4 py-3 text-sm leading-relaxed text-fg">{cur.event}</p>

      <div className="flex flex-wrap gap-2 border-t border-border px-4 py-4">
        <button
          type="button"
          className="min-h-11 rounded-md border border-border bg-surface-2 px-4 text-sm text-fg"
          onClick={() => {
            setPlaying(false);
            triggerCycleAnim(0);
          }}
        >
          Reset
        </button>
        <button
          type="button"
          className="min-h-11 rounded-md border border-border bg-surface-2 px-4 text-sm text-fg"
          onClick={() => {
            setPlaying(false);
            triggerCycleAnim(Math.min(FRAMES.length - 1, step + 1));
          }}
        >
          Step Forward
        </button>
        <button
          type="button"
          className="min-h-11 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg"
          onClick={() => {
            if (step >= FRAMES.length - 1) triggerCycleAnim(0);
            setPlaying((p) => !p);
          }}
        >
          {playing ? "Pause" : "Auto-Play"}
        </button>
      </div>
    </section>
  );
}
