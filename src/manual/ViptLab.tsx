import { useEffect, useMemo, useState } from "react";

export function ViptLab() {
  const [cacheKb, setCacheKb] = useState(64);
  const [ways, setWays] = useState(4);
  const [pageKb, setPageKb] = useState(4);
  const [mode, setMode] = useState<"VIPT" | "PIPT">("VIPT");
  const [stage, setStage] = useState(3);
  const [playing, setPlaying] = useState(false);

  const info = useMemo(() => {
    const waySizeKb = cacheKb / ways;
    const pageBits = Math.round(Math.log2(pageKb * 1024));
    const offsetBits = 6; // 64 B line
    const numSets = (cacheKb * 1024) / (64 * ways);
    const indexBits = Math.round(Math.log2(numSets));
    const colorBits = Math.max(0, indexBits + offsetBits - pageBits);
    const hasAliasing = waySizeKb > pageKb;

    // Two virtual synonyms pointing to same PA 0x0012_3400
    // VA1 has VPN bit 12 = 0, VA2 has VPN bit 12 = 1 -> differs in page color if colorBits > 0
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

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setStage((s) => {
        if (s >= 3) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, 800);
    return () => window.clearInterval(id);
  }, [playing]);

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

  return (
    <section id="lab-vipt" className="scroll-mt-24 my-10 rounded-lg border border-accent/40 bg-surface">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-border px-4 py-4">
        <div>
          <p className="font-mono text-[0.7rem] tracking-[0.16em] text-accent uppercase">
            Module 6 lab — VIPT vs. PIPT &amp; aliasing detector
          </p>
          <h3 className="text-xl font-semibold text-fg">Parallel TLB–Cache pipeline &amp; virtual synonym aliasing detector</h3>
          <p className="max-w-2xl text-sm text-muted">
            Vary Cache Size, Ways, and Page Size across the 4 KB / 16 KB / 64 KB Page Offset boundary to see when Way Size &gt; Page Size forces virtual color bits into the set index.
          </p>
        </div>
        <p className="font-mono text-xs text-muted">
          {mode} · cycle {stage}/3
        </p>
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

      {/* VA / PA Boundary Diagram */}
      <div className="p-4">
        <div className="rounded-md border border-border bg-bg p-3">
          <p className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">
            Virtual Address boundary vs. Cache Index (64 B lines)
          </p>
          <svg viewBox="0 0 640 160" className="mt-2 h-auto w-full" role="img" aria-label="VIPT page offset boundary">
            {/* VPN */}
            <rect x="20" y="34" width="290" height="44" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-blb)" />
            <text x="165" y="53" textAnchor="middle" fill="var(--color-fg)" fontSize="11" fontFamily="IBM Plex Mono, monospace">
              Virtual Page Number (VPN) [47:{info.pageBits}]
            </text>
            <text x="165" y="69" textAnchor="middle" fill="var(--color-muted)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              Translated by dTLB → PFN
            </text>

            {/* Page Offset */}
            <rect x="316" y="34" width="304" height="44" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="468" y="53" textAnchor="middle" fill="var(--color-good)" fontSize="11" fontFamily="IBM Plex Mono, monospace">
              Invariant Page Offset [{info.pageBits - 1}:0] ({pageKb} KB)
            </text>
            <text x="468" y="69" textAnchor="middle" fill="var(--color-muted)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              VA == PA (untranslated)
            </text>

            {/* Cache index bracket */}
            {info.hasAliasing ? (
              <>
                <rect x="245" y="96" width="71" height="32" rx="4" fill="var(--color-bad)" opacity="0.22" stroke="var(--color-bad)" />
                <text x="280" y="116" textAnchor="middle" fill="var(--color-bad)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
                  Color ({info.colorBits}b)
                </text>
              </>
            ) : null}
            <rect
              x={info.hasAliasing ? 316 : 360}
              y="96"
              width={info.hasAliasing ? 184 : 140}
              height="32"
              rx="4"
              fill="var(--color-surface-2)"
              stroke="var(--color-trace-bl)"
            />
            <text
              x={info.hasAliasing ? 408 : 430}
              y="116"
              textAnchor="middle"
              fill="var(--color-trace-bl)"
              fontSize="10"
              fontFamily="IBM Plex Mono, monospace"
            >
              Set Index ({info.indexBits}b)
            </text>
            <rect x="506" y="96" width="114" height="32" rx="4" fill="var(--color-surface-2)" stroke="var(--color-border)" />
            <text x="563" y="116" textAnchor="middle" fill="var(--color-muted)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              Offset [5:0] (6b)
            </text>
          </svg>
        </div>

        {/* Synonym test */}
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-md border border-border bg-bg px-3 py-2 font-mono text-xs">
            <p className="text-muted">Synonym VA1 → PA 0x0012_3400</p>
            <p className="mt-1 text-fg">
              VA1 = 0x7FFF_0000_0400 → Set #{info.va1Set}
            </p>
          </div>
          <div
            className={`rounded-md border px-3 py-2 font-mono text-xs ${
              info.hasAliasing && mode === "VIPT" ? "border-bad bg-bad/10" : "border-border bg-bg"
            }`}
          >
            <p className="text-muted">Synonym VA2 → PA 0x0012_3400</p>
            <p className="mt-1 text-fg">
              VA2 = 0x7FFF_0000_{info.hasAliasing ? "1400" : "0400"} → Set #{mode === "PIPT" ? info.va1Set : info.va2Set}{" "}
              {info.hasAliasing && mode === "VIPT" ? "(ALIAS COLLISION!)" : "(SAME SET)"}
            </p>
          </div>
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
            setStage((n) => Math.min(3, n + 1));
          }}
        >
          Step Forward
        </button>
        <button
          type="button"
          className="min-h-11 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg"
          onClick={() => {
            if (stage >= 3) setStage(0);
            setPlaying((p) => !p);
          }}
        >
          {playing ? "Pause" : "Auto-Play"}
        </button>
      </div>
    </section>
  );
}
