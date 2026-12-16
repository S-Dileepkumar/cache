import { useEffect, useState } from "react";

type LitmusTestId = "SB" | "MP" | "IRIW" | "CoRR";
type ConsistencyModel = "SC" | "TSO" | "ARM";
type SpeedMode = 0.25 | 0.5 | 1 | 2;

const SPEEDS: SpeedMode[] = [0.25, 0.5, 1, 2];

interface LitmusSpec {
  id: LitmusTestId;
  name: string;
  question: string;
  p0: string;
  p1: string;
  targetOutcome: string;
  mechanism: string;
  fencedFix: string;
}

const LITMUS_SPECS: Record<LitmusTestId, LitmusSpec> = {
  SB: {
    id: "SB",
    name: "SB — Store Buffering (Dekker)",
    question: "Initially X=0, Y=0. Can BOTH P0:r1==0 AND P1:r2==0 simultaneously?",
    p0: "ST [X]=1 ; LD r1=[Y]",
    p1: "ST [Y]=1 ; LD r2=[X]",
    targetOutcome: "(r1=0, r2=0)",
    mechanism:
      "Each core buffers its own store in a FIFO Store Buffer and speculatively issues the younger load to L1D before its older store drains to coherence!",
    fencedFix: "MFENCE (x86) or DMB SY (ARM) forces each Store Buffer to drain down to global visibility before the younger load executes.",
  },
  MP: {
    id: "MP",
    name: "MP — Message Passing",
    question: "Initially data=0, flag=0. Can P1 read flag==1 yet observe stale data==0?",
    p0: "ST [data]=42 ; ST [flag]=1",
    p1: "LD r1=[flag] ; LD r2=[data]",
    targetOutcome: "(r1=1, r2=0)",
    mechanism:
      "In Weak Ordering (ARM/RISC-V), non-FIFO coalescing store buffers can drain [flag]=1 ahead of [data]=42, OR P1's OoO Load Queue can speculate LD [data] early!",
    fencedFix:
      "TSO forbids this natively (ST->ST & LD->LD ordered). ARMv8 fixes it with STLR [flag]=1 + LDAR [flag] one-way half-barriers.",
  },
  IRIW: {
    id: "IRIW",
    name: "IRIW — Multi-Copy Atomicity",
    question: "P0 writes X=1, P1 writes Y=1. Can P2 see (X=1, Y=0) while P3 sees (Y=1, X=0)?",
    p0: "P0: ST [X]=1  |  P1: ST [Y]=1",
    p1: "P2: LD X, LD Y |  P3: LD Y, LD X",
    targetOutcome: "P2:(1,0) & P3:(1,0)",
    mechanism:
      "Even with coherent caches, non-MCA (non-Multi-Copy Atomic) interconnects let one reader observe a peer store earlier than another unless Write Atomicity holds.",
    fencedFix:
      "SC, x86 TSO, and ARMv8.2+ are Other-Multi-Copy Atomic (stores become visible to all peers simultaneously); older ARM/POWER required DMB SY.",
  },
  CoRR: {
    id: "CoRR",
    name: "CoRR — Single-Address Read-Read",
    question: "Single address X updated 0->1->2. Can P1 read X=2 first and then older X=1?",
    p0: "P0: ST [X]=1 ; ST [X]=2",
    p1: "P1: LD r1=[X] ; LD r2=[X]",
    targetOutcome: "(r1=2, r2=1)",
    mechanism:
      "If P1's Load Queue speculatively executes the second load early (observing 1) and misses a coherence invalidation replay when X updates to 2, CoRR fails!",
    fencedFix:
      "Single-location Cache Coherence (SWMR + Write Serialization) FORBIDS (2,1) in ALL models (SC, TSO, ARM) via Load-Queue snoop replay!",
  },
};

