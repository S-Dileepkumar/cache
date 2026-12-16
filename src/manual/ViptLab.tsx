import { useEffect, useMemo, useRef, useState } from "react";

export function ViptLab() {
  const [cacheKb, setCacheKb] = useState(64);
  const [ways, setWays] = useState(4);
  const [pageKb, setPageKb] = useState(4);
  const [mode, setMode] = useState<"VIPT" | "PIPT">("VIPT");
  const [stage, setStage] = useState(3);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.25 | 0.5 | 1 | 2>(1);
  const [pulsePhase, setPulsePhase] = useState(1);
  const rafRef = useRef<number | null>(null);

  const info = useMemo(() => {
    const waySizeKb = cacheKb / ways;
    const pageBits = Math.round(Math.log2(pageKb * 1024));
    const offsetBits = 6; // 64 B line
    const numSets = (cacheKb * 1024) / (64 * ways);
    const indexBits = Math.round(Math.log2(numSets));
    const colorBits = Math.max(0, indexBits + offsetBits - pageBits);
    const hasAliasing = waySizeKb > pageKb;

    const va1Set = 0x10;
    const va2Set = hasAliasing ? va1Set ^ (1 << (indexBits - colorBits)) : va1Set;

    return {
      waySizeKb,
      pageBits,
      offsetBits,
      numSets,
      indexBits,
      colorBits,
      hasAliasing,
      va1Set,
      va2Set,
    };
  }, [cacheKb, ways, pageKb]);

  const animateStage = (nextStage: number) => {
    setStage(nextStage);
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    setPulsePhase(0);
    const duration = Math.round(480 / speed);
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      setPulsePhase(p);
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
      setStage((s) => {
        if (s >= 3) {
          setPlaying(false);
          return s;
        }
        const nxt = s + 1;
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
        setPulsePhase(0);
        const duration = Math.round(480 / speed);
        const t0 = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - t0) / duration);
          setPulsePhase(p);
          if (p < 1) {
            rafRef.current = requestAnimationFrame(tick);
          } else {
            rafRef.current = null;
          }
        };
        rafRef.current = requestAnimationFrame(tick);
        return nxt;
      });
    }, Math.round(850 / speed));
    return () => window.clearInterval(id);
  }, [playing, speed]);

  const stageNote =
    mode === "VIPT"
      ? [
          "Cycle 0: Effective VA computed by AGU (48-bit VA).",
          "Cycle 1 (PARALLEL): dTLB translates VPN → PFN at the exact same instant L1D decodes Set Index from low VA bits.",
          info.hasAliasing
            ? `Cycle 2: Tag Compare. WARNING: Way Size (${info.waySizeKb} KB) > Page Size (${pageKb} KB)! ${info.colorBits} index bit(s) came from VPN (not page offset), so VA1 (Set ${info.va1Set}) and VA2 (Set ${info.va2Set}) alias to different sets!`
            : `Cycle 2: Tag Compare. Safe VIPT: Way Size (${info.waySizeKb} KB) ≤ Page Size (${pageKb} KB) — every Set Index bit lies inside the invariant ${info.pageBits}-bit Page Offset.`,
          info.hasAliasing
            ? "Cycle 3: Aliasing requires hardware synonym back-invalidation or OS page coloring to prevent two stale dirty copies of one PA."
            : "Cycle 3: 1-cycle faster hit path than PIPT with zero virtual synonym hazard.",
        ][stage]
      : [
          "Cycle 0: Effective VA computed by AGU (48-bit VA).",
          "Cycle 1 (SERIAL): dTLB must translate VPN → PFN FIRST; L1D index decoder sits idle waiting for physical bits.",
          "Cycle 2: Physical Set Index decoded; Tag RAM and Data RAM arrays read.",
          "Cycle 3: Physical Tag Compare + Way-MUX. Zero aliasing possible, but +1 cycle critical-path penalty vs VIPT.",
        ][stage];

  const sweepX = 128 + stage * 124 + Math.round(pulsePhase * 42);
  const aliasHazard = info.hasAliasing && mode === "VIPT";

  return (
    <section id="lab-vipt" className="scroll-mt-24 my-10 rounded-lg border border-accent/40 bg-surface">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-border px-4 py-4">
        <div>
          <p className="font-mono text-[0.7rem] tracking-[0.16em] text-accent uppercase">
            Module 6 lab — VIPT vs. PIPT &amp; aliasing detector
          </p>
          <h3 className="text-xl font-semibold text-fg">Parallel TLB–Cache pipeline &amp; virtual synonym aliasing detector</h3>
          <p className="max-w-2xl text-sm text-muted">
            Vary Cache Size, Ways, and Page Size across the 4 KB / 16 KB / 64 KB Page Offset boundary to race VIPT against PIPT and see when Way Size &gt; Page Size forks virtual synonyms into colliding sets.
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
            {mode} · cycle {stage}/3
          </p>
        </div>
      </header>

      <div className="grid gap-3 border-b border-border px-4 py-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block">
          <span className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">Lookup Mode</span>
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as "VIPT" | "PIPT")}
            className="mt-1 min-h-10 w-full rounded-md border border-border bg-bg px-3 font-mono text-sm text-fg"
          >
            <option value="VIPT">VIPT (Parallel)</option>
            <option value="PIPT">PIPT (Serial)</option>
          </select>
        </label>
        <label className="block">
          <span className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">L1D Cache Size</span>
          <select
            value={cacheKb}
            onChange={(e) => setCacheKb(Number(e.target.value))}
            className="mt-1 min-h-10 w-full rounded-md border border-border bg-bg px-3 font-mono text-sm text-fg"
          >
            {[16, 32, 64, 128].map((v) => (
              <option key={v} value={v}>
                {v} KB
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">Associativity</span>
          <select
            value={ways}
            onChange={(e) => setWays(Number(e.target.value))}
            className="mt-1 min-h-10 w-full rounded-md border border-border bg-bg px-3 font-mono text-sm text-fg"
          >
            {[2, 4, 8, 16].map((v) => (
              <option key={v} value={v}>
                {v}-way
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">OS Page Size</span>
          <select
            value={pageKb}
            onChange={(e) => setPageKb(Number(e.target.value))}
            className="mt-1 min-h-10 w-full rounded-md border border-border bg-bg px-3 font-mono text-sm text-fg"
          >
            {[4, 16, 64].map((v) => (
              <option key={v} value={v}>
                {v} KB ({Math.round(Math.log2(v * 1024))}b offset)
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Animated VIPT vs PIPT Pipeline Race */}
      <div className="px-4 pt-4">
        <div className="rounded-md border border-border bg-bg p-3">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">
            <span>Animated Pipeline Timing Comparison (VIPT Parallel vs PIPT Serial)</span>
            <span className={mode === "VIPT" ? "text-good" : "text-accent"}>Active Track: {mode}</span>
          </div>
          <svg viewBox="0 0 640 162" className="h-auto w-full" role="img" aria-label="VIPT vs PIPT pipeline race diagram">
            {/* Cycle column headers */}
            {["C0: AGU", "C1: TLB / IDX", "C2: CMP / SRAM", "C3: RETIRE / MUX"].map((lbl, c) => (
              <g key={lbl}>
                <line x1={120 + c * 124} y1="14" x2={120 + c * 124} y2="152" stroke="var(--color-border)" strokeDasharray="3 3" />
                <text
                  x={182 + c * 124}
                  y="14"
                  textAnchor="middle"
                  fill={stage === c ? "var(--color-accent)" : "var(--color-muted)"}
                  fontSize="9.5"
                  fontWeight={stage === c ? "700" : "400"}
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {lbl}
                </text>
              </g>
            ))}

            {/* Animated clock sweep line */}
            <line
              x1={Math.min(610, sweepX)}
              y1="20"
              x2={Math.min(610, sweepX)}
              y2="152"
              stroke={mode === "VIPT" ? "var(--color-good)" : "var(--color-accent)"}
              strokeWidth="2"
              opacity="0.7"
            />

            {/* Row 1: VIPT */}
            <text x="14" y="54" fill={mode === "VIPT" ? "var(--color-good)" : "var(--color-muted)"} fontSize="10.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
              VIPT (3 cyc)
            </text>
            <rect
              x="126"
              y="32"
              width="112"
              height="36"
              rx="4"
              fill="var(--color-surface-2)"
              stroke={stage >= 0 && mode === "VIPT" ? "var(--color-trace-bl)" : "var(--color-border)"}
              opacity={mode === "VIPT" ? 1 : 0.45}
            />
            <text x="182" y="54" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
              VA = Base + Off
            </text>

            {/* C1 Parallel dTLB + SRAM */}
            <rect
              x="250"
              y="26"
              width="112"
              height="22"
              rx="3"
              fill={stage >= 1 && mode === "VIPT" ? "var(--color-trace-blb)" : "var(--color-surface-2)"}
              fillOpacity={stage >= 1 && mode === "VIPT" ? 0.22 : 1}
              stroke={stage >= 1 && mode === "VIPT" ? "var(--color-trace-blb)" : "var(--color-border)"}
              opacity={mode === "VIPT" ? 1 : 0.45}
            />
            <text x="306" y="40" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              dTLB VPN→PFN
            </text>
            <rect
              x="250"
              y="52"
              width="112"
              height="22"
              rx="3"
              fill={stage >= 1 && mode === "VIPT" ? "var(--color-good)" : "var(--color-surface-2)"}
              fillOpacity={stage >= 1 && mode === "VIPT" ? 0.22 : 1}
              stroke={stage >= 1 && mode === "VIPT" ? "var(--color-good)" : "var(--color-border)"}
              opacity={mode === "VIPT" ? 1 : 0.45}
            />
            <text x="306" y="66" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              Set Idx + SRAM∥
            </text>

            <rect
              x="374"
              y="32"
              width="112"
              height="36"
              rx="4"
              fill={stage >= 2 && mode === "VIPT" ? (aliasHazard ? "var(--color-bad)" : "var(--color-good)") : "var(--color-surface-2)"}
              fillOpacity={stage >= 2 && mode === "VIPT" ? 0.2 : 1}
              stroke={stage >= 2 && mode === "VIPT" ? (aliasHazard ? "var(--color-bad)" : "var(--color-good)") : "var(--color-border)"}
              opacity={mode === "VIPT" ? 1 : 0.45}
            />
            <text x="430" y="48" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              Tag CMP + MUX
            </text>
            <text x="430" y="61" textAnchor="middle" fill={aliasHazard ? "var(--color-bad)" : "var(--color-good)"} fontSize="8" fontFamily="IBM Plex Mono, monospace">
              {aliasHazard ? "SYNONYM CHECK!" : "HIT → PRF!"}
            </text>

            <rect
              x="498"
              y="32"
              width="112"
              height="36"
              rx="4"
              fill="var(--color-bg)"
              stroke={stage >= 3 && mode === "VIPT" ? "var(--color-good)" : "var(--color-border)"}
              strokeDasharray="4 3"
              opacity={mode === "VIPT" ? 0.95 : 0.45}
            />
            <text x="554" y="54" textAnchor="middle" fill={stage >= 3 ? "var(--color-good)" : "var(--color-muted)"} fontSize="9" fontFamily="IBM Plex Mono, monospace">
              {aliasHazard ? "Back-Inv Guard" : "1 cyc Saved"}
            </text>

            {/* Row 2: PIPT */}
            <text x="14" y="122" fill={mode === "PIPT" ? "var(--color-accent)" : "var(--color-muted)"} fontSize="10.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
              PIPT (4 cyc)
            </text>
            <rect
              x="126"
              y="100"
              width="112"
              height="36"
              rx="4"
              fill="var(--color-surface-2)"
              stroke={stage >= 0 && mode === "PIPT" ? "var(--color-trace-bl)" : "var(--color-border)"}
              opacity={mode === "PIPT" ? 1 : 0.45}
            />
            <text x="182" y="122" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
              VA = Base + Off
            </text>

            <rect
              x="250"
              y="100"
              width="112"
              height="36"
              rx="4"
              fill={stage >= 1 && mode === "PIPT" ? "var(--color-trace-blb)" : "var(--color-surface-2)"}
              fillOpacity={stage >= 1 && mode === "PIPT" ? 0.2 : 1}
              stroke={stage >= 1 && mode === "PIPT" ? "var(--color-trace-blb)" : "var(--color-border)"}
              opacity={mode === "PIPT" ? 1 : 0.45}
            />
            <text x="306" y="115" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              dTLB Serial Only
            </text>
            <text x="306" y="128" textAnchor="middle" fill="var(--color-bad)" fontSize="8" fontFamily="IBM Plex Mono, monospace">
              SRAM Waits PFN
            </text>

            <rect
              x="374"
              y="100"
              width="112"
              height="36"
              rx="4"
              fill={stage >= 2 && mode === "PIPT" ? "var(--color-accent)" : "var(--color-surface-2)"}
              fillOpacity={stage >= 2 && mode === "PIPT" ? 0.18 : 1}
              stroke={stage >= 2 && mode === "PIPT" ? "var(--color-accent)" : "var(--color-border)"}
              opacity={mode === "PIPT" ? 1 : 0.45}
            />
            <text x="430" y="122" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              Phys Idx + SRAM
            </text>

            <rect
              x="498"
              y="100"
              width="112"
              height="36"
              rx="4"
              fill={stage >= 3 && mode === "PIPT" ? "var(--color-good)" : "var(--color-surface-2)"}
              fillOpacity={stage >= 3 && mode === "PIPT" ? 0.2 : 1}
              stroke={stage >= 3 && mode === "PIPT" ? "var(--color-good)" : "var(--color-border)"}
              opacity={mode === "PIPT" ? 1 : 0.45}
            />
            <text x="554" y="116" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              Tag CMP + MUX
            </text>
            <text x="554" y="129" textAnchor="middle" fill="var(--color-good)" fontSize="8" fontFamily="IBM Plex Mono, monospace">
              Zero Aliasing (+1c)
            </text>
          </svg>
        </div>
      </div>

      {/* VA / PA Boundary & Synonym Fork Diagram */}
      <div className="p-4">
        <div className="rounded-md border border-border bg-bg p-3">
          <p className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">
            Virtual Address boundary vs. Cache Index (64 B lines)
          </p>
          <svg viewBox="0 0 640 148" className="mt-2 h-auto w-full" role="img" aria-label="VIPT page offset boundary">
            {/* VPN */}
            <rect x="20" y="24" width="290" height="44" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-blb)" />
            <text x="165" y="43" textAnchor="middle" fill="var(--color-fg)" fontSize="11" fontFamily="IBM Plex Mono, monospace">
              Virtual Page Number (VPN) [47:{info.pageBits}]
            </text>
            <text x="165" y="59" textAnchor="middle" fill="var(--color-muted)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              Translated by dTLB → PFN
            </text>

            {/* Page Offset */}
            <rect x="316" y="24" width="304" height="44" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="468" y="43" textAnchor="middle" fill="var(--color-good)" fontSize="11" fontFamily="IBM Plex Mono, monospace">
              Invariant Page Offset [{info.pageBits - 1}:0] ({pageKb} KB)
            </text>
            <text x="468" y="59" textAnchor="middle" fill="var(--color-muted)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              VA == PA (untranslated)
            </text>

            {/* Cache index bracket */}
            {info.hasAliasing ? (
              <>
                <rect x="245" y="88" width="71" height="34" rx="4" fill="var(--color-bad)" opacity="0.22" stroke="var(--color-bad)" />
                <text x="280" y="109" textAnchor="middle" fill="var(--color-bad)" fontSize="10" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
                  Color ({info.colorBits}b)
                </text>
              </>
            ) : null}
            <rect
              x={info.hasAliasing ? 316 : 360}
              y="88"
              width={info.hasAliasing ? 184 : 140}
              height="34"
              rx="4"
              fill="var(--color-surface-2)"
              stroke="var(--color-trace-bl)"
            />
            <text
              x={info.hasAliasing ? 408 : 430}
              y="109"
              textAnchor="middle"
              fill="var(--color-trace-bl)"
              fontSize="10"
              fontFamily="IBM Plex Mono, monospace"
            >
              Set Index ({info.indexBits}b)
            </text>
            <rect x="506" y="88" width="114" height="34" rx="4" fill="var(--color-surface-2)" stroke="var(--color-border)" />
            <text x="563" y="109" textAnchor="middle" fill="var(--color-muted)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              Offset [5:0] (6b)
            </text>
          </svg>
        </div>

        {/* Synonym Collision Mapping SVG */}
        <div className="mt-3 rounded-md border border-border bg-bg p-3">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2 font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">
            <span>Synonym Set-Mapping Visualizer (Two VAs → Single Physical Frame 0x0012_3400)</span>
            <span className={aliasHazard ? "text-bad" : "text-good"}>
              {aliasHazard ? "COLLIDING SETS (SYNONYM HAZARD)" : "CONVERGED ON SINGLE SET"}
            </span>
          </div>
          <svg viewBox="0 0 640 108" className="h-auto w-full" role="img" aria-label="Synonym collision mapping">
            {/* VA1 & VA2 boxes */}
            <rect x="16" y="14" width="176" height="32" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
            <text x="104" y="34" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              VA1: 0x7FFF_0000_0400
            </text>
            <rect x="16" y="62" width="176" height="32" rx="4" fill="var(--color-surface-2)" stroke={aliasHazard ? "var(--color-bad)" : "var(--color-trace-bl)"} />
            <text x="104" y="82" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              VA2: 0x7FFF_0000_{info.hasAliasing ? "1400" : "0400"}
            </text>

            {/* Routing paths */}
            <path
              d={`M 192 30 C 265 30, 290 30, 358 30`}
              fill="none"
              stroke="var(--color-trace-bl)"
              strokeWidth="2.2"
            />
            <path
              d={aliasHazard ? "M 192 78 C 265 78, 290 78, 358 78" : "M 192 78 C 255 78, 285 36, 358 32"}
              fill="none"
              stroke={aliasHazard ? "var(--color-bad)" : "var(--color-good)"}
              strokeWidth="2.2"
            />

            {/* Target Sets */}
            <rect x="358" y="14" width="128" height="32" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="422" y="34" textAnchor="middle" fill="var(--color-good)" fontSize="10" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
              L1D Set #{info.va1Set}
            </text>

            <rect
              x="358"
              y="62"
              width="128"
              height="32"
              rx="4"
              fill={aliasHazard ? "var(--color-bad)" : "var(--color-bg)"}
              fillOpacity={aliasHazard ? 0.16 : 1}
              stroke={aliasHazard ? "var(--color-bad)" : "var(--color-border)"}
              strokeDasharray={aliasHazard ? undefined : "4 3"}
            />
            <text
              x="422"
              y="82"
              textAnchor="middle"
              fill={aliasHazard ? "var(--color-bad)" : "var(--color-muted)"}
              fontSize="10"
              fontWeight={aliasHazard ? "600" : "400"}
              fontFamily="IBM Plex Mono, monospace"
            >
              {aliasHazard ? `L1D Set #${info.va2Set} (DUP!)` : "Unused Set"}
            </text>

            {/* PA Destination */}
            <path d="M 486 30 L 522 54" stroke="var(--color-good)" strokeWidth="2" />
            {aliasHazard ? <path d="M 486 78 L 522 54" stroke="var(--color-bad)" strokeWidth="2" strokeDasharray="4 3" /> : null}
            <rect x="522" y="32" width="104" height="44" rx="5" fill="var(--color-surface-2)" stroke={aliasHazard ? "var(--color-bad)" : "var(--color-good)"} />
            <text x="574" y="51" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
              PA 0x0012_3400
            </text>
            <text x="574" y="66" textAnchor="middle" fill={aliasHazard ? "var(--color-bad)" : "var(--color-good)"} fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              {aliasHazard ? "2 Dirty Copies!" : "1 Coherent Line"}
            </text>
          </svg>
        </div>
      </div>

      <div className="grid gap-3 px-4 pb-2 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["WAY SIZE", `${info.waySizeKb} KB`],
          ["PAGE SIZE", `${pageKb} KB`],
          ["COLOR BITS", `${mode === "PIPT" ? 0 : info.colorBits} bits`],
          [
            "ALIASING STATUS",
            mode === "PIPT" ? "SAFE (PIPT)" : info.hasAliasing ? "SYNONYM HAZARD" : "SAFE (Way ≤ Page)",
          ],
        ].map(([k, v]) => (
          <div key={k} className="rounded-md border border-border bg-bg px-3 py-2">
            <p className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">{k}</p>
            <p className="font-mono text-sm text-fg">{v}</p>
          </div>
        ))}
      </div>

      <p className="px-4 py-3 text-sm leading-relaxed text-fg">{stageNote}</p>

      <div className="flex flex-wrap gap-2 border-t border-border px-4 py-4">
        <button
          type="button"
          className="min-h-11 rounded-md border border-border bg-surface-2 px-4 text-sm text-fg"
          onClick={() => {
            setPlaying(false);
            animateStage(0);
          }}
        >
          Reset
        </button>
        <button
          type="button"
          className="min-h-11 rounded-md border border-border bg-surface-2 px-4 text-sm text-fg"
          onClick={() => {
            setPlaying(false);
            animateStage(Math.min(3, stage + 1));
          }}
        >
          Step Forward
        </button>
        <button
          type="button"
          className="min-h-11 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg"
          onClick={() => {
            if (stage >= 3) animateStage(0);
            setPlaying((p) => !p);
          }}
        >
          {playing ? "Pause" : "Auto-Play"}
        </button>
      </div>
    </section>
  );
}
