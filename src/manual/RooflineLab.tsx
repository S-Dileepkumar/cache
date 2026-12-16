import { useMemo, useState } from "react";

interface ChipPreset {
  id: string;
  label: string;
  peakTflops: number;
  bwGBs: number;
  ai: number;
  mpki: number;
}

const CHIP_PRESETS: ChipPreset[] = [
  { id: "hbm_gpu", label: "HBM3e AI Accelerator", peakTflops: 1000, bwGBs: 4000, ai: 0.5, mpki: 14 },
  { id: "ddr_srv", label: "12-Ch DDR5 Server CPU", peakTflops: 8, bwGBs: 460, ai: 2.0, mpki: 9 },
  { id: "unified", label: "Unified LPDDR5X Workstation", peakTflops: 28, bwGBs: 540, ai: 12, mpki: 4 },
];

export function RooflineLab() {
  const [peakTflops, setPeakTflops] = useState(1000);
  const [bwGBs, setBwGBs] = useState(4000);
  const [baseAI, setBaseAI] = useState(0.5);
  const [mpki, setMpki] = useState(14);

  const [optTile, setOptTile] = useState(false);
  const [optFuse, setOptFuse] = useState(false);
  const [optNt, setOptNt] = useState(false);
  const [optSimd, setOptSimd] = useState(false);

  const applyPreset = (p: ChipPreset) => {
    setPeakTflops(p.peakTflops);
    setBwGBs(p.bwGBs);
    setBaseAI(p.ai);
    setMpki(p.mpki);
  };

  const metrics = useMemo(() => {
    // BW in TB/s for TFLOP/s = TB/s * AI
    const bwTBs = bwGBs / 1000;
    const ridgeAI = peakTflops / Math.max(0.001, bwTBs);

    // Base kernel attainable TFLOP/s (also penalized slightly if high MPKI -> poor MLP)
    const mlpFactor = mpki > 12 ? 0.72 : mpki > 5 ? 0.88 : 1.0;
    const baseCeiling = Math.min(peakTflops, bwTBs * baseAI);
    const basePerf = baseCeiling * (baseAI < ridgeAI ? mlpFactor : 0.85);

    // Optimization multipliers on Arithmetic Intensity (bytes reduction) & ALU utilization
    let aiMult = 1;
    if (optTile) aiMult *= 8;
    if (optFuse) aiMult *= 4;
    if (optNt) aiMult *= 1.8;

    const newAI = Math.min(2048, baseAI * aiMult);
    const newCeiling = Math.min(peakTflops, bwTBs * newAI);
    const computeEff = optSimd ? 0.96 : 0.65;
    const newPerf = newCeiling * (newAI < ridgeAI ? (optTile ? 0.94 : mlpFactor) : computeEff);

    const speedup = newPerf / Math.max(0.0001, basePerf);
    const baseMemoryBound = baseAI < ridgeAI;
    const optMemoryBound = newAI < ridgeAI;

    return {
      bwTBs,
      ridgeAI,
      basePerf,
      newAI,
      newPerf,
      speedup,
      baseMemoryBound,
      optMemoryBound,
    };
  }, [peakTflops, bwGBs, baseAI, mpki, optTile, optFuse, optNt, optSimd]);

  // SVG Log-Log coordinate mapper
  const xMinLog = Math.log10(0.0625);
  const xMaxLog = Math.log10(2048);
  const yMinLog = Math.log10(0.05);
  const yMaxLog = Math.log10(2500);

  const toX = (aiVal: number) => {
    const clamped = Math.max(0.0625, Math.min(2048, aiVal));
    return 62 + ((Math.log10(clamped) - xMinLog) / (xMaxLog - xMinLog)) * 540;
  };
  const toY = (tflops: number) => {
    const clamped = Math.max(0.05, Math.min(2500, tflops));
    return 184 - ((Math.log10(clamped) - yMinLog) / (yMaxLog - yMinLog)) * 156;
  };

  // Polyline points for main roofline: min(peakTflops, bwTBs * x)
  const leftAi = 0.0625;
  const leftY = Math.min(peakTflops, metrics.bwTBs * leftAi);
  const ridgeX = Math.max(leftAi, Math.min(2048, metrics.ridgeAI));
  const ridgeY = Math.min(peakTflops, metrics.bwTBs * ridgeX);

  const roofPoints =
    metrics.ridgeAI <= 0.0625
      ? `${toX(leftAi)},${toY(peakTflops)} ${toX(2048)},${toY(peakTflops)}`
      : metrics.ridgeAI >= 2048
        ? `${toX(leftAi)},${toY(leftY)} ${toX(2048)},${toY(Math.min(peakTflops, metrics.bwTBs * 2048))}`
        : `${toX(leftAi)},${toY(leftY)} ${toX(ridgeX)},${toY(ridgeY)} ${toX(2048)},${toY(peakTflops)}`;

  // Secondary L2 cache bandwidth roof (3.2x DRAM bandwidth)
  const l2Bw = metrics.bwTBs * 3.2;
  const l2Ridge = peakTflops / l2Bw;
  const l2Points = `${toX(leftAi)},${toY(Math.min(peakTflops, l2Bw * leftAi))} ${toX(Math.min(2048, l2Ridge))},${toY(Math.min(peakTflops, l2Bw * Math.min(2048, l2Ridge)))} ${toX(2048)},${toY(peakTflops)}`;

  const baseDotX = toX(baseAI);
  const baseDotY = toY(metrics.basePerf);
  const newDotX = toX(metrics.newAI);
  const newDotY = toY(metrics.newPerf);

  return (
    <section
      id="lab-roofline"
      className="my-8 max-w-4xl rounded-xl border border-border bg-surface p-4 md:p-6"
      aria-label="Interactive Roofline and PMU Bottleneck Lab"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[0.7rem] tracking-[0.16em] text-accent uppercase">
            Lab 9 · Topics 71–73 · Roofline &amp; PMU Bottleneck Analyzer
          </p>
          <h3 className="mt-0.5 text-lg font-semibold text-fg">
            Interactive Roofline &amp; PMU Bottleneck Lab
          </h3>
          <p className="mt-1 text-xs text-muted">
            Configure target silicon peak FLOP/s, HBM/DDR bandwidth, kernel Arithmetic Intensity, and LLC MPKI to test whether tiling, fusion, or SIMD actually deliver speedup.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CHIP_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p)}
              className="min-h-8 rounded border border-border bg-bg px-2.5 font-mono text-[0.7rem] text-muted hover:border-accent hover:text-fg"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sliders */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="rounded-lg border border-border bg-bg p-2.5 text-xs">
          <div className="flex justify-between font-mono text-[0.7rem]">
            <span className="text-muted">Peak Compute (π)</span>
            <span className="font-semibold text-accent">{peakTflops} TFLOP/s</span>
          </div>
          <input
            type="range"
            min={2}
            max={2000}
            step={2}
            value={peakTflops}
            onChange={(e) => setPeakTflops(Number(e.target.value))}
            className="mt-2 w-full accent-accent"
          />
        </label>

        <label className="rounded-lg border border-border bg-bg p-2.5 text-xs">
          <div className="flex justify-between font-mono text-[0.7rem]">
            <span className="text-muted">Mem Bandwidth (β)</span>
            <span className="font-semibold text-trace-bl">{bwGBs} GB/s</span>
          </div>
          <input
            type="range"
            min={50}
            max={8000}
            step={50}
            value={bwGBs}
            onChange={(e) => setBwGBs(Number(e.target.value))}
            className="mt-2 w-full accent-accent"
          />
        </label>

        <label className="rounded-lg border border-border bg-bg p-2.5 text-xs">
          <div className="flex justify-between font-mono text-[0.7rem]">
            <span className="text-muted">Kernel Base AI</span>
            <span className="font-semibold text-fg">{baseAI.toFixed(2)} FLOP/B</span>
          </div>
          <input
            type="range"
            min={-1}
            max={3}
            step={0.05}
            value={Math.log10(baseAI)}
            onChange={(e) => setBaseAI(Number(Math.pow(10, Number(e.target.value)).toFixed(2)))}
            className="mt-2 w-full accent-accent"
          />
        </label>

        <label className="rounded-lg border border-border bg-bg p-2.5 text-xs">
          <div className="flex justify-between font-mono text-[0.7rem]">
            <span className="text-muted">PMU LLC MPKI</span>
            <span className={`font-semibold ${mpki > 8 ? "text-bad" : "text-good"}`}>{mpki} MPKI</span>
          </div>
          <input
            type="range"
            min={0}
            max={30}
            step={1}
            value={mpki}
            onChange={(e) => setMpki(Number(e.target.value))}
            className="mt-2 w-full accent-accent"
          />
        </label>
      </div>

      {/* Kernel Optimization Toggles */}
      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-border bg-bg p-2.5">
        <span className="font-mono text-[0.68rem] text-muted uppercase">Apply Optimizations:</span>
        {[
          { on: optTile, set: setOptTile, label: "Loop Tiling (8× AI)" },
          { on: optFuse, set: setOptFuse, label: "Operator Fusion (4× AI)" },
          { on: optNt, set: setOptNt, label: "Non-Temporal Store (1.8× AI)" },
          { on: optSimd, set: setOptSimd, label: "SIMD / Tensor Unroll" },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => item.set((v) => !v)}
            className={`min-h-8 rounded border px-2.5 font-mono text-[0.7rem] transition-colors ${
              item.on
                ? "border-good bg-good/15 font-semibold text-good"
                : "border-border bg-surface text-muted hover:text-fg"
            }`}
          >
            {item.on ? `✓ ${item.label}` : item.label}
          </button>
        ))}
      </div>

      {/* Live Roofline SVG */}
      <div className="mt-4 overflow-x-auto rounded-lg border border-border bg-bg p-2">
        <svg viewBox="0 0 640 215" className="h-auto w-full min-w-[34rem]" role="img" aria-label="Interactive log-log Roofline plot">
          {/* Grid Lines */}
          {[0.25, 1, 8, 64, 512].map((gx) => (
            <g key={gx}>
              <line x1={toX(gx)} y1="24" x2={toX(gx)} y2="184" stroke="var(--color-border)" strokeDasharray="2 3" />
              <text x={toX(gx)} y="198" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">
                {gx}
              </text>
            </g>
          ))}
          {[0.1, 1, 10, 100, 1000].map((gy) => (
            <g key={gy}>
              <line x1="62" y1={toY(gy)} x2="604" y2={toY(gy)} stroke="var(--color-border)" strokeDasharray="2 3" />
              <text x="56" y={toY(gy) + 3} textAnchor="end" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">
                {gy}
              </text>
            </g>
          ))}

          {/* Axes */}
          <line x1="62" y1="184" x2="606" y2="184" stroke="var(--color-fg)" strokeWidth="1.2" />
          <line x1="62" y1="22" x2="62" y2="184" stroke="var(--color-fg)" strokeWidth="1.2" />
          <text x="334" y="211" textAnchor="middle" fill="var(--color-muted)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
            Arithmetic Intensity (FLOPs / Byte, Log10)
          </text>
          <text x="16" y="106" textAnchor="middle" fill="var(--color-muted)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace" transform="rotate(-90 16 106)">
            TFLOP/s
          </text>

          {/* L2 Cache Roof (Dashed) */}
          <polyline fill="none" stroke="var(--color-trace-bl)" strokeWidth="1.4" strokeDasharray="4 3" strokeOpacity="0.65" points={l2Points} />

          {/* Main DRAM/HBM Roof */}
          <polyline fill="none" stroke="var(--color-accent)" strokeWidth="2.8" points={roofPoints} />

          {/* Ridge Point Crosshair */}
          <line x1={toX(ridgeX)} y1={toY(ridgeY)} x2={toX(ridgeX)} y2="184" stroke="var(--color-good)" strokeDasharray="3 3" />
          <circle cx={toX(ridgeX)} cy={toY(ridgeY)} r="4.5" fill="var(--color-good)" />
          <text x={Math.min(540, Math.max(100, toX(ridgeX)))} y={Math.max(18, toY(ridgeY) - 8)} textAnchor="middle" fill="var(--color-good)" fontSize="8.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            Ridge: {metrics.ridgeAI.toFixed(1)} FLOP/B
          </text>

          {/* Shift Vector if optimized */}
          {optTile || optFuse || optNt || optSimd ? (
            <>
              <line x1={baseDotX} y1={baseDotY} x2={newDotX} y2={newDotY} stroke="var(--color-good)" strokeWidth="2" strokeDasharray="4 2" />
              <circle cx={newDotX} cy={newDotY} r="6" fill="var(--color-good)" />
              <text x={Math.min(550, newDotX + 9)} y={Math.max(24, newDotY + 3)} fill="var(--color-good)" fontSize="8.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                Optimized ({metrics.newPerf.toFixed(2)} TF/s)
              </text>
            </>
          ) : null}

          {/* Base Kernel Dot */}
          <circle cx={baseDotX} cy={baseDotY} r="5.5" fill={metrics.baseMemoryBound ? "var(--color-bad)" : "var(--color-trace-bl)"} />
          <text x={Math.min(545, baseDotX + 9)} y={Math.min(176, baseDotY + 12)} fill={metrics.baseMemoryBound ? "var(--color-bad)" : "var(--color-trace-bl)"} fontSize="8.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            Base ({metrics.basePerf.toFixed(2)} TF/s)
          </text>
        </svg>
      </div>

      {/* Diagnostic Verdict Grid */}
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-bg p-3 font-mono text-xs">
          <p className="text-[0.68rem] text-muted uppercase">Hardware Ridge Point</p>
          <p className="mt-1 text-base font-semibold text-fg">{metrics.ridgeAI.toFixed(1)} FLOP/B</p>
          <p className="mt-1 font-sans text-[0.74rem] text-muted">
            {metrics.baseMemoryBound ? "Base kernel is left of ridge (Memory-Bound)." : "Base kernel is right of ridge (Compute-Bound)."}
          </p>
        </div>

        <div className="rounded-lg border border-border bg-bg p-3 font-mono text-xs">
          <p className="text-[0.68rem] text-muted uppercase">Resulting Speedup</p>
          <p className={`mt-1 text-base font-semibold ${metrics.speedup > 1.05 ? "text-good" : "text-accent"}`}>
            {metrics.speedup.toFixed(2)}× ({metrics.newPerf.toFixed(2)} TF/s)
          </p>
          <p className="mt-1 font-sans text-[0.74rem] text-muted">
            {optSimd && metrics.optMemoryBound
              ? "Warning: Kernel is still memory-bound — SIMD/Tensor unrolling alone gives ~0% gain!"
              : metrics.optMemoryBound
                ? "Add Tiling or Operator Fusion to push AI further right toward the Ridge."
                : "Compute-bound regime reached! Vectorization / Tensor units directly scale throughput."}
          </p>
        </div>

        <div className="rounded-lg border border-border bg-bg p-3 font-mono text-xs">
          <p className="text-[0.68rem] text-muted uppercase">PMU Bottleneck Diagnosis</p>
          <p className={`mt-1 text-base font-semibold ${mpki > 8 ? "text-bad" : "text-good"}`}>
            {mpki > 12 ? "DRAM Stall Critical" : mpki > 5 ? "Elevated Off-Chip" : "Healthy Cache Reuse"}
          </p>
          <p className="mt-1 font-sans text-[0.74rem] text-muted">
            {mpki > 8
              ? `LLC MPKI=${mpki} points to un-coalesced misses; inspect PEBS/IBS HITM & huge pages.`
              : `LLC MPKI=${mpki} keeps L3/DRAM pressure balanced cleanly.`}
          </p>
        </div>
      </div>
    </section>
  );
}
