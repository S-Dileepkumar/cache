import { useEffect, useState } from "react";

type AttackMode = "flush_reload" | "prime_probe" | "spectre_v1";
type SpeedMode = 0.25 | 0.5 | 1 | 2;

const SPEEDS: SpeedMode[] = [0.25, 0.5, 1, 2];

export function SecurityLab() {
  const [attack, setAttack] = useState<AttackMode>("flush_reload");
  const [catEnabled, setCatEnabled] = useState(false);
  const [lfenceEnabled, setLfenceEnabled] = useState(false);
  const [disableDedup, setDisableDedup] = useState(false);
  const [phase, setPhase] = useState(0); // 0..3
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<SpeedMode>(1);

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

  // Evaluate whether current defenses block the active side-channel
  const mitigated =
    (attack === "flush_reload" && disableDedup) ||
    (attack === "prime_probe" && catEnabled) ||
    (attack === "spectre_v1" && (lfenceEnabled || (catEnabled && disableDedup)));

  const selectAttack = (next: AttackMode) => {
    setPlaying(false);
    setAttack(next);
    setPhase(0);
  };

  const phaseDescriptions: Record<AttackMode, string[]> = {
    flush_reload: [
      "Step 0: Shared read-only AES T-table page mapped in both Victim and Attacker.",
      "Step 1: Attacker issues CLFLUSH(probe[secret*64]), clearing line from L3 & L1D.",
      disableDedup
        ? "Step 2: Victim uses private non-deduplicated physical frame — Attacker's probe page stays un-touched!"
        : "Step 2: Victim executes AES lookup -> loads probe[secret*64] back into shared L3/L1D!",
      mitigated
        ? "Step 3 Result: All probes miss at ~220 cycles! Secret leakage bandwidth drops to 0 B/s."
        : "Step 3 Result: Attacker measures RDTSCP = 38 cycles on index #k vs 225 cycles elsewhere -> Secret byte leaked!",
    ],
    prime_probe: [
      "Step 0: Zero shared pages needed — Attacker discovers congruent eviction set in L3 Set #12.",
      catEnabled
        ? "Step 1: Attacker primes Ways 4..7 (CLOS1); Victim is pinned by Intel CAT exclusively to Ways 0..3 (CLOS0)!"
        : "Step 1: Attacker fills ALL 4 ways (W0..W3) of L3 Set #12 with its own pointer-chase buffer.",
      catEnabled
        ? "Step 2: Victim allocates inside CLOS0 (W0..W3) -> Zero attacker lines evicted from CLOS1!"
        : "Step 2: Victim touches Set #12 -> LRU/PLRU evicts Attacker Way #1 out to DRAM!",
      mitigated
        ? "Step 3 Result: Probe walks W4..W7 cleanly at ~42 cycles -> Set #12 activity completely invisible (0 B/s)."
        : "Step 3 Result: Probe measures 235-cycle spike on evicted Way #1 -> Cross-VM secret bit recovered!",
    ],
    spectre_v1: [
      "Step 0: Branch predictor trained taken on (x < array1_size); array1_size flushed from cache.",
      lfenceEnabled
        ? "Step 1: Attacker passes out-of-bounds x; LFENCE / CSDB stalls speculative loads behind branch resolution!"
        : "Step 1: CPU speculates past unresolved branch: Load #1 reads secret = array1[x] inside ROB.",
      lfenceEnabled
        ? "Step 2: array1_size returns -> bounds check fails -> pipeline squashes BEFORE Load #2 issues!"
        : "Step 2: Transient Load #2 fetches probe[secret * 4096] into L1D, then ROB squashes architectural state!",
      mitigated
        ? "Step 3 Result: probe[] never touches L1D/L3 -> 0 B/s transient leakage!"
        : "Step 3 Result: Architectural registers are clean, yet RDTSCP hits probe[secret * 4096] in 4 cycles -> Kernel secret leaked!",
    ],
  };

  // Cycle timing histogram bar heights
  const hitCycles = mitigated ? 220 : attack === "spectre_v1" ? 4 : 38;
  const missCycles = 225;
  const leakRate = mitigated ? "0 B/s (Blocked)" : attack === "spectre_v1" ? "~310 KB/s" : "~48 KB/s";

  return (
    <section
      id="lab-security"
      className="my-8 max-w-4xl rounded-xl border border-border bg-surface p-4 md:p-6"
      aria-label="Side-Channel and Hardware Isolation Simulator"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[0.7rem] tracking-[0.16em] text-accent uppercase">
            Lab 8 · Topics 67–69 · Microarchitectural Security Lab
          </p>
          <h3 className="mt-0.5 text-lg font-semibold text-fg">
            Side-Channel &amp; Hardware Isolation Simulator (Flush+Reload · Prime+Probe · Spectre v1)
          </h3>
          <p className="mt-1 text-xs text-muted">
            Step through cache timing and transient ROB leaks, then engage Intel CAT bitmasks, LFENCE barriers, or KSM isolation to watch the side-channel histogram collapse.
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

      {/* Attack Vector & Defense Matrix */}
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div className="rounded-lg border border-border bg-bg p-2.5">
          <p className="font-mono text-[0.68rem] tracking-wider text-muted uppercase">1. Attack Vector</p>
          <div className="mt-1.5 grid grid-cols-3 gap-1.5">
            {(
              [
                ["flush_reload", "Flush+Reload"],
                ["prime_probe", "Prime+Probe"],
                ["spectre_v1", "Spectre v1"],
              ] as [AttackMode, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => selectAttack(id)}
                className={`min-h-8 rounded border px-2 font-mono text-[0.72rem] transition-colors ${
                  attack === id
                    ? "border-accent bg-accent/15 font-semibold text-fg"
                    : "border-border bg-surface text-muted hover:text-fg"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-border bg-bg p-2.5">
          <p className="font-mono text-[0.68rem] tracking-wider text-muted uppercase">2. Hardware / OS Isolation Defenses</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setCatEnabled((v) => !v)}
              className={`min-h-8 flex-1 rounded border px-2 font-mono text-[0.7rem] transition-colors ${
                catEnabled
                  ? "border-good bg-good/15 font-semibold text-good"
                  : "border-border bg-surface text-muted hover:text-fg"
              }`}
            >
              {catEnabled ? "✓ Intel CAT Ways" : "Intel CAT Ways"}
            </button>
            <button
              type="button"
              onClick={() => setLfenceEnabled((v) => !v)}
              className={`min-h-8 flex-1 rounded border px-2 font-mono text-[0.7rem] transition-colors ${
                lfenceEnabled
                  ? "border-good bg-good/15 font-semibold text-good"
                  : "border-border bg-surface text-muted hover:text-fg"
              }`}
            >
              {lfenceEnabled ? "✓ LFENCE Gate" : "LFENCE Gate"}
            </button>
            <button
              type="button"
              onClick={() => setDisableDedup((v) => !v)}
              className={`min-h-8 flex-1 rounded border px-2 font-mono text-[0.7rem] transition-colors ${
                disableDedup
                  ? "border-good bg-good/15 font-semibold text-good"
                  : "border-border bg-surface text-muted hover:text-fg"
              }`}
            >
              {disableDedup ? "✓ No Shared KSM" : "No Shared KSM"}
            </button>
          </div>
        </div>
      </div>

      {/* Status Bar */}
      <div
        className={`mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 ${
          phase === 3
            ? mitigated
              ? "border-good/60 bg-good/10"
              : "border-bad/60 bg-bad/10"
            : "border-border bg-surface-2"
        }`}
      >
        <p className="font-mono text-xs text-fg">{phaseDescriptions[attack][phase]}</p>
        <span
          className={`rounded border px-2.5 py-1 font-mono text-xs font-semibold ${
            mitigated ? "border-good bg-bg text-good" : "border-bad bg-bg text-bad"
          }`}
        >
          Leak Rate: {leakRate}
        </span>
      </div>

      {/* Live SVG Visualization */}
      <div className="mt-4 overflow-x-auto rounded-lg border border-border bg-bg p-2">
        <svg viewBox="0 0 640 195" className="h-auto w-full min-w-[34rem]" role="img" aria-label="Side channel cache ways and RDTSCP histogram">
          {/* Left Panel: Microarchitectural State */}
          <rect x="14" y="14" width="320" height="168" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="174" y="34" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {attack === "prime_probe"
              ? `L3 Set #12 Ways (${catEnabled ? "CAT Split: 0x0F / 0xF0" : "Shared Pool 0xFF"})`
              : attack === "spectre_v1"
                ? `ROB Speculative Window + L1D Probes`
                : `Shared Read-Only Page vs. L3 Lines`}
          </text>

          {attack === "prime_probe" ? (
            <g>
              {Array.from({ length: 8 }, (_, w) => {
                const isAttacker = catEnabled ? w >= 4 : true;
                const victimHit =
                  phase >= 2 &&
                  ((catEnabled && w === 1) || (!catEnabled && w === 1));
                const ownerLabel = catEnabled
                  ? victimHit
                    ? "VIC"
                    : w < 4
                      ? "CLOS0"
                      : "ATK"
                  : victimHit
                    ? "EVICT"
                    : "ATK";
                const col = victimHit
                  ? catEnabled
                    ? "var(--color-good)"
                    : "var(--color-bad)"
                  : isAttacker
                    ? "var(--color-trace-bl)"
                    : "var(--color-muted)";
                return (
                  <g key={w}>
                    <rect
                      x={26 + w * 37}
                      y="54"
                      width="33"
                      height="58"
                      rx="3"
                      fill={col}
                      fillOpacity={victimHit ? 0.25 : 0.12}
                      stroke={col}
                    />
                    <text x={42 + w * 37} y="74" textAnchor="middle" fill="var(--color-fg)" fontSize="8" fontFamily="IBM Plex Mono, monospace">
                      W{w}
                    </text>
                    <text x={42 + w * 37} y="94" textAnchor="middle" fill={col} fontSize="7" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                      {phase === 0 ? "-" : ownerLabel}
                    </text>
                  </g>
                );
              })}
              <text x="174" y="138" textAnchor="middle" fill={catEnabled ? "var(--color-good)" : "var(--color-muted)"} fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
                {catEnabled
                  ? "CLOS0 (Ways 0-3) never evicts CLOS1 (Ways 4-7)!"
                  : "Victim allocation in Way 1 evicts Attacker probe!"}
              </text>
              <text x="174" y="158" textAnchor="middle" fill="var(--color-fg)" fontSize="8" fontFamily="IBM Plex Mono, monospace">
                {catEnabled ? "Intel CAT Mask Active" : "Prime+Probe Contention Active"}
              </text>
            </g>
          ) : attack === "spectre_v1" ? (
            <g>
              {[
                { lbl: "Branch (x<sz)", sub: lfenceEnabled ? "LFENCE Wait" : "Mispredicted", y: 50, col: lfenceEnabled ? "var(--color-good)" : "var(--color-accent)" },
                { lbl: "Load1: s=arr1[x]", sub: phase >= 1 && !lfenceEnabled ? "Secret Byte" : "Gated", y: 88, col: phase >= 1 && !lfenceEnabled ? "var(--color-bad)" : "var(--color-muted)" },
                { lbl: "Load2: probe[s*4K]", sub: phase >= 2 && !mitigated ? "Cached L1D!" : "Never Issued", y: 126, col: phase >= 2 && !mitigated ? "var(--color-bad)" : "var(--color-good)" },
              ].map((b) => (
                <g key={b.lbl}>
                  <rect x="28" y={b.y} width="292" height="30" rx="4" fill="var(--color-surface-2)" stroke={b.col} />
                  <text x="40" y={b.y + 19} fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
                    {b.lbl}
                  </text>
                  <text x="308" y={b.y + 19} textAnchor="end" fill={b.col} fontSize="8.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                    {b.sub}
                  </text>
                </g>
              ))}
            </g>
          ) : (
            <g>
              {[0, 1, 2, 3].map((slot) => {
                const isTarget = slot === 2;
                const hit = isTarget && phase >= 2 && !disableDedup;
                const flushed = phase === 1;
                const col = hit ? "var(--color-bad)" : flushed ? "var(--color-accent)" : "var(--color-border)";
                return (
                  <g key={slot}>
                    <rect x="28" y={50 + slot * 30} width="292" height="24" rx="4" fill={hit ? "var(--color-bad)" : "var(--color-surface-2)"} fillOpacity={hit ? 0.2 : 1} stroke={col} />
                    <text x="40" y={66 + slot * 30} fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
                      Line probe[{slot}] {isTarget ? "(secret idx)" : ""}
                    </text>
                    <text x="308" y={66 + slot * 30} textAnchor="end" fill={hit ? "var(--color-bad)" : "var(--color-good)"} fontSize="8" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                      {phase === 0 ? "Shared" : flushed ? "CLFLUSHED" : hit ? "RELOADED (~38c)" : "DRAM Miss (~225c)"}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* Right Panel: RDTSCP Timing Histogram */}
          <rect x="348" y="14" width="278" height="168" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="487" y="34" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            Attacker RDTSCP Probe Latency
          </text>
          <line x1="370" y1="142" x2="606" y2="142" stroke="var(--color-muted)" />

          {/* Threshold line */}
          <line x1="487" y1="48" x2="487" y2="146" stroke="var(--color-accent)" strokeDasharray="3 3" />
          <text x="487" y="158" textAnchor="middle" fill="var(--color-accent)" fontSize="8" fontFamily="IBM Plex Mono, monospace">
            Threshold 110 cyc
          </text>

          {/* Target bar */}
          {(() => {
            const c = phase < 3 ? 225 : hitCycles;
            const fast = c < 110;
            const barX = fast ? 394 : 532;
            const barH = fast ? 76 : 62;
            const col = fast ? "var(--color-bad)" : "var(--color-good)";
            return (
              <g>
                <rect x={barX} y={142 - barH} width="46" height={barH} fill={col} fillOpacity="0.38" stroke={col} />
                <text x={barX + 23} y={136 - barH} textAnchor="middle" fill={col} fontSize="8.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                  {c} cyc
                </text>
                <text x={barX + 23} y="172" textAnchor="middle" fill={col} fontSize="8" fontFamily="IBM Plex Mono, monospace">
                  {fast ? "SECRET SIGNAL!" : "NO LEAK (Flat)"}
                </text>
              </g>
            );
          })()}

          {/* Baseline miss reference */}
          {!mitigated && phase === 3 ? (
            <g>
              <rect x="536" y="88" width="42" height="54" fill="var(--color-surface-2)" stroke="var(--color-muted)" />
              <text x="557" y="82" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">
                {missCycles}c
              </text>
            </g>
          ) : null}
        </svg>
      </div>
    </section>
  );
}