function evaluateLitmus(
  test: LitmusTestId,
  model: ConsistencyModel,
  fenced: boolean,
): { allowed: boolean; verdictLabel: string; sbStalled: boolean; lqReordered: boolean; fenceName: string } {
  if (fenced) {
    const fenceName =
      test === "MP" && model === "ARM"
        ? "STLR + LDAR"
        : test === "CoRR"
          ? "LQ Snoop Replay (HW)"
          : model === "TSO"
            ? "MFENCE / LOCK"
            : model === "ARM"
              ? "DMB SY"
              : "Implicit SC";
    return {
      allowed: false,
      verdictLabel: "FORBIDDEN (Ordered)",
      sbStalled: false,
      lqReordered: false,
      fenceName,
    };
  }

  if (test === "CoRR") {
    return {
      allowed: false,
      verdictLabel: "FORBIDDEN (Coherence SWMR)",
      sbStalled: false,
      lqReordered: false,
      fenceName: "HW Coherence LQ Replay",
    };
  }
  if (model === "SC") {
    return {
      allowed: false,
      verdictLabel: "FORBIDDEN under SC",
      sbStalled: false,
      lqReordered: false,
      fenceName: "Strict Program Order",
    };
  }
  if (test === "SB") {
    return {
      allowed: true,
      verdictLabel: `ALLOWED under ${model} (SB Reorder)`,
      sbStalled: true,
      lqReordered: true,
      fenceName: model === "TSO" ? "Need MFENCE" : "Need DMB SY",
    };
  }
  if (test === "MP") {
    if (model === "TSO") {
      return {
        allowed: false,
        verdictLabel: "FORBIDDEN under TSO (FIFO SB)",
        sbStalled: false,
        lqReordered: false,
        fenceName: "TSO Hardware Preserved",
      };
    }
    return {
      allowed: true,
      verdictLabel: "ALLOWED under ARM Weak Order",
      sbStalled: true,
      lqReordered: true,
      fenceName: "Need STLR / LDAR",
    };
  }
  // IRIW: forbidden under Other-MCA (SC, TSO, ARMv8.2+), possible only if non-MCA / OoO LQ leak
  if (model === "TSO") {
    return {
      allowed: false,
      verdictLabel: "FORBIDDEN under TSO (Other-MCA)",
      sbStalled: false,
      lqReordered: false,
      fenceName: "TSO Write Atomicity",
    };
  }
  return {
    allowed: false,
    verdictLabel: "FORBIDDEN under ARMv8.2+ (MCA)",
    sbStalled: false,
    lqReordered: false,
    fenceName: "Other-Multi-Copy Atomic",
  };
}

