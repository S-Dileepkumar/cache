import { useEffect, useState } from "react";

type SpeedMode = 0.25 | 0.5 | 1 | 2;
const SPEEDS: SpeedMode[] = [0.25, 0.5, 1, 2];

function SpeedSelector({
  speed,
  setSpeed,
}: {
  speed: SpeedMode;
  setSpeed: (s: SpeedMode) => void;
}) {
  return (
    <div className="flex items-center gap-1 rounded-md border border-border bg-bg p-1">
      <span className="px-1.5 font-mono text-[0.65rem] text-muted uppercase">Speed</span>
      {SPEEDS.map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => setSpeed(s)}
          className={`min-h-7 rounded px-2 font-mono text-[0.68rem] transition-colors ${
            speed === s ? "bg-accent text-accent-fg font-semibold" : "text-muted hover:text-fg"
          }`}
        >
          {s}×
        </button>
      ))}
    </div>
  );
}

export function CoherenceVizGuide() {
  return (
    <section
      id="lab-viz-guide"
      className="my-8 rounded-xl border border-border bg-surface p-4 md:p-5"
      aria-label="Visualization and animation methodology for cache coherence"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[0.7rem] tracking-[0.16em] text-accent uppercase">
            Visualization &amp; Animation Methodology
          </p>
          <h3 className="mt-0.5 text-lg font-semibold text-fg">
            Matching the Visual Paradigm to the Coherence Question
          </h3>
        </div>
        <a
          href="./coherence-lab.html"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-accent/60 bg-accent/10 px-3 font-mono text-xs font-medium text-fg transition-colors hover:bg-accent/20"
        >
          Open Standalone Single-File HTML Lab ↗
        </a>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[38rem] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-border bg-surface-2 text-muted">
              <th className="px-3 py-2 font-medium">Coherence Question</th>
              <th className="px-3 py-2 font-medium">Optimal Visualization</th>
              <th className="px-3 py-2 font-medium">Interactive Lab Below</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-border">
              <td className="px-3 py-2 text-fg">Does SWMR hold across local &amp; remote ops?</td>
              <td className="px-3 py-2 text-muted">State-Transition Graph + Live SWMR Invariant Checker</td>
              <td className="px-3 py-2 font-mono text-accent">Lab 5a (MOESI / MESI / MESIF)</td>
            </tr>
            <tr className="border-t border-border">
              <td className="px-3 py-2 text-fg">Why does broadcast saturate past 16 cores?</td>
              <td className="px-3 py-2 text-muted">Side-by-Side Node-Link Hop &amp; Traffic Flow Animator</td>
              <td className="px-3 py-2 font-mono text-accent">Lab 5b (Snoop vs. Directory)</td>
            </tr>
            <tr className="border-t border-border">
              <td className="px-3 py-2 text-fg">How does false sharing kill multicore IPC?</td>
              <td className="px-3 py-2 text-muted">Cycle-by-Cycle Gantt / Ownership Ping-Pong Waveform</td>
              <td className="px-3 py-2 font-mono text-accent">Lab 5c (False Sharing Timeline)</td>
            </tr>
            <tr className="border-t border-border">
              <td className="px-3 py-2 text-fg">How do CHI flits race with LL/SC &amp; Far Atomics?</td>
              <td className="px-3 py-2 text-muted">Swimlane Sequence Tracer + Reservation Monitor State</td>
              <td className="px-3 py-2 font-mono text-accent">Lab 5d (CHI Flit &amp; Atomic Tracer)</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* ============================================================================
 * VISUALIZER 2: Snooping vs. Directory Transaction & Hop Visualizer
 * ========================================================================== */
const SNOOP_PHASES = [
  {
    cyc: 0,
    title: "Phase 0 — Miss Allocation at Core 0",
    snoopDesc: "Core 0 L2 misses PA 0x4000 (need S copy). Enqueues Bus/Ring Request.",
    dirDesc: "RN-F 0 allocates MSHR and sends unicast ReadShared flit to hashed HN-F slice.",
  },
  {
    cyc: 4,
    title: "Phase 1 — Broadcast Probe vs. Directory Lookup",
    snoopDesc: "Bus broadcasts PA 0x4000 to ALL N−1 peer cores simultaneously!",
    dirDesc: "HN-F probes Sparse Snoop Filter SRAM: finds exact owner mask 0b0010 (Core 2).",
  },
  {
    cyc: 9,
    title: "Phase 2 — N× Tag Reads vs. 1 Unicast SnpSharedFwd",
    snoopDesc: "All N−1 cores burn Tag SRAM energy; N−2 cores wastefully reply MISS.",
    dirDesc: "HN-F dispatches ONE unicast SnpSharedFwd to Core 2 (zero other cores woken!).",
  },
  {
    cyc: 14,
    title: "Phase 3 — Cache-to-Cache Forward & Completion",
    snoopDesc: "Core 2 drives 64 B line onto shared bus; ring/bus saturation scales O(N²).",
    dirDesc: "Core 2 DCT-forwards CompData directly to RN-F 0; RN-F 0 sends CompAck to HN-F.",
  },
];

export function SnoopingVsDirectoryLab() {
  const [cores, setCores] = useState<4 | 16 | 64 | 128>(64);
  const [phase, setPhase] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<SpeedMode>(1);

  useEffect(() => {
    if (!playing) return;
    const ms = Math.round(1400 / speed);
    const id = window.setInterval(() => {
      setPhase((p) => {
        if (p >= SNOOP_PHASES.length - 1) {
          setPlaying(false);
          return p;
        }
        return p + 1;
      });
    }, ms);
    return () => window.clearInterval(id);
  }, [playing, speed]);

  const current = SNOOP_PHASES[phase];
  const snoopLookups = phase >= 2 ? cores - 1 : phase >= 1 ? cores - 1 : 0;
  const dirLookups = phase >= 2 ? 1 : 0;
  const snoopTrafficUnits = cores * (phase + 1);
  const dirTrafficUnits = phase === 0 ? 1 : phase === 1 ? 1 : phase === 2 ? 2 : 4;

  return (
    <section
      id="lab-snoop-dir"
      className="my-10 rounded-xl border border-border bg-surface p-4 md:p-5"
      aria-label="Snooping vs Directory Transaction and Hop Visualizer"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div>
          <p className="font-mono text-[0.7rem] tracking-[0.16em] text-accent uppercase">
            Lab 5b · Interactive Visualizer 2
          </p>
          <h3 className="text-lg font-semibold text-fg">
            Snooping vs. Directory Transaction &amp; Hop Visualizer
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-md border border-border bg-bg p-1">
            <span className="px-1.5 font-mono text-[0.65rem] text-muted uppercase">Cores N</span>
            {([4, 16, 64, 128] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  setCores(n);
                  setPlaying(false);
                }}
                className={`min-h-7 rounded px-2 font-mono text-xs transition-colors ${
                  cores === n ? "bg-accent text-accent-fg font-semibold" : "text-muted hover:text-fg"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
          <SpeedSelector speed={speed} setSpeed={setSpeed} />
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {/* Left: Broadcast Snooping */}
        <div className="rounded-lg border border-bad/40 bg-bg p-3">
          <div className="mb-2 flex items-center justify-between font-mono text-xs">
            <span className="font-semibold text-bad">Ordered Broadcast Snooping</span>
            <span className="text-muted">Tag Lookups: {snoopLookups}</span>
          </div>
          <svg viewBox="0 0 360 165" className="h-auto w-full" role="img" aria-label="Broadcast snooping animation">
            <rect x="16" y="18" width="84" height="36" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
            <text x="58" y="40" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Core 0 Miss</text>

            {/* Shared broadcast bus */}
            <line
              x1="100"
              y1="36"
              x2="180"
              y2="36"
              stroke={phase >= 1 ? "var(--color-bad)" : "var(--color-border)"}
              strokeWidth={phase >= 1 ? 2.6 : 1.4}
            />
            <line
              x1="180"
              y1="22"
              x2="180"
              y2="144"
              stroke={phase >= 1 ? "var(--color-bad)" : "var(--color-border)"}
              strokeWidth={phase >= 1 ? 2.6 : 1.4}
            />
            {[0, 1, 2, 3].map((row) => {
              const y = 16 + row * 36;
              const isOwner = row === 1;
              return (
                <g key={row}>
                  <line
                    x1="180"
                    y1={y + 14}
                    x2="218"
                    y2={y + 14}
                    stroke={phase >= 1 ? (isOwner && phase === 3 ? "var(--color-good)" : "var(--color-bad)") : "var(--color-border)"}
                    strokeWidth={phase >= 1 ? 2 : 1}
                    strokeDasharray={phase === 1 ? "4 2" : undefined}
                  />
                  <rect
                    x="218"
                    y={y}
                    width="128"
                    height="28"
                    rx="4"
                    fill={phase >= 2 ? (isOwner ? "var(--color-good)" : "var(--color-bad)") : "var(--color-surface-2)"}
                    fillOpacity={phase >= 2 ? 0.16 : 1}
                    stroke={isOwner && phase >= 2 ? "var(--color-good)" : phase >= 2 ? "var(--color-bad)" : "var(--color-border)"}
                  />
                  <text x="282" y={y + 17} textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
                    {row < 3 ? `Peer C${row + 1}: ${phase >= 2 ? (isOwner ? "HIT (Fwd)" : "MISS") : "Idle"}` : `...Peers C4..C${cores - 1}`}
                  </text>
                </g>
              );
            })}
          </svg>
          <p className="mt-2 text-xs text-muted">{current.snoopDesc}</p>
        </div>

        {/* Right: Sparse Directory */}
        <div className="rounded-lg border border-good/40 bg-bg p-3">
          <div className="mb-2 flex items-center justify-between font-mono text-xs">
            <span className="font-semibold text-good">Sparse Directory / HN-F (CHI)</span>
            <span className="text-good">Tag Lookups: {dirLookups}</span>
          </div>
          <svg viewBox="0 0 360 165" className="h-auto w-full" role="img" aria-label="Directory coherence animation">
            <rect x="14" y="18" width="84" height="36" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
            <text x="56" y="40" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">RN-F 0 Req</text>

            {/* Unicast Req to HN-F */}
            <line
              x1="98"
              y1="36"
              x2="146"
              y2="78"
              stroke={phase >= 0 ? "var(--color-trace-bl)" : "var(--color-border)"}
              strokeWidth={phase === 0 ? 2.8 : 1.6}
            />
            <rect
              x="128"
              y="56"
              width="104"
              height="52"
              rx="5"
              fill="var(--color-surface-2)"
              stroke={phase === 1 ? "var(--color-accent)" : "var(--color-border)"}
              strokeWidth={phase === 1 ? 2.2 : 1.4}
            />
            <text x="180" y="76" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
              HN-F SF
            </text>
            <text x="180" y="94" textAnchor="middle" fill="var(--color-fg)" fontSize="8" fontFamily="IBM Plex Mono, monospace">
              {phase >= 1 ? "Owner = Core 2" : "Lookup Pending"}
            </text>

            {/* Unicast Snoop ONLY to Core 2 */}
            <line
              x1="232"
              y1="72"
              x2="262"
              y2="66"
              stroke={phase >= 2 ? "var(--color-good)" : "var(--color-border)"}
              strokeWidth={phase === 2 ? 2.6 : 1.4}
            />
            <rect x="262" y="48" width="86" height="36" rx="4" fill="var(--color-good)" fillOpacity={phase >= 2 ? 0.18 : 0.04} stroke="var(--color-good)" />
            <text x="305" y="64" textAnchor="middle" fill="var(--color-good)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Core 2 (Own)</text>
            <text x="305" y="77" textAnchor="middle" fill="var(--color-fg)" fontSize="7.5" fontFamily="IBM Plex Mono, monospace">
              {phase === 3 ? "DCT → RN-F 0!" : phase >= 2 ? "SnpSharedFwd" : "Standby"}
            </text>

            {/* Sleeping peers */}
            <rect x="262" y="106" width="86" height="40" rx="4" fill="var(--color-surface-2)" stroke="var(--color-border)" />
            <text x="305" y="124" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">
              {cores - 2} Other Cores
            </text>
            <text x="305" y="138" textAnchor="middle" fill="var(--color-good)" fontSize="7.5" fontFamily="IBM Plex Mono, monospace">
              0 Snoops!
            </text>

            {/* Direct Cache Transfer Return */}
            {phase === 3 ? (
              <path
                d="M 262 56 Q 170 8 98 26"
                fill="none"
                stroke="var(--color-good)"
                strokeWidth="2.4"
                strokeDasharray="5 3"
              />
            ) : null}
          </svg>
          <p className="mt-2 text-xs text-muted">{current.dirDesc}</p>
        </div>
      </div>

      {/* KPI Metrics + Controls */}
      <div className="mt-4 grid gap-2 sm:grid-cols-4">
        <div className="rounded-md border border-border bg-bg px-3 py-2 font-mono text-xs">
          <div className="text-[0.65rem] text-muted uppercase">Cycle / Phase</div>
          <div className="text-fg font-semibold">Cyc {current.cyc} ({phase + 1}/4)</div>
        </div>
        <div className="rounded-md border border-border bg-bg px-3 py-2 font-mono text-xs">
          <div className="text-[0.65rem] text-muted uppercase">Broadcast Tag Energy</div>
          <div className="text-bad font-semibold">{snoopTrafficUnits}× msgs</div>
        </div>
        <div className="rounded-md border border-border bg-bg px-3 py-2 font-mono text-xs">
          <div className="text-[0.65rem] text-muted uppercase">Directory Traffic</div>
          <div className="text-good font-semibold">{dirTrafficUnits} msgs (O(1))</div>
        </div>
        <div className="rounded-md border border-border bg-bg px-3 py-2 font-mono text-xs">
          <div className="text-[0.65rem] text-muted uppercase">Snoop Filter Reduction</div>
          <div className="text-accent font-semibold">{Math.round(((cores - 1) / 1) * 10) / 10}× fewer tags</div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
        <button
          type="button"
          className="min-h-10 rounded-md border border-border bg-surface-2 px-4 text-sm text-fg"
          onClick={() => {
            setPlaying(false);
            setPhase(0);
          }}
        >
          Reset
        </button>
        <button
          type="button"
          className="min-h-10 rounded-md border border-border bg-surface-2 px-4 text-sm text-fg"
          onClick={() => {
            setPlaying(false);
            setPhase((p) => (p >= SNOOP_PHASES.length - 1 ? 0 : p + 1));
          }}
        >
          Step ({phase + 1}/{SNOOP_PHASES.length})
        </button>
        <button
          type="button"
          className="min-h-10 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg"
          onClick={() => {
            if (phase >= SNOOP_PHASES.length - 1) setPhase(0);
            setPlaying((v) => !v);
          }}
        >
          {playing ? "Pause" : "Play Comparison"}
        </button>
      </div>
    </section>
  );
}

/* ============================================================================
 * VISUALIZER 3: False-Sharing Line-Ping-Pong Timeline
 * ========================================================================== */
const MAX_FS_STEPS = 12;

export function FalseSharingTimelineLab() {
  const [padded, setPadded] = useState(false);
  const [step, setStep] = useState(4);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<SpeedMode>(1);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setStep((s) => {
        if (s >= MAX_FS_STEPS) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, Math.round(700 / speed));
    return () => window.clearInterval(id);
  }, [playing, speed]);

  const stallCycles = padded ? 0 : step * 44;
  const totalCycles = padded ? step : step * 45;
  const rfoCount = padded ? 0 : step;

  return (
    <section
      id="lab-false-sharing"
      className="my-10 rounded-xl border border-border bg-surface p-4 md:p-5"
      aria-label="False-Sharing Line-Ping-Pong Timeline"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div>
          <p className="font-mono text-[0.7rem] tracking-[0.16em] text-accent uppercase">
            Lab 5c · Interactive Visualizer 3
          </p>
          <h3 className="text-lg font-semibold text-fg">
            False-Sharing Line-Ping-Pong Timeline (Gantt &amp; Stall Waveform)
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-md border border-border bg-bg p-1 font-mono text-xs">
            <button
              type="button"
              onClick={() => {
                setPadded(false);
                setPlaying(false);
              }}
              className={`min-h-7 rounded px-2.5 ${!padded ? "bg-bad/20 text-bad font-semibold" : "text-muted hover:text-fg"}`}
            >
              Shared Line (c[0] | c[1])
            </button>
            <button
              type="button"
              onClick={() => {
                setPadded(true);
                setPlaying(false);
              }}
              className={`min-h-7 rounded px-2.5 ${padded ? "bg-good/20 text-good font-semibold" : "text-muted hover:text-fg"}`}
            >
              Padded alignas(128)
            </button>
          </div>
          <SpeedSelector speed={speed} setSpeed={setSpeed} />
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-border bg-bg p-3">
        <svg viewBox="0 0 640 165" className="h-auto w-full" role="img" aria-label="False sharing Gantt timeline">
          <text x="16" y="24" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
            {padded
              ? "T0 owns Line 0x4000 (M); T1 owns Line 0x4080 (M) — Simultaneous 1-Cycle Local Writes!"
              : "T0 & T1 alternate RFO (SnpUnique → M↔I) on 0x4000 — 44 Stall Cycles Per Write!"}
          </text>

          {/* Row labels */}
          <text x="16" y="64" fill="var(--color-accent)" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">Thread 0 (c[0])</text>
          <text x="16" y="106" fill="var(--color-trace-bl)" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">Thread 1 (c[1])</text>

          {Array.from({ length: MAX_FS_STEPS }, (_, idx) => {
            const x = 132 + idx * 41;
            const active = idx < step;
            const t0Owns = padded || idx % 2 === 0;
            const t1Owns = padded || idx % 2 === 1;
            return (
              <g key={idx}>
                <text x={x + 17} y="138" textAnchor="middle" fill="var(--color-muted)" fontSize="7.5" fontFamily="IBM Plex Mono, monospace">
                  #{idx + 1}
                </text>
                {/* Thread 0 slot */}
                <rect
                  x={x}
                  y="44"
                  width="35"
                  height="28"
                  rx="3"
                  fill={!active ? "var(--color-surface-2)" : t0Owns ? "var(--color-good)" : "var(--color-bad)"}
                  fillOpacity={!active ? 0.4 : t0Owns ? 0.25 : 0.22}
                  stroke={!active ? "var(--color-border)" : t0Owns ? "var(--color-good)" : "var(--color-bad)"}
                />
                <text
                  x={x + 17}
                  y="62"
                  textAnchor="middle"
                  fill={!active ? "var(--color-muted)" : t0Owns ? "var(--color-good)" : "var(--color-bad)"}
                  fontSize="8"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {!active ? "·" : padded ? "M 1c" : t0Owns ? "RFO" : "INV"}
                </text>

                {/* Thread 1 slot */}
                <rect
                  x={x}
                  y="86"
                  width="35"
                  height="28"
                  rx="3"
                  fill={!active ? "var(--color-surface-2)" : t1Owns ? "var(--color-good)" : "var(--color-bad)"}
                  fillOpacity={!active ? 0.4 : t1Owns ? 0.25 : 0.22}
                  stroke={!active ? "var(--color-border)" : t1Owns ? "var(--color-good)" : "var(--color-bad)"}
                />
                <text
                  x={x + 17}
                  y="104"
                  textAnchor="middle"
                  fill={!active ? "var(--color-muted)" : t1Owns ? "var(--color-good)" : "var(--color-bad)"}
                  fontSize="8"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {!active ? "·" : padded ? "M 1c" : t1Owns ? "RFO" : "INV"}
                </text>

                {/* Ping-pong arrow between T0 and T1 when unpadded */}
                {!padded && active && idx > 0 ? (
                  <line
                    x1={x - 3}
                    y1={idx % 2 === 1 ? 66 : 92}
                    x2={x + 3}
                    y2={idx % 2 === 1 ? 92 : 66}
                    stroke="var(--color-bad)"
                    strokeWidth="1.6"
                  />
                ) : null}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <div className="rounded-md border border-border bg-bg px-3 py-2 font-mono text-xs">
          <div className="text-[0.65rem] text-muted uppercase">Ownership Transfers (RFO)</div>
          <div className={padded ? "text-good font-semibold" : "text-bad font-semibold"}>{rfoCount} ping-pongs</div>
        </div>
        <div className="rounded-md border border-border bg-bg px-3 py-2 font-mono text-xs">
          <div className="text-[0.65rem] text-muted uppercase">Coherence Stall Cycles</div>
          <div className={padded ? "text-good font-semibold" : "text-bad font-semibold"}>{stallCycles} cycles</div>
        </div>
        <div className="rounded-md border border-border bg-bg px-3 py-2 font-mono text-xs">
          <div className="text-[0.65rem] text-muted uppercase">Elapsed Execution</div>
          <div className="text-accent font-semibold">{totalCycles} cyc ({padded ? "45× Faster" : "Thrashing"})</div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
        <button
          type="button"
          className="min-h-10 rounded-md border border-border bg-surface-2 px-4 text-sm text-fg"
          onClick={() => {
            setPlaying(false);
            setStep(0);
          }}
        >
          Reset
        </button>
        <button
          type="button"
          className="min-h-10 rounded-md border border-border bg-surface-2 px-4 text-sm text-fg"
          onClick={() => {
            setPlaying(false);
            setStep((s) => (s >= MAX_FS_STEPS ? 0 : s + 1));
          }}
        >
          Step ({step}/{MAX_FS_STEPS})
        </button>
        <button
          type="button"
          className="min-h-10 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg"
          onClick={() => {
            if (step >= MAX_FS_STEPS) setStep(0);
            setPlaying((v) => !v);
          }}
        >
          {playing ? "Pause" : "Play Timeline"}
        </button>
      </div>
    </section>
  );
}

/* ============================================================================
 * VISUALIZER 4: Coherence Interconnect Flit & Atomic RMW Tracer
 * ========================================================================== */
type AtomicMode = "llsc_fail" | "near_lock" | "far_atomic";

const ATOMIC_SCRIPTS: Record<
  AtomicMode,
  {
    label: string;
    summary: string;
    steps: {
      vc: "REQ" | "SNP" | "DAT" | "RSP";
      from: number;
      to: number;
      flit: string;
      monitor: string;
      note: string;
    }[];
  }
> = {
  llsc_fail: {
    label: "LL/SC Reservation Break",
    summary: "Core 0 executes LR, but peer Core 1 sends ReadUnique (SnpUnique) before Core 0's SC — clearing res_valid=0!",
    steps: [
      {
        vc: "REQ",
        from: 0,
        to: 1,
        flit: "REQ: ReadShared (LR 0x4000)",
        monitor: "ERG: res_valid=1 (0x4000)",
        note: "Core 0 executes Load-Reserved (LR), bringing line 0x4000 in S and arming its Exclusive Reservation Monitor.",
      },
      {
        vc: "REQ",
        from: 2,
        to: 1,
        flit: "REQ: ReadUnique (RFO Core 1)",
        monitor: "ERG: res_valid=1 (Pending)",
        note: "Rival Core 1 writes to 0x4000 and sends ReadUnique to HN-F before Core 0 reaches Store-Conditional (SC).",
      },
      {
        vc: "SNP",
        from: 1,
        to: 0,
        flit: "SNP: SnpUnique (Invalidate C0)",
        monitor: "ERG: CLEARED -> res_valid=0!",
        note: "HN-F issues SnpUnique to Core 0. Invalidating 0x4000 immediately clears Core 0's Exclusive Reservation Monitor!",
      },
      {
        vc: "RSP",
        from: 0,
        to: 1,
        flit: "RSP: SnpResp_I + SC ABORT (ret 1)",
        monitor: "ERG: Invalid (SC Loops!)",
        note: "Core 0 executes SC: res_valid == 0, so hardware aborts the store cleanly (returns 1) and software retries!",
      },
    ],
  },
  near_lock: {
    label: "Near L1D Lock (x86 LOCK)",
    summary: "Core 0 acquires M via ReadUnique, raises 4-cycle snoop-holdoff bit, computes RMW in L1D, and releases snoops.",
    steps: [
      {
        vc: "REQ",
        from: 0,
        to: 1,
        flit: "REQ: ReadUnique (LOCK XADD)",
        monitor: "L1D Lock: Acquiring M",
        note: "Core 0 sends ReadUnique to obtain exclusive Modified ownership of line 0x4000.",
      },
      {
        vc: "DAT",
        from: 1,
        to: 0,
        flit: "DAT: CompData_UC (State=M)",
        monitor: "L1D Lock: ARMED (Snoop Hold)",
        note: "Data arrives in Core 0 L1D. Hardware asserts the 4-cycle internal Line-Lock holdoff bit without freezing the mesh.",
      },
      {
        vc: "SNP",
        from: 2,
        to: 0,
        flit: "SNP: Rival SnpUnique (Held 4c)",
        monitor: "L1D Lock: RMW +1 Committed!",
        note: "A rival snoop from Core 1 queues cleanly for 4 cycles while Core 0 reads old value, adds +1, and writes L1D.",
      },
      {
        vc: "DAT",
        from: 0,
        to: 2,
        flit: "DAT: SnpRespData_I (Updated Val)",
        monitor: "L1D Lock: Released",
        note: "Holdoff releases; Core 0 forwards the updated cache line cleanly to Core 1 via DCT.",
      },
    ],
  },
  far_atomic: {
    label: "Far HN-F Atomic (LSE/AMO)",
    summary: "Cores stream AtomicAdd flits directly to an L3 ALU inside HN-F — zero cacheline ping-ponging across L1Ds!",
    steps: [
      {
        vc: "REQ",
        from: 0,
        to: 1,
        flit: "REQ: AtomicLoadAdd (+1 -> HN-F)",
        monitor: "Line stays at HN-F L3!",
        note: "Core 0 sends a single compact AtomicLoad flit (PA + delta) instead of pulling the 64 B line into L1D.",
      },
      {
        vc: "SNP",
        from: 1,
        to: 2,
        flit: "SNP: SnpMakeInvalid (If Cached)",
        monitor: "HN-F POCQ Serializes Ops",
        note: "HN-F ensures no stale L1 copy remains while executing RMW directly inside the L3 slice ALU (~2 cycles).",
      },
      {
        vc: "DAT",
        from: 1,
        to: 0,
        flit: "DAT: CompData_I (Old Value)",
        monitor: "HN-F L3 Updated (+1)",
        note: "HN-F streams the pre-update operand back to Core 0 while keeping the hot line resident in L3!",
      },
      {
        vc: "REQ",
        from: 2,
        to: 1,
        flit: "REQ: Core 1 AtomicLoadAdd (+1)",
        monitor: "Pipelined 1 op / 2 cyc!",
        note: "Core 1's atomic immediately executes in the HN-F ALU behind Core 0 — delivering 20×+ higher 64-core throughput!",
      },
    ],
  },
};

export function InterconnectAtomicTracerLab() {
  const [mode, setMode] = useState<AtomicMode>("llsc_fail");
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<SpeedMode>(1);

  const script = ATOMIC_SCRIPTS[mode];

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setStep((s) => {
        if (s >= script.steps.length - 1) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, Math.round(1300 / speed));
    return () => window.clearInterval(id);
  }, [playing, speed, script.steps.length]);

  const active = script.steps[step];
  const laneX = [110, 320, 530];
  const vcColor: Record<string, string> = {
    REQ: "var(--color-trace-bl)",
    SNP: "var(--color-bad)",
    DAT: "var(--color-good)",
    RSP: "var(--color-accent)",
  };

  return (
    <section
      id="lab-flit-atomic"
      className="my-10 rounded-xl border border-border bg-surface p-4 md:p-5"
      aria-label="Coherence Interconnect Flit and Atomic RMW Tracer"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div>
          <p className="font-mono text-[0.7rem] tracking-[0.16em] text-accent uppercase">
            Lab 5d · Interactive Visualizer 4
          </p>
          <h3 className="text-lg font-semibold text-fg">
            Coherence Interconnect Flit &amp; Atomic RMW Sequence Tracer
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap rounded-md border border-border bg-bg p-1 font-mono text-xs">
            {(Object.keys(ATOMIC_SCRIPTS) as AtomicMode[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setMode(k);
                  setStep(0);
                  setPlaying(false);
                }}
                className={`min-h-7 rounded px-2.5 ${
                  mode === k ? "bg-accent text-accent-fg font-semibold" : "text-muted hover:text-fg"
                }`}
              >
                {ATOMIC_SCRIPTS[k].label}
              </button>
            ))}
          </div>
          <SpeedSelector speed={speed} setSpeed={setSpeed} />
        </div>
      </div>

      <p className="mt-3 text-xs text-muted">{script.summary}</p>

      <div className="mt-3 rounded-lg border border-border bg-bg p-3">
        <svg viewBox="0 0 640 195" className="h-auto w-full" role="img" aria-label="Swimlane sequence diagram for CHI flits and atomics">
          {/* Swimlane headers */}
          {[
            { label: "RN-F 0 (Core 0)", x: laneX[0], col: "var(--color-trace-bl)" },
            { label: "HN-F (Dir + L3 ALU)", x: laneX[1], col: "var(--color-accent)" },
            { label: "RN-F 1 (Peer Core)", x: laneX[2], col: "var(--color-trace-blb)" },
          ].map((col) => (
            <g key={col.label}>
              <rect x={col.x - 76} y="10" width="152" height="28" rx="4" fill="var(--color-surface-2)" stroke={col.col} />
              <text x={col.x} y="28" textAnchor="middle" fill={col.col} fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
                {col.label}
              </text>
              <line x1={col.x} y1="38" x2={col.x} y2="180" stroke="var(--color-border)" strokeDasharray="3 3" />
            </g>
          ))}

          {/* Steps */}
          {script.steps.map((s, idx) => {
            const y = 60 + idx * 32;
            const visible = idx <= step;
            const isCur = idx === step;
            const x1 = laneX[s.from];
            const x2 = laneX[s.to];
            const col = vcColor[s.vc];
            const dir = x2 > x1 ? 1 : -1;
            return (
              <g key={idx} opacity={visible ? 1 : 0.22}>
                <line x1={x1} y1={y} x2={x2 - dir * 8} y2={y} stroke={col} strokeWidth={isCur ? 2.8 : 1.5} />
                <polygon
                  points={`${x2},${y} ${x2 - dir * 9},${y - 4.5} ${x2 - dir * 9},${y + 4.5}`}
                  fill={col}
                />
                <rect
                  x={(x1 + x2) / 2 - 96}
                  y={y - 16}
                  width="192"
                  height="14"
                  rx="3"
                  fill="var(--color-surface)"
                  stroke={isCur ? col : "var(--color-border)"}
                />
                <text
                  x={(x1 + x2) / 2}
                  y={y - 6}
                  textAnchor="middle"
                  fill={col}
                  fontSize="8"
                  fontWeight={isCur ? "700" : "400"}
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {s.flit}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <div className="rounded-md border border-border bg-bg px-3 py-2 font-mono text-xs">
          <div className="text-[0.65rem] text-muted uppercase">Active Flit / Channel</div>
          <div className="text-accent font-semibold">{active.flit}</div>
        </div>
        <div className="rounded-md border border-border bg-bg px-3 py-2 font-mono text-xs">
          <div className="text-[0.65rem] text-muted uppercase">Hardware Monitor / Lock State</div>
          <div className="text-fg font-semibold">{active.monitor}</div>
        </div>
      </div>

      <p className="mt-2.5 text-sm leading-relaxed text-fg">{active.note}</p>

      <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
        <button
          type="button"
          className="min-h-10 rounded-md border border-border bg-surface-2 px-4 text-sm text-fg"
          onClick={() => {
            setPlaying(false);
            setStep(0);
          }}
        >
          Reset
        </button>
        <button
          type="button"
          className="min-h-10 rounded-md border border-border bg-surface-2 px-4 text-sm text-fg"
          onClick={() => {
            setPlaying(false);
            setStep((s) => (s >= script.steps.length - 1 ? 0 : s + 1));
          }}
        >
          Step ({step + 1}/{script.steps.length})
        </button>
        <button
          type="button"
          className="min-h-10 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg"
          onClick={() => {
            if (step >= script.steps.length - 1) setStep(0);
            setPlaying((v) => !v);
          }}
        >
          {playing ? "Pause" : "Play Trace"}
        </button>
      </div>
    </section>
  );
}
