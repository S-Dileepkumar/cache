import { useEffect, useMemo, useRef, useState } from "react";

const STAGES = [
  { id: 0, name: "IDLE", label: "Address ready on AGU output; array precharged." },
  { id: 1, name: "SLICE", label: "Bit-slice partitioned into [Tag | Set Index | Block Offset | Byte Offset]." },
  { id: 2, name: "DECODE", label: "Row decoder asserts WL for target set; Tag RAM & Data RAM sense amps fire in parallel." },
  { id: 3, name: "CMP", label: "N-way parallel XOR comparator tree tests Tag[way] == AddrTag && Valid[way]." },
  { id: 4, name: "MUX", label: "One-hot hit vector drives way-select MUX to steer 64-bit critical word to CPU." },
];

const PRESETS = [
  { label: "0x004F_A128", hex: "004FA128" },
  { label: "0x004F_B128 (alias set)", hex: "004FB128" },
  { label: "0x1234_5640", hex: "12345640" },
  { label: "0xDEAD_BEEF", hex: "DEADBEEF" },
];

export function AddrSlicerLab() {
  const [hexInput, setHexInput] = useState("004FA128");
  const [cacheKb, setCacheKb] = useState(32);
  const [lineBytes, setLineBytes] = useState(64);
  const [ways, setWays] = useState(8); // 0 = Fully Associative
  const [stage, setStage] = useState(4);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.25 | 0.5 | 1 | 2>(1);
  const [hitWay, setHitWay] = useState<number>(2); // -1 = force miss
  const [pulseT, setPulseT] = useState(1);
  const rafRef = useRef<number | null>(null);

  const addrVal = useMemo(() => {
    const clean = hexInput.replace(/[^0-9a-fA-F]/g, "").slice(0, 10);
    const parsed = Number.parseInt(clean || "0", 16);
    return Number.isFinite(parsed) ? parsed >>> 0 : 0;
  }, [hexInput]);

  const geometry = useMemo(() => {
    const totalBytes = cacheKb * 1024;
    const effectiveWays = ways === 0 ? Math.max(1, totalBytes / lineBytes) : ways;
    const numSets = Math.max(1, totalBytes / (lineBytes * effectiveWays));
    const offsetBits = Math.round(Math.log2(lineBytes));
    const indexBits = ways === 0 ? 0 : Math.round(Math.log2(numSets));
    const paBits = 40;
    const tagBits = paBits - indexBits - offsetBits;

    const fullBin = BigInt("0x" + (hexInput.replace(/[^0-9a-fA-F]/g, "") || "0").slice(0, 10))
      .toString(2)
      .padStart(paBits, "0")
      .slice(-paBits);

    const tagStr = fullBin.slice(0, tagBits);
    const idxStr = indexBits > 0 ? fullBin.slice(tagBits, tagBits + indexBits) : "";
    const offStr = fullBin.slice(tagBits + indexBits);
    const wordBits = Math.max(0, offsetBits - 3);
    const wordOffStr = offStr.slice(0, wordBits);
    const byteOffStr = offStr.slice(wordBits);

    const tagHex = "0x" + BigInt("0b" + (tagStr || "0")).toString(16).toUpperCase();
    const setIndex = idxStr ? Number.parseInt(idxStr, 2) : 0;
    const blockOff = Number.parseInt(offStr || "0", 2);

    const wayList = Array.from({ length: Math.min(effectiveWays, 16) }, (_, w) => {
      const isHit = hitWay === w;
      const storedTag = isHit
        ? tagHex
        : "0x" + ((BigInt("0b" + (tagStr || "0")) ^ BigInt((w + 1) * 0x13 + 7)) & ((1n << BigInt(tagBits)) - 1n)).toString(16).toUpperCase();
      return {
        way: w,
        valid: isHit ? true : w % 5 !== 4,
        dirty: isHit ? w % 2 === 0 : w % 3 === 1,
        storedTag,
        match: isHit,
      };
    });

    return {
      effectiveWays,
      numSets,
      offsetBits,
      indexBits,
      tagBits,
      paBits,
      tagStr,
      idxStr,
      wordOffStr,
      byteOffStr,
      tagHex,
      setIndex,
      blockOff,
      wayList,
      isHit: hitWay >= 0 && hitWay < Math.min(effectiveWays, 16),
    };
  }, [hexInput, cacheKb, lineBytes, ways, hitWay]);

  const triggerStage = (nextStage: number) => {
    setStage(nextStage);
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    setPulseT(0);
    const duration = Math.round(420 / speed);
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      setPulseT(p);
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
        if (s >= 4) {
          setPlaying(false);
          return s;
        }
        const nxt = s + 1;
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
        setPulseT(0);
        const duration = Math.round(420 / speed);
        const t0 = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - t0) / duration);
          setPulseT(p);
          if (p < 1) {
            rafRef.current = requestAnimationFrame(tick);
          } else {
            rafRef.current = null;
          }
        };
        rafRef.current = requestAnimationFrame(tick);
        return nxt;
      });
    }, Math.round(680 / speed));
    return () => window.clearInterval(id);
  }, [playing, speed]);

  return (
    <section id="lab-slicer" className="scroll-mt-24 my-10 rounded-lg border border-accent/40 bg-surface">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-border px-4 py-4">
        <div>
          <p className="font-mono text-[0.7rem] tracking-[0.16em] text-accent uppercase">
            Module 2 lab — Address slicer &amp; tag matcher
          </p>
          <h3 className="text-xl font-semibold text-fg">Interactive address bit-slicer &amp; set-associative tag matcher</h3>
          <p className="max-w-2xl text-sm text-muted">
            40-bit physical address space. Adjust geometry, inspect the exact [Tag | Index | Offset] bit-slice, and step the lookup pipeline through parallel XOR comparators and way-select MUXing.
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
            stage {stage}/4 · {STAGES[stage]?.name}
          </p>
        </div>
      </header>

      <div className="grid gap-3 border-b border-border px-4 py-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block">
          <span className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">Hex PA (40-bit)</span>
          <input
            value={hexInput}
            onChange={(e) => setHexInput(e.target.value.toUpperCase())}
            className="mt-1 min-h-10 w-full rounded-md border border-border bg-bg px-3 font-mono text-sm text-fg outline-none focus:border-accent"
            placeholder="004FA128"
          />
        </label>
        <label className="block">
          <span className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">Cache Size</span>
          <select
            value={cacheKb}
            onChange={(e) => setCacheKb(Number(e.target.value))}
            className="mt-1 min-h-10 w-full rounded-md border border-border bg-bg px-3 font-mono text-sm text-fg outline-none"
          >
            {[16, 32, 64, 128].map((v) => (
              <option key={v} value={v}>
                {v} KB
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">Line Size</span>
          <select
            value={lineBytes}
            onChange={(e) => setLineBytes(Number(e.target.value))}
            className="mt-1 min-h-10 w-full rounded-md border border-border bg-bg px-3 font-mono text-sm text-fg outline-none"
          >
            {[32, 64, 128].map((v) => (
              <option key={v} value={v}>
                {v} B
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">Associativity</span>
          <select
            value={ways}
            onChange={(e) => {
              const next = Number(e.target.value);
              setWays(next);
              setHitWay((prev) => (prev >= (next === 0 ? 16 : next) ? 0 : prev));
            }}
            className="mt-1 min-h-10 w-full rounded-md border border-border bg-bg px-3 font-mono text-sm text-fg outline-none"
          >
            <option value={1}>1-way (Direct)</option>
            <option value={2}>2-way</option>
            <option value={4}>4-way</option>
            <option value={8}>8-way</option>
            <option value={0}>Fully Assoc. (CAM)</option>
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2 px-4 pt-3">
        <span className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">Presets:</span>
        {PRESETS.map((p) => (
          <button
            key={p.hex}
            type="button"
            onClick={() => setHexInput(p.hex)}
            className="min-h-8 rounded border border-border bg-surface-2 px-2.5 font-mono text-xs text-fg hover:border-accent"
          >
            {p.label}
          </button>
        ))}
        <span className="ml-auto font-mono text-xs text-muted">
          32-bit low: 0x{addrVal.toString(16).toUpperCase().padStart(8, "0")}
        </span>
      </div>

      {/* Bit-slice visualizer */}
      <div className="px-4 py-4">
        <div className="rounded-md border border-border bg-bg p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
            <span className="text-muted">40-bit PA partitioning ({geometry.numSets} sets × {geometry.effectiveWays} ways × {lineBytes} B)</span>
            <span className="text-accent">
              Tag {geometry.tagBits}b · Index {geometry.indexBits}b · Offset {geometry.offsetBits}b
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 font-mono text-xs">
            <div
              className={`rounded border px-2.5 py-2 transition-opacity ${
                stage >= 1 ? "border-trace-q bg-surface-2 opacity-100" : "border-border opacity-40"
              }`}
            >
              <p className="text-[0.62rem] text-accent uppercase">
                Tag [{geometry.paBits - 1}:{geometry.indexBits + geometry.offsetBits}] ({geometry.tagBits}b)
              </p>
              <p className="mt-0.5 break-all text-fg">{geometry.tagStr}</p>
              <p className="mt-0.5 text-muted">{geometry.tagHex}</p>
            </div>
            {geometry.indexBits > 0 ? (
              <div
                className={`rounded border px-2.5 py-2 transition-opacity ${
                  stage >= 1 ? "border-trace-bl bg-surface-2 opacity-100" : "border-border opacity-40"
                }`}
              >
                <p className="text-[0.62rem] text-trace-bl uppercase">
                  Set Index [{geometry.indexBits + geometry.offsetBits - 1}:{geometry.offsetBits}] ({geometry.indexBits}b)
                </p>
                <p className="mt-0.5 text-fg">{geometry.idxStr}</p>
                <p className="mt-0.5 text-muted">Set #{geometry.setIndex}</p>
              </div>
            ) : null}
            <div
              className={`rounded border px-2.5 py-2 transition-opacity ${
                stage >= 1 ? "border-trace-blb bg-surface-2 opacity-100" : "border-border opacity-40"
              }`}
            >
              <p className="text-[0.62rem] text-trace-blb uppercase">
                Block Offset [{geometry.offsetBits - 1}:0] ({geometry.offsetBits}b)
              </p>
              <p className="mt-0.5 text-fg">
                {geometry.wordOffStr}
                <span className="text-muted">|</span>
                {geometry.byteOffStr}
              </p>
              <p className="mt-0.5 text-muted">+{geometry.blockOff} B (word {geometry.blockOff >> 3})</p>
            </div>
          </div>
        </div>
      </div>

      {/* Animated Set-Associative Signal Flow Diagram */}
      <div className="px-4 pb-4">
        <div className="rounded-md border border-border bg-bg p-3">
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">
            <span>Animated Lookup Datapath (Decode → Parallel Tag/Data Read → XOR → MUX)</span>
            <span className="text-accent">{STAGES[stage]?.name}</span>
          </div>
          <svg viewBox="0 0 640 148" className="h-auto w-full" role="img" aria-label="Animated cache lookup datapath">
            {/* Stage wires */}
            <path d="M 104 42 L 154 42" stroke={stage >= 1 ? "var(--color-accent)" : "var(--color-border)"} strokeWidth={stage >= 1 ? 2.4 : 1.2} />
            <path d="M 104 74 L 154 74" stroke={stage >= 1 ? "var(--color-trace-bl)" : "var(--color-border)"} strokeWidth={stage >= 1 ? 2.4 : 1.2} />
            <path d="M 104 108 L 520 108" stroke={stage >= 1 ? "var(--color-trace-blb)" : "var(--color-border)"} strokeWidth={stage >= 1 ? 2.2 : 1.2} />
            <path d="M 274 74 L 314 74" stroke={stage >= 2 ? "var(--color-trace-bl)" : "var(--color-border)"} strokeWidth={stage >= 2 ? 2.4 : 1.2} />
            <path d="M 274 42 L 424 42" stroke={stage >= 3 ? "var(--color-accent)" : "var(--color-border)"} strokeWidth={stage >= 3 ? 2.4 : 1.2} />
            <path d="M 404 74 L 424 58" stroke={stage >= 3 ? "var(--color-good)" : "var(--color-border)"} strokeWidth={stage >= 3 ? 2.4 : 1.2} />
            <path
              d="M 510 56 L 542 78"
              stroke={stage >= 4 ? (geometry.isHit ? "var(--color-good)" : "var(--color-bad)") : "var(--color-border)"}
              strokeWidth={stage >= 4 ? 2.6 : 1.2}
            />

            {/* Blocks */}
            <rect x="14" y="24" width="90" height="96" rx="5" fill="var(--color-surface-2)" stroke={stage >= 1 ? "var(--color-accent)" : "var(--color-border)"} />
            <text x="59" y="45" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
              Tag {geometry.tagBits}b
            </text>
            <text x="59" y="77" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
              {ways === 0 ? "CAM" : `Idx #${geometry.setIndex}`}
            </text>
            <text x="59" y="110" textAnchor="middle" fill="var(--color-trace-blb)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
              Off +{geometry.blockOff}B
            </text>

            <rect
              x="154"
              y="56"
              width="120"
              height="36"
              rx="5"
              fill="var(--color-surface-2)"
              stroke={stage >= 2 ? "var(--color-trace-bl)" : "var(--color-border)"}
              strokeWidth={stage >= 2 ? 2 : 1.2}
            />
            <text x="214" y="72" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
              {ways === 0 ? "CAM Broadcast" : "Row WL Decoder"}
            </text>
            <text x="214" y="85" textAnchor="middle" fill="var(--color-muted)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              {stage >= 2 ? (ways === 0 ? "All lines" : `WL[${geometry.setIndex}] = 1`) : "Precharged"}
            </text>

            <rect
              x="314"
              y="56"
              width="90"
              height="36"
              rx="5"
              fill="var(--color-surface-2)"
              stroke={stage >= 2 ? "var(--color-good)" : "var(--color-border)"}
              strokeWidth={stage >= 2 ? 2 : 1.2}
            />
            <text x="359" y="72" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
              Tag + Data
            </text>
            <text x="359" y="85" textAnchor="middle" fill="var(--color-muted)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              {geometry.effectiveWays}× Sense Amp
            </text>

            <rect
              x="424"
              y="26"
              width="86"
              height="46"
              rx="5"
              fill="var(--color-surface-2)"
              stroke={stage >= 3 ? (geometry.isHit ? "var(--color-good)" : "var(--color-bad)") : "var(--color-border)"}
              strokeWidth={stage >= 3 ? 2 : 1.2}
            />
            <text x="467" y="46" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
              {geometry.effectiveWays}× XOR
            </text>
            <text x="467" y="61" textAnchor="middle" fill={stage >= 3 ? (geometry.isHit ? "var(--color-good)" : "var(--color-bad)") : "var(--color-muted)"} fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              {stage >= 3 ? (geometry.isHit ? `Way ${hitWay} ==` : "All ≠ 0") : "Pending"}
            </text>

            <rect
              x="520"
              y="68"
              width="106"
              height="52"
              rx="5"
              fill="var(--color-surface-2)"
              stroke={stage >= 4 ? (geometry.isHit ? "var(--color-good)" : "var(--color-bad)") : "var(--color-border)"}
              strokeWidth={stage >= 4 ? 2 : 1.2}
            />
            <text x="573" y="90" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
              Way MUX + Rot
            </text>
            <text x="573" y="106" textAnchor="middle" fill={stage >= 4 ? (geometry.isHit ? "var(--color-good)" : "var(--color-bad)") : "var(--color-muted)"} fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              {stage >= 4 ? (geometry.isHit ? `64b → PRF` : "→ MSHR Miss") : "Idle"}
            </text>

            {/* Animated pulse dot on active stage */}
            {pulseT < 1 && stage >= 1 ? (
              <circle
                cx={
                  stage === 1
                    ? 104 + 50 * pulseT
                    : stage === 2
                      ? 214 + 145 * pulseT
                      : stage === 3
                        ? 359 + 108 * pulseT
                        : 467 + 106 * pulseT
                }
                cy={stage <= 2 ? 74 : stage === 3 ? 49 : 94}
                r="5.5"
                fill={stage >= 3 && !geometry.isHit ? "var(--color-bad)" : "var(--color-good)"}
              />
            ) : null}
          </svg>
        </div>

        {/* Visualization 2 & 3: Critical-Word Byte-Lane Extractor + Physical SRAM Overhead Bar */}
        <div className="mt-3 grid gap-3 lg:grid-cols-2">
          <div className="rounded-md border border-border bg-bg p-3">
            <div className="mb-1.5 flex items-center justify-between font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">
              <span>{lineBytes}-Byte Line Sub-Word MUX</span>
              <span className="text-trace-blb">
                QWord #{geometry.blockOff >> 3} · Byte +{geometry.blockOff & 7}
              </span>
            </div>
            <svg viewBox="0 0 320 74" className="h-auto w-full" role="img" aria-label="Cache line sub-word extraction">
              {Array.from({ length: lineBytes / 8 }, (_, qw) => {
                const count = lineBytes / 8;
                const w = (304 - (count - 1) * 3) / count;
                const x = 8 + qw * (w + 3);
                const selectedQw = (geometry.blockOff >> 3) === qw;
                const active = stage >= 4 && selectedQw && geometry.isHit;
                return (
                  <g key={qw}>
                    <rect
                      x={x}
                      y="10"
                      width={w}
                      height="32"
                      rx="3"
                      fill={active ? "var(--color-good)" : selectedQw ? "var(--color-trace-blb)" : "var(--color-surface-2)"}
                      fillOpacity={active ? 0.25 : selectedQw ? 0.2 : 1}
                      stroke={active ? "var(--color-good)" : selectedQw ? "var(--color-trace-blb)" : "var(--color-border)"}
                      strokeWidth={selectedQw ? 1.8 : 1}
                    />
                    <text
                      x={x + w / 2}
                      y="25"
                      textAnchor="middle"
                      fill="var(--color-fg)"
                      fontSize={count > 8 ? "7" : "8.5"}
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      DW{qw}
                    </text>
                    <text
                      x={x + w / 2}
                      y="37"
                      textAnchor="middle"
                      fill="var(--color-muted)"
                      fontSize={count > 8 ? "6" : "7"}
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      +{qw * 8}
                    </text>
                  </g>
                );
              })}
              {/* 8 byte lanes inside selected QWord */}
              {Array.from({ length: 8 }, (_, b) => {
                const bx = 54 + b * 28;
                const isByte = (geometry.blockOff & 7) === b;
                return (
                  <g key={b}>
                    <rect
                      x={bx}
                      y="50"
                      width="24"
                      height="18"
                      rx="2"
                      fill={isByte ? "var(--color-accent)" : "var(--color-surface-2)"}
                      fillOpacity={isByte ? 0.28 : 1}
                      stroke={isByte ? "var(--color-accent)" : "var(--color-border)"}
                    />
                    <text x={bx + 12} y="62" textAnchor="middle" fill={isByte ? "var(--color-accent)" : "var(--color-muted)"} fontSize="8" fontFamily="IBM Plex Mono, monospace">
                      B{b}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="rounded-md border border-border bg-bg p-3">
            {(() => {
              const dataBitsPerLine = lineBytes * 8;
              const eccBitsPerLine = (lineBytes / 8) * 8 + 1; // 8b SECDED/QWord + 1b tag parity
              const stateBits = 4; // V, D, LRU/MESI slice
              const totalMeta = geometry.tagBits + eccBitsPerLine + stateBits;
              const overheadPct = ((totalMeta / (dataBitsPerLine + totalMeta)) * 100).toFixed(1);
              const dataW = Math.round((dataBitsPerLine / (dataBitsPerLine + totalMeta)) * 296);
              const tagW = Math.max(18, Math.round((geometry.tagBits / (dataBitsPerLine + totalMeta)) * 296));
              const metaW = Math.max(20, 296 - dataW - tagW);
              return (
                <>
                  <div className="mb-1.5 flex items-center justify-between font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">
                    <span>SRAM Macro Bit-Budget / Line</span>
                    <span className="text-accent">+{overheadPct}% Meta ({geometry.effectiveWays * geometry.tagBits} XORs)</span>
                  </div>
                  <svg viewBox="0 0 320 74" className="h-auto w-full" role="img" aria-label="SRAM overhead bit breakdown">
                    <rect x="12" y="14" width={dataW} height="26" rx="3" fill="var(--color-trace-bl)" fillOpacity="0.24" stroke="var(--color-trace-bl)" />
                    <text x={12 + dataW / 2} y="31" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
                      Data {dataBitsPerLine}b
                    </text>
                    <rect x={12 + dataW + 2} y="14" width={tagW} height="26" rx="3" fill="var(--color-accent)" fillOpacity="0.28" stroke="var(--color-accent)" />
                    <text x={12 + dataW + 2 + tagW / 2} y="31" textAnchor="middle" fill="var(--color-accent)" fontSize="8" fontFamily="IBM Plex Mono, monospace">
                      {geometry.tagBits}b
                    </text>
                    <rect x={12 + dataW + tagW + 4} y="14" width={metaW} height="26" rx="3" fill="var(--color-good)" fillOpacity="0.24" stroke="var(--color-good)" />
                    <text x={12 + dataW + tagW + 4 + metaW / 2} y="31" textAnchor="middle" fill="var(--color-good)" fontSize="7.5" fontFamily="IBM Plex Mono, monospace">
                      ECC+S
                    </text>
                    <text x="12" y="58" fill="var(--color-muted)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
                      Total Array: {((geometry.numSets * geometry.effectiveWays * (dataBitsPerLine + totalMeta)) / 8192).toFixed(1)} KB SRAM
                    </text>
                  </svg>
                </>
              );
            })()}
          </div>
        </div>
      </div>

      {/* Way Comparators & MUX */}
      <div className="px-4 pb-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-xs text-muted">
            {ways === 0
              ? `CAM Matchlines (showing first ${geometry.wayList.length} of ${geometry.effectiveWays} entries)`
              : `Set #${geometry.setIndex} — ${geometry.effectiveWays} parallel XOR comparators`}
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[0.65rem] text-muted uppercase">Inject match in:</span>
            <button
              type="button"
              onClick={() => setHitWay(-1)}
              className={`rounded border px-2 py-1 font-mono text-xs ${
                hitWay === -1 ? "border-bad bg-bad/20 text-bad" : "border-border bg-surface-2 text-muted"
              }`}
            >
              MISS
            </button>
            {geometry.wayList.map((w) => (
              <button
                key={w.way}
                type="button"
                onClick={() => setHitWay(w.way)}
                className={`rounded border px-2 py-1 font-mono text-xs ${
                  hitWay === w.way ? "border-good bg-good/20 text-good" : "border-border bg-surface-2 text-muted"
                }`}
              >
                W{w.way}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {geometry.wayList.map((w) => {
            const showRead = stage >= 2;
            const showCmp = stage >= 3;
            const showMux = stage >= 4;
            const activeHit = showCmp && w.valid && w.match;
            return (
              <div
                key={w.way}
                className={`rounded-md border px-3 py-2 font-mono text-xs transition-colors ${
                  activeHit
                    ? "border-good bg-good/10"
                    : showCmp
                      ? "border-border bg-bg opacity-75"
                      : "border-border bg-bg"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-fg">Way {w.way}</span>
                  <span className={w.valid ? "text-good" : "text-muted"}>
                    V={w.valid ? "1" : "0"} D={w.dirty ? "1" : "0"}
                  </span>
                </div>
                <p className="mt-1 text-muted">
                  Tag: <span className="text-fg">{showRead ? w.storedTag : "--------"}</span>
                </p>
                <p className="mt-1">
                  XOR:{" "}
                  {showCmp ? (
                    w.valid && w.match ? (
                      <span className="text-good">0x00000 (HIT)</span>
                    ) : (
                      <span className="text-bad">≠ 0 (MISMATCH)</span>
                    )
                  ) : (
                    <span className="text-muted">pending</span>
                  )}
                </p>
                {showMux && activeHit ? (
                  <p className="mt-1 text-accent">→ MUX selected (+{geometry.blockOff}B)</p>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid gap-3 px-4 pb-2 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["TARGET SET", ways === 0 ? "ALL (CAM)" : `#${geometry.setIndex}`],
          ["ADDR TAG", geometry.tagHex],
          ["ONE-HOT HIT", stage >= 3 ? (geometry.isHit ? `Way ${hitWay}` : "0x00 (MISS)") : "—"],
          ["OUTCOME", stage >= 4 ? (geometry.isHit ? "HIT → DATA TO REG" : "MISS → MSHR ALLOC") : STAGES[stage]?.name ?? "IDLE"],
        ].map(([k, v]) => (
          <div key={k} className="rounded-md border border-border bg-bg px-3 py-2">
            <p className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">{k}</p>
            <p className="font-mono text-base text-fg">{v}</p>
          </div>
        ))}
      </div>

      <p className="px-4 py-3 text-sm leading-relaxed text-fg">{STAGES[stage]?.label}</p>

      <div className="flex flex-wrap gap-2 border-t border-border px-4 py-4">
        <button
          type="button"
          className="min-h-11 rounded-md border border-border bg-surface-2 px-4 text-sm text-fg"
          onClick={() => {
            setPlaying(false);
            triggerStage(0);
          }}
        >
          Reset
        </button>
        <button
          type="button"
          className="min-h-11 rounded-md border border-border bg-surface-2 px-4 text-sm text-fg"
          onClick={() => {
            setPlaying(false);
            triggerStage(Math.min(4, stage + 1));
          }}
        >
          Step Forward
        </button>
        <button
          type="button"
          className="min-h-11 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg"
          onClick={() => {
            if (stage >= 4) triggerStage(0);
            setPlaying((p) => !p);
          }}
        >
          {playing ? "Pause" : "Auto-Play"}
        </button>
      </div>
    </section>
  );
}