export function LitmusLab() {
  const [test, setTest] = useState<LitmusTestId>("SB");
  const [model, setModel] = useState<ConsistencyModel>("TSO");
  const [fenced, setFenced] = useState(false);
  const [phase, setPhase] = useState(0); // 0..3
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<SpeedMode>(1);

  const spec = LITMUS_SPECS[test];
  const outcome = evaluateLitmus(test, model, fenced);

  useEffect(() => {
    if (!playing) return;
    const ms = Math.round(1150 / speed);
    const id = window.setInterval(() => {
      setPhase((p) => {
        if (p >= 3) {
          setPlaying(false);
          return 3;
        }
        return p + 1;
      });
    }, ms);
    return () => window.clearInterval(id);
  }, [playing, speed]);

  const selectPreset = (nextTest: LitmusTestId, nextModel: ConsistencyModel, nextFenced: boolean) => {
    setPlaying(false);
    setTest(nextTest);
    setModel(nextModel);
    setFenced(nextFenced);
    setPhase(0);
  };

  const phaseTitles = [
    "Cycle 0: Initial Coherent Memory (X=0, Y=0, data=0, flag=0)",
    fenced || model === "SC" || test === "CoRR"
      ? `Cycle 1: ${outcome.fenceName} holds Store Buffer / Load Queue order`
      : "Cycle 1: Stores sit buffered in local Store Buffers; younger loads bypass to L1D",
    fenced || model === "SC" || test === "CoRR"
      ? "Cycle 2: Global coherence drains writes cleanly before dependent reads commit"
      : `Cycle 2: Cross-thread loads observe stale values -> ${spec.targetOutcome}`,
    `Cycle 3 Verdict: ${spec.targetOutcome} is ${outcome.verdictLabel}`,
  ];

  // Dynamic values shown in SVG
  const p0Val =
    phase === 0
      ? "idle"
      : test === "SB"
        ? outcome.allowed && phase >= 2
          ? "r1 = 0 !"
          : phase >= 2
            ? "r1 = 1"
            : "issued"
        : test === "MP"
          ? phase >= 1
            ? "stores sent"
            : "idle"
          : test === "IRIW"
            ? phase >= 1
              ? "X = 1"
              : "idle"
            : "X = 1 -> 2";

  const p1Val =
    phase === 0
      ? "idle"
      : test === "SB"
        ? outcome.allowed && phase >= 2
          ? "r2 = 0 !"
          : phase >= 2
            ? "r2 = 1"
            : "issued"
        : test === "MP"
          ? outcome.allowed && phase >= 2
            ? "flag=1, data=0 !"
            : phase >= 2
              ? "flag=1, data=42"
              : "reading"
          : test === "IRIW"
            ? phase >= 2
              ? "consistent"
              : "reading"
            : phase >= 2
              ? "r1<=r2 (no 2,1)"
              : "reading";

  return (
    <section
      id="lab-litmus"
      className="my-8 max-w-4xl rounded-xl border border-border bg-surface p-4 md:p-6"
      aria-label="Interactive Memory Consistency Litmus Runner"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[0.7rem] tracking-[0.16em] text-accent uppercase">
            Lab 7 · Topic 49 &amp; Topic 62 · Memory Consistency Explorer
          </p>
          <h3 className="mt-0.5 text-lg font-semibold text-fg">
            Interactive Memory Consistency Litmus Runner (SB · MP · IRIW · CoRR)
          </h3>
          <p className="mt-1 text-xs text-muted">
            Step through how Store Buffers, OoO Load Queues, and Coherence Snoop Replay determine multi-address litmus outcomes across SC, x86 TSO, and ARMv8 Weak Ordering.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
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
          <button
            type="button"
            onClick={() => setPhase((p) => (p >= 3 ? 0 : p + 1))}
            className="min-h-9 rounded-md border border-border bg-surface-2 px-3 font-mono text-xs text-fg hover:border-accent"
          >
            Step ({phase}/3)
          </button>
          <button
            type="button"
            onClick={() => {
              if (phase >= 3) setPhase(0);
              setPlaying((v) => !v);
            }}
            className="min-h-9 rounded-md bg-accent px-3 font-mono text-xs font-semibold text-accent-fg"
          >
            {playing ? "Pause" : phase >= 3 ? "Replay" : "Play"}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setPhase(0);
            }}
            className="min-h-9 rounded-md border border-border bg-bg px-3 font-mono text-xs text-muted hover:text-fg"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Controls */}
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <div className="rounded-lg border border-border bg-bg p-2.5">
          <p className="font-mono text-[0.68rem] tracking-wider text-muted uppercase">1. Litmus Test</p>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            {(["SB", "MP", "IRIW", "CoRR"] as LitmusTestId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => selectPreset(id, model, fenced)}
                className={`min-h-8 rounded border px-2 font-mono text-xs transition-colors ${
                  test === id
                    ? "border-accent bg-accent/15 font-semibold text-fg"
                    : "border-border bg-surface text-muted hover:text-fg"
                }`}
              >
                {id}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-border bg-bg p-2.5">
          <p className="font-mono text-[0.68rem] tracking-wider text-muted uppercase">2. ISA Consistency Model</p>
          <div className="mt-1.5 grid grid-cols-3 gap-1.5">
            {(
              [
                ["SC", "SC"],
                ["TSO", "x86 TSO"],
                ["ARM", "ARMv8"],
              ] as [ConsistencyModel, string][]
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => selectPreset(test, m, fenced)}
                className={`min-h-8 rounded border px-2 font-mono text-[0.72rem] transition-colors ${
                  model === m
                    ? "border-trace-bl bg-trace-bl/15 font-semibold text-fg"
                    : "border-border bg-surface text-muted hover:text-fg"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-border bg-bg p-2.5">
          <p className="font-mono text-[0.68rem] tracking-wider text-muted uppercase">3. Barrier / Fence Control</p>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => selectPreset(test, model, false)}
              className={`min-h-8 rounded border px-2 font-mono text-[0.72rem] transition-colors ${
                !fenced
                  ? "border-bad bg-bad/15 font-semibold text-fg"
                  : "border-border bg-surface text-muted hover:text-fg"
              }`}
            >
              Unfenced
            </button>
            <button
              type="button"
              onClick={() => selectPreset(test, model, true)}
              className={`min-h-8 rounded border px-2 font-mono text-[0.72rem] transition-colors ${
                fenced
                  ? "border-good bg-good/15 font-semibold text-fg"
                  : "border-border bg-surface text-muted hover:text-fg"
              }`}
            >
              Add Fence
            </button>
          </div>
        </div>
      </div>

      {/* Live Phase Banner */}
      <div
        className={`mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 ${
          outcome.allowed
            ? "border-bad/60 bg-bad/10"
            : "border-good/60 bg-good/10"
        }`}
      >
        <div>
          <p className="font-mono text-xs font-semibold text-fg">{phaseTitles[phase]}</p>
          <p className="mt-0.5 text-xs text-muted">{spec.question}</p>
        </div>
        <span
          className={`rounded border px-2.5 py-1 font-mono text-xs font-semibold ${
            outcome.allowed
              ? "border-bad bg-bg text-bad"
              : "border-good bg-bg text-good"
          }`}
        >
          {outcome.verdictLabel}
        </span>
      </div>

      {/* Animated SVG Pipeline + Store Buffer + Coherent Memory */}
      <div className="mt-4 overflow-x-auto rounded-lg border border-border bg-bg p-2">
        <svg viewBox="0 0 640 205" className="h-auto w-full min-w-[34rem]" role="img" aria-label="Litmus consistency microarchitecture simulator">
          {/* Core 0 */}
          <rect x="16" y="16" width="220" height="170" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="126" y="34" textAnchor="middle" fill="var(--color-accent)" fontSize="10" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            Core 0 (P0)
          </text>
          <text x="126" y="50" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
            {spec.p0}
          </text>

          {/* P0 Store Buffer */}
          <rect
            x="28"
            y="64"
            width="196"
            height="48"
            rx="4"
            fill={phase >= 1 && outcome.sbStalled ? "var(--color-bad)" : "var(--color-surface-2)"}
            fillOpacity={phase >= 1 && outcome.sbStalled ? 0.16 : 1}
            stroke={phase >= 1 && outcome.sbStalled ? "var(--color-bad)" : "var(--color-trace-bl)"}
          />
          <text x="126" y="83" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
            Store Buffer (FIFO / Coalescing)
          </text>
          <text x="126" y="100" textAnchor="middle" fill={phase >= 1 && outcome.sbStalled ? "var(--color-bad)" : "var(--color-good)"} fontSize="8" fontFamily="IBM Plex Mono, monospace">
            {phase === 0
              ? "Empty"
              : fenced || model === "SC"
                ? `Drained cleanly (${outcome.fenceName})`
                : outcome.sbStalled
                  ? "HOLDING ST locally! (Younger LD bypassed)"
                  : "Ordered drain to L1D"}
          </text>

          {/* P0 Register / LQ */}
          <rect x="28" y="124" width="196" height="48" rx="4" fill="var(--color-surface-2)" stroke="var(--color-border)" />
          <text x="126" y="143" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">
            Register / Load Queue State
          </text>
          <text x="126" y="161" textAnchor="middle" fill={outcome.allowed && phase >= 2 ? "var(--color-bad)" : "var(--color-good)"} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {p0Val}
          </text>

          {/* Center Coherent Fabric / L1D Home Node */}
          <rect x="254" y="34" width="132" height="134" rx="6" fill="var(--color-surface-2)" stroke={phase >= 2 ? "var(--color-accent)" : "var(--color-border)"} />
          <text x="320" y="54" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            Coherent Fabric
          </text>
          <text x="320" y="70" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">
            SWMR Single-Location
          </text>
          <rect x="268" y="84" width="104" height="32" rx="4" fill="var(--color-bg)" stroke="var(--color-border)" />
          <text x="320" y="104" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
            {phase >= 2 ? (test === "MP" ? "data=42 · flag=1" : "X=1 · Y=1") : "X=0 · Y=0"}
          </text>
          <text x="320" y="138" textAnchor="middle" fill={outcome.allowed ? "var(--color-bad)" : "var(--color-good)"} fontSize="8" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
            {outcome.allowed ? "Reordered Across" : "Consistency Enforced"}
          </text>
          <text x="320" y="152" textAnchor="middle" fill="var(--color-muted)" fontSize="7.5" fontFamily="IBM Plex Mono, monospace">
            {outcome.allowed ? "Distinct Addresses" : outcome.fenceName}
          </text>

          {/* Fabric arrows */}
          <line x1="236" y1="88" x2="254" y2="88" stroke={phase >= 1 ? "var(--color-accent)" : "var(--color-border)"} strokeWidth="2" />
          <line x1="386" y1="88" x2="404" y2="88" stroke={phase >= 1 ? "var(--color-trace-bl)" : "var(--color-border)"} strokeWidth="2" />

          {/* Core 1 */}
          <rect x="404" y="16" width="220" height="170" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="514" y="34" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="10" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {test === "IRIW" ? "Readers (P2 & P3)" : "Core 1 (P1)"}
          </text>
          <text x="514" y="50" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
            {spec.p1}
          </text>

          <rect
            x="416"
            y="64"
            width="196"
            height="48"
            rx="4"
            fill={phase >= 1 && outcome.lqReordered ? "var(--color-bad)" : "var(--color-surface-2)"}
            fillOpacity={phase >= 1 && outcome.lqReordered ? 0.16 : 1}
            stroke={phase >= 1 && outcome.lqReordered ? "var(--color-bad)" : "var(--color-trace-bl)"}
          />
          <text x="514" y="83" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
            {test === "MP" || test === "CoRR" ? "OoO Load Queue (LQ)" : "Peer Store Buffer / LQ"}
          </text>
          <text x="514" y="100" textAnchor="middle" fill={phase >= 1 && outcome.lqReordered ? "var(--color-bad)" : "var(--color-good)"} fontSize="8" fontFamily="IBM Plex Mono, monospace">
            {phase === 0
              ? "Idle"
              : fenced || model === "SC" || test === "CoRR"
                ? test === "CoRR"
                  ? "Snoop triggers LQ Replay!"
                  : `Blocked by ${outcome.fenceName}`
                : outcome.lqReordered
                  ? "Speculative read bypassed!"
                  : "In-order read commit"}
          </text>

          <rect x="416" y="124" width="196" height="48" rx="4" fill="var(--color-surface-2)" stroke="var(--color-border)" />
          <text x="514" y="143" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">
            Observed Outcome
          </text>
          <text x="514" y="161" textAnchor="middle" fill={outcome.allowed && phase >= 2 ? "var(--color-bad)" : "var(--color-good)"} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {p1Val}
          </text>
        </svg>
      </div>

      {/* Explanation & Model Comparison */}
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="rounded-lg border border-border bg-bg p-3 text-xs leading-relaxed">
          <p className="font-mono text-[0.68rem] font-semibold tracking-wider text-accent uppercase">
            Microarchitectural Root Cause ({spec.id})
          </p>
          <p className="mt-1 text-fg/95">{spec.mechanism}</p>
        </div>
        <div className="rounded-lg border border-border bg-bg p-3 text-xs leading-relaxed">
          <p className="font-mono text-[0.68rem] font-semibold tracking-wider text-good uppercase">
            Hardware Fence / Coherence Repair
          </p>
          <p className="mt-1 text-fg/95">{spec.fencedFix}</p>
        </div>
      </div>
    </section>
  );
}
