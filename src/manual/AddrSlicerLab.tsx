import { useEffect, useMemo, useState } from "react";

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
  const [hitWay, setHitWay] = useState<number>(2); // -1 = force miss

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

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setStage((s) => {
        if (s >= 4) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, 650);
    return () => window.clearInterval(id);
  }, [playing]);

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
        <p className="font-mono text-xs text-muted">
          stage {stage}/4 · {STAGES[stage]?.name}
        </p>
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
            setStage(0);
          }}
        >
          Reset
        </button>
        <button
          type="button"
          className="min-h-11 rounded-md border border-border bg-surface-2 px-4 text-sm text-fg"
          onClick={() => {
            setPlaying(false);
            setStage((s) => Math.min(4, s + 1));
          }}
        >
          Step Forward
        </button>
        <button
          type="button"
          className="min-h-11 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg"
          onClick={() => {
            if (stage >= 4) setStage(0);
            setPlaying((p) => !p);
          }}
        >
          {playing ? "Pause" : "Auto-Play"}
        </button>
      </div>
    </section>
  );
}
