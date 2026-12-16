import { Callout, Chapter, Checklist, DiagramFrame, Equation, Layer, Matrix } from "@/manual/ui";
import { CoherenceLab } from "@/manual/CoherenceLab";
import {
  CoherenceVizGuide,
  FalseSharingTimelineLab,
  InterconnectAtomicTracerLab,
  SnoopingVsDirectoryLab,
} from "@/manual/CoherenceVisualizers";
import { Topic48, Topic49, Topic50, Topic51, Topic52, Topic53, Topic54 } from "@/manual/module5b";

export function Module5() {
  return (
    <>
      <header id="m5" className="scroll-mt-24 mt-14 mb-8 max-w-3xl">
        <p className="font-mono text-xs tracking-[0.16em] text-accent uppercase">Module 5 · Topics 42–54</p>
        <h2 className="mt-1 text-3xl font-semibold tracking-tight">Advanced cache architecture</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Scaling from one core to 128+ cores across 2D meshes, bidirectional rings, and chiplets: NUCA slice hashing, inclusion/exclusion hierarchies, lockup-free MSHRs, ROB-depth MLP, critical-word bypass, store buffers, MOESI/MESIF state machines, sparse snoop filters, false sharing, AMBA CHI/TileLink virtual channels, and Near/Far atomic coherence.
        </p>
      </header>
      <Topic42 />
      <Topic43 />
      <Topic44 />
      <Topic45 />
      <Topic46 />
      <Topic47 />
      <Topic48 />
      <Topic49 />
      <Topic50 />
      <CoherenceVizGuide />
      <CoherenceLab />
      <Topic51 />
      <SnoopingVsDirectoryLab />
      <Topic52 />
      <FalseSharingTimelineLab />
      <Topic53 />
      <Topic54 />
      <InterconnectAtomicTracerLab />
    </>
  );
}

function Topic42() {
  return (
    <Chapter
      id="t42"
      n={42}
      title="L1, L2 and L3 caches"
      kicker="Private per-core L1/L2 vs. shared banked/sliced L3, NUCA wire-delay physics, and bijective XOR slice hashing."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Why not eliminate L1 and L2 altogether and give 64 CPU cores a single 256 MB flat SRAM cache? Because copper wires on a 3 nm/5 nm die do not obey zero-delay logic equations! Without repeaters, distributed resistance-capacitance wire delay grows quadratically (<code className="font-mono text-[0.88em]">rcL²</code>); even with optimal inverter repeaters every ~300 µm, crossing a 20 mm × 20 mm server die takes ~15–30 clock cycles at 3.5 GHz—just in wire propagation time before a single SRAM wordline rises!
        </p>
        <p>
          Meanwhile, a 256 MB monolithic SRAM array would require 64 ports to feed 64 cores simultaneously—making each bitcell 50× larger and melting the die power budget. Therefore, modern processors split the on-die hierarchy into tiny, ultra-fast <strong>private L1/L2 caches</strong> tucked inside each core tile, backed by a giant distributed <strong>L3 / Last-Level Cache (LLC)</strong> sliced across an on-chip network (<strong>NUCA</strong>: Non-Uniform Cache Architecture).
        </p>
      </Layer>

      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>1. Private L1 &amp; Private L2 (Tile-Local Domain):</strong><br />
          • <strong>L1D (32–128 KB, 8–12 way, ~4 cycles):</strong> Multi-banked (8–16 banks) or dual-ported, VIPT-indexed directly from the AGU so TLB lookup overlaps Tag/Data SRAM reads. Sits within tens of microns of the Load/Store execution units.<br />
          • <strong>Unified Private L2 (512 KB–2 MB, 8–16 way, ~12–16 cycles):</strong> Physically indexed/tagged (PIPT), phased lookup (Tag cycle 0, winning Data bank cycle 1–2) to save 87.5% Data read power. Absorbs L1 capacity misses and isolates the core from noisy shared-ring snoops.
        </p>
        <p>
          <strong>2. Shared Distributed L3 / LLC Slices (CHA / HN-F Stops):</strong><br />
          Every physical core tile on the die hosts an accompanying <strong>L3 Slice</strong> (typically 1.5–4 MB per stop) plus a router on a bidirectional ring (up to ~12 cores) or a 2D XY/YX credit-routed mesh (16–128+ cores). Each L3 slice contains Data SRAM, Tag SRAM, a Sparse Snoop Filter, and a <strong>Home Node (<code className="font-mono text-[0.88em]">HN-F</code> / <code className="font-mono text-[0.88em]">CHA</code>)</strong> controller that acts as the Point of Coherence for all physical addresses hashed to that slice!
        </p>
        <p>
          <strong>3. Address Slice Hashing (Defeating Hotspot Strides):</strong><br />
          Never assign <code className="font-mono text-[0.88em]">PA[11:6]</code> directly as the L3 slice ID! If you did, a stride-4KB loop or a single 4 KB memory page would pile 100% of accesses onto a single L3 slice while 63 other slices sit idle! Instead, hardware runs upper physical address bits <code className="font-mono text-[0.88em]">PA[47:6]</code> through a hardware <strong>GF(2) XOR/polynomial hash matrix</strong> to compute <code className="font-mono text-[0.88em]">SliceID = H(PA[47:6])</code>—uniformly scattering consecutive 64 B lines across every slice on the mesh!
        </p>
      </Layer>

      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Non-Power-of-Two Harvested Dies (e.g., 28-Core or 54-Core SKUs)!</strong> Real server wafers suffer defects, so fab yield recovery disables broken cores/slices—leaving e.g. 28 active L3 slices instead of 32! You CANNOT compute <code className="font-mono text-[0.88em]">PA % 28</code> with a simple bitmask! Doing integer division in the L2 miss path costs 10+ gate levels. Instead, architects use <strong>half-hash / hierarchical modulo-mapping tables</strong> (lookup tables indexed by 6–8 hashed PA bits that guarantee balanced ~1/28th distribution using only 2-input MUXes and XOR trees!).
        </p>
        <p>
          <strong>Clustered L2/L3 vs. Monolithic Mesh (AMD Zen vs. Intel vs. Apple):</strong><br />
          • <strong>Intel Xeon / Desktop:</strong> Monolithic 2D mesh (or ring) where every L3 slice is equidistant-ish via mesh hops—great uniform sharing across 64 cores, higher worst-case tail latency.<br />
          • <strong>AMD Zen 4/5 CCDs:</strong> 8 cores share one tight 32 MB L3 ring/crossbar inside each CCD (~35-cycle hit), avoiding 2D mesh hops—but crossing from CCD0 to CCD1 jumps Infinity Fabric through the I/O Die (~90–120 cycles!).<br />
          • <strong>Apple M-Series:</strong> Uses a giant 16–32 MB <strong>shared L2</strong> per 4–6 core P-cluster (ultra-fast thread migration and core-to-core producer-consumer handoff!) backed by a chip-wide <strong>System Level Cache (SLC)</strong> shared with GPU and NPU engines!
        </p>
        <Callout kind="insight" title="Why L3 Set Bits Must Stay Orthogonal to Slice Hash Bits">
          <p>
            If your slice hash function depends purely on <code className="font-mono text-[0.88em]">PA[15:6]</code> AND your L3 per-slice set index also uses <code className="font-mono text-[0.88em]">PA[15:6]</code>, every line landing in Slice 3 would only ever touch a tiny fraction of sets inside Slice 3 (severe conflict thrashing!). The slice hash MUST fold high physical address bits (<code className="font-mono text-[0.88em]">PA[35:16]</code>) orthogonally so set distribution inside every slice remains uniform.
          </p>
        </Callout>
      </Layer>

      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.42a — Average 2D Mesh NUCA L3 Round-Trip Hit Latency"
          expr="T_L3_avg = T_L2_miss + T_slice_sram + 2 · E[Manhattan_Hops] · T_hop"
          note="In an R × C 2D mesh with uniform slice hashing, average one-way distance E[Hops] = (R + C) / 3 (if R=C=N, 2N/3)."
        />
        <Equation
          label="E.42b — Bidirectional Ring Scaling Wall"
          expr="E[Hops_ring] = N_stops / 4   (round-trip = N_stops / 2)"
          note="Ring latency grows O(N) and bisection bandwidth stays O(1), forcing meshes above ~12 cores."
        />
        <p>
          <strong>Worked 8×8 Mesh (64 Cores, 2 MB L2/core, 4 MB L3/slice = 256 MB L3, 2 cyc/hop, 14-cyc slice SRAM):</strong><br />
          • Average one-way hops = <code className="font-mono text-[0.88em]">(8 + 8) / 3 = 5.33 hops</code> → Round-trip = <strong>10.67 hops</strong>.<br />
          • Average L3 hit from L2 miss = <code className="font-mono text-[0.88em]">14 + 10.67 × 2 = 35.3 cycles</code> (plus L1+L2 lookup ~14 cyc → ~49 cyc total!).<br />
          • Best case (local slice on same tile, 0 hops) = <strong>14 cycles</strong>; Worst case (corner [0,0] → corner [7,7], 14 hops each way = 28 round-trip hops) = <code className="font-mono text-[0.88em]">14 + 56 = 70 cycles</code>—a <strong>5× NUCA latency spread</strong>!
        </p>
      </Layer>

      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="4×2 2D Mesh NUCA Architecture: Private Core Tiles + Hashed L3/HN-F Slices">
          <svg viewBox="0 0 680 205" className="h-auto w-full" role="img" aria-label="2D mesh NUCA topology with slice hashing">
            {/* Address Slice Hasher at Top */}
            <rect x="16" y="10" width="648" height="30" rx="4" fill="var(--color-bg)" stroke="var(--color-accent)" />
            <text x="340" y="29" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
              Bijective Slice Hash: SliceID = XOR_Matrix(PA[47:6]) → Uniformly Scatters 64 B Lines Across 8 Slices
            </text>

            {/* 2 rows x 4 cols mesh */}
            {[0, 1].map((row) =>
              [0, 1, 2, 3].map((col) => {
                const id = row * 4 + col;
                const x = 22 + col * 164;
                const y = 52 + row * 74;
                const isTarget = id === 6;
                const isReq = id === 0;
                return (
                  <g key={id}>
                    <rect
                      x={x}
                      y={y}
                      width="144"
                      height="56"
                      rx="5"
                      fill="var(--color-surface-2)"
                      stroke={isReq ? "var(--color-trace-bl)" : isTarget ? "var(--color-good)" : "var(--color-border)"}
                      strokeWidth={isReq || isTarget ? 1.8 : 1}
                    />
                    <text x={x + 72} y={y + 18} textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
                      Tile {id}: Core+L1+L2
                    </text>
                    <rect x={x + 10} y={y + 25} width="124" height="23" rx="3" fill="var(--color-bg)" stroke={isTarget ? "var(--color-good)" : "var(--color-border)"} />
                    <text x={x + 72} y={y + 40} textAnchor="middle" fill={isTarget ? "var(--color-good)" : "var(--color-muted)"} fontSize="8" fontFamily="IBM Plex Mono, monospace">
                      L3 Slice {id} / HN-F
                    </text>
                    {col < 3 && (
                      <line x1={x + 144} y1={y + 28} x2={x + 164} y2={y + 28} stroke="var(--color-border)" strokeWidth="2" />
                    )}
                    {row === 0 && (
                      <line x1={x + 72} y1={y + 56} x2={x + 72} y2={y + 74} stroke="var(--color-border)" strokeWidth="2" />
                    )}
                  </g>
                );
              }),
            )}

            {/* Highlighted XY path from Tile 0 -> Tile 2 -> Tile 6 */}
            <path
              d="M166 80 H422 V126"
              fill="none"
              stroke="var(--color-trace-bl)"
              strokeWidth="2.5"
              strokeDasharray="5 3"
            />
            <text x="340" y="196" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              XY Dimension-Order Route: Tile 0 → (2 X-hops + 1 Y-hop) → Slice 6 (Zero Routing Deadlocks!)
            </text>
          </svg>
        </DiagramFrame>
      </Layer>

      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Modern multi-core cache hierarchy topologies"
          headers={["Architecture", "L1D / L2 Private", "L3 / LLC Topology", "NUCA Spread", "Commercial Silicon"]}
          rows={[
            ["2D Mesh + Sliced L3", "48 KB L1 + 2 MB L2", "Uniformly hashed across all tiles", "35–70 cyc (mesh distance)", "Intel Golden/Redwood Cove Xeon"],
            ["Clustered CCD L3", "32–48 KB L1 + 1 MB L2", "32 MB shared per 8-core CCD", "35 cyc intra-CCD / 100+ inter", "AMD Zen 4 / Zen 5 EPYC"],
            ["Shared Cluster L2 + SLC", "128 KB L1", "16 MB shared P-cluster L2 + SLC", "~18 cyc cluster L2 / ~40 SLC", "Apple M1 / M2 / M3 / M4"],
            ["CMN Mesh + Private L2", "64 KB L1 + 1–2 MB L2", "Distributed HN-F SLC slices", "30–60 cyc across CMN", "ARM Neoverse V2 / Graviton4"],
          ]}
        />
      </Layer>

      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify slice hash function balances uniform traffic across all active slices—including harvested non-power-of-two SKU fuses.",
            "Prove XY (or YX) dimension-order mesh routing is deadlock-free across all 4 coherence virtual channels (REQ, SNP, RSP, DAT).",
            "Confirm L3 Set Index bits remain orthogonal to Slice Hash bits so single-slice set utilization is 100% uniform.",
            "Measure both local-slice and worst-case corner-to-corner NUCA tail latency in cycle-accurate SoC simulations.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic43() {
  return (
    <Chapter
      id="t43"
      n={43}
      title="Inclusive, exclusive and non-inclusive"
      kicker="Back-invalidation storms, exclusive victim L3 fills, non-inclusive + Snoop Filter (NINE), and Intel vs. AMD capacity math."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Every kilobyte of SRAM on a 4 nm die costs real area and leakage power. Now imagine a 16-core processor where each core has a 2 MB private L2 cache (32 MB of private L2 SRAM total) sitting above a 32 MB shared L3 cache. If you enforce <strong>Strict Inclusion</strong> (requiring every line in any L1/L2 to also reside inside L3), then 100% of your 32 MB L3 gets consumed storing duplicate copies of L2—leaving <strong>zero</strong> net additional capacity!
        </p>
        <p>
          Conversely, if you drop strict inclusion, how do you avoid snooping all 16 cores on every L3 miss? Architects navigate a three-way trade-off between <strong>Inclusive</strong>, <strong>Exclusive</strong>, and <strong>Non-Inclusive Non-Exclusive (NINE) + Snoop Filter</strong> hierarchies.
        </p>
      </Layer>

      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>1. Strictly Inclusive Hierarchy (<code className="font-mono text-[0.88em]">L1 ∪ L2 ⊆ L3</code>):</strong><br />
          • <em>Fill Behavior:</em> A DRAM miss allocates into L3, L2, and L1 simultaneously.<br />
          • <em>Built-in Snoop Filter:</em> Because every private line MUST exist in L3, an L3 Tag miss guarantees <strong>zero</strong> cores hold that line! No separate Snoop Filter SRAM is needed.<br />
          • <em>The Fatal Flaw — Back-Invalidation (<code className="font-mono text-[0.88em]">SnpInv</code>):</em> Whenever L3 evicts a line due to a set conflict, L3 MUST send a back-invalidation probe up to every core holding that line in L1/L2—potentially kicking out a line currently hot inside Core 0's inner loop! (Because L1/L2 uses LRU independently of L3, L3's LRU victim might be Core 0's MRU!).
        </p>
        <p>
          <strong>2. Strictly Exclusive Hierarchy (<code className="font-mono text-[0.88em]">L2 ∩ L3 = ∅</code>, Classic AMD Zen 1–4):</strong><br />
          • <em>Fill Behavior:</em> A DRAM miss bypasses L3 and fills ONLY into L1/L2! When L3 hits on a request, L3 transfers the line up to L2 and immediately invalidates the L3 slot!<br />
          • <em>Victim Cache Semantics:</em> Lines enter L3 <em>only</em> when evicted from L2 (even clean L2 victims must write into L3!).<br />
          • <em>Net Capacity:</em> Maximum possible aggregate capacity = <code className="font-mono text-[0.88em]">Sum(L2) + L3</code>! However, clean L2 evictions consume L3 write bandwidth, shared read-only code/data cannot easily remain cached in L3 for peers without duplicating or converting to shared, and you MUST build a separate Snoop Filter (or probe peers).
        </p>
        <p>
          <strong>3. Non-Inclusive / NINE + Snoop Filter (Intel Skylake-SP+, AMD Zen 5, ARM CMN):</strong><br />
          • <em>Fill Behavior:</em> Lines fetched from DRAM install directly into private L1/L2 without consuming an L3 data way—while allocating a lightweight tag-only entry in a dedicated <strong>Snoop Filter (SF)</strong> array! L3 only allocates data when a line is evicted from L2 (victim) OR shared across multiple cores! Delivers near-exclusive capacity (~90% of <code className="font-mono text-[0.88em]">L2+L3</code>) while eliminating clean-duplicate waste and preserving O(1) snoop filtering!
        </p>
      </Layer>

      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Inclusion-Victim Dirty Writeback Deadlock!</strong> Suppose Inclusive L3 selects Line A as a replacement victim while Core 0 holds dirty <code className="font-mono text-[0.88em]">M</code> data for Line A in L1D. L3 cannot simply evict Line A yet—it must issue <code className="font-mono text-[0.88em]">BackInv</code> up to Core 0, wait for Core 0 to flush its dirty bytes (<code className="font-mono text-[0.88em]">BackInvData</code>) down to L3's eviction buffer, and <em>only then</em> write Line A out to DRAM and free the L3 slot! Meanwhile, if Core 0 had already initiated a clean/dirty eviction of Line A racing downward, L3's MSHR must match both packets cleanly without losing the newest bytes!
        </p>
        <p>
          <strong>Shared Code Replication in Exclusive Caches:</strong> In an exclusive L3, if 16 cores all read the exact same <code className="font-mono text-[0.88em]">libc.so</code> page, pulling the line out of L3 into Core 0's L2 invalidates L3—forcing Core 1 to either steal it from Core 0 or re-fetch from DRAM! Modern "mostly-exclusive / NINE" designs solve this by <em>retaining</em> shared read-only lines in L3 (<code className="font-mono text-[0.88em]">S</code> copies) while keeping private <code className="font-mono text-[0.88em]">E/M</code> lines non-inclusive!
        </p>
        <Callout kind="warning" title="When Inclusive L3 Thrashing Destroys Multi-Tenant Servers">
          <p>
            Because Inclusive L3 sets are shared across all cores, a noisy neighbor streaming a 64 MB array on Core 15 can evict L3 lines belonging to Core 0—triggering Back-Invalidations that wipe Core 0's hot L1/L2 working set even though Core 15 never touched Core 0's addresses! Non-inclusive L3 + Intel CAT (Cache Allocation Technology) eliminates cross-core back-invalidation thrashing.
          </p>
        </Callout>
      </Layer>

      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.43a — Effective Aggregate On-Die Capacity"
          expr="Cap_Incl = max(L3, N·L2) ≈ L3   |   Cap_Excl = N·L2 + L3   |   Cap_NINE ≈ N·L2 + L3 − Shared_Dup"
          note="As per-core L2 scaled from 256 KB to 1–2 MB, Inclusive L3 duplication became mathematically fatal."
        />
        <Equation
          label="E.43b — Inclusion Capacity Ratio Rule of Thumb"
          expr="R_incl = L3_total / (N_cores · L2_per_core)"
          note="Inclusive L3 works well only when R_incl ≥ 4 (e.g., 256 KB L2 vs 2 MB/core L3). Below R_incl = 2, back-invalidation storms explode."
        />
        <p>
          <strong>Worked Silicon Comparison (Intel Skylake Client vs. Skylake-SP Xeon vs. AMD Zen 4):</strong><br />
          • <strong>256 KB L2 × 8 cores = 2 MB L2; 16 MB Inclusive L3:</strong> <code className="font-mono text-[0.88em]">R_incl = 16 / 2 = 8×</code>. Only 12.5% of L3 duplicates L2 → Inclusive works nicely!<br />
          • <strong>Intel Skylake-SP (1 MB L2 × 28 cores = 28 MB L2; 38.5 MB L3):</strong> <code className="font-mono text-[0.88em]">R_incl = 38.5 / 28 = 1.37×</code>. If inclusive, 73% of L3 would be wasted duplicating L2! Intel was <em>forced</em> to switch server Xeons to <strong>Non-Inclusive (NINE) + Snoop Filter</strong>, yielding ~60+ MB effective unique capacity!<br />
          • <strong>AMD Zen 4 (1 MB L2 × 8 cores = 8 MB L2; 32 MB L3):</strong> Exclusive/victim-style L3 delivers <code className="font-mono text-[0.88em]">8 + 32 = 40 MB</code> effective capacity per CCD!
        </p>
      </Layer>

      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Inclusive vs. Exclusive vs. Non-Inclusive (NINE + Snoop Filter) Data Flow">
          <svg viewBox="0 0 680 185" className="h-auto w-full" role="img" aria-label="Inclusion policy comparison">
            {/* 1. Inclusive */}
            <rect x="14" y="16" width="206" height="154" rx="5" fill="var(--color-surface-2)" stroke="var(--color-bad)" strokeWidth="1.4" />
            <text x="117" y="36" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Inclusive (L2 ⊆ L3)</text>
            <rect x="34" y="48" width="166" height="32" rx="3" fill="var(--color-bg)" stroke="var(--color-border)" />
            <text x="117" y="68" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">L2: holds [A, B]</text>
            <rect x="34" y="96" width="166" height="36" rx="3" fill="var(--color-bg)" stroke="var(--color-bad)" />
            <text x="117" y="112" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">L3: MUST hold [A, B, C]</text>
            <text x="117" y="126" textAnchor="middle" fill="var(--color-bad)" fontSize="7.5" fontFamily="IBM Plex Mono, monospace">Evict A → BackInv L1/L2!</text>
            <text x="117" y="156" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Unique Cap = L3 only</text>

            {/* 2. Exclusive */}
            <rect x="237" y="16" width="206" height="154" rx="5" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" strokeWidth="1.4" />
            <text x="340" y="36" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Exclusive (L2 ∩ L3 = ∅)</text>
            <rect x="257" y="48" width="166" height="32" rx="3" fill="var(--color-bg)" stroke="var(--color-trace-bl)" />
            <text x="340" y="68" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">L2: fills [A, B] direct</text>
            <rect x="257" y="96" width="166" height="36" rx="3" fill="var(--color-bg)" stroke="var(--color-trace-bl)" />
            <text x="340" y="112" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">L3: holds [C, D, E] victims</text>
            <text x="340" y="126" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="7.5" fontFamily="IBM Plex Mono, monospace">Clean L2 evicts fill L3</text>
            <text x="340" y="156" textAnchor="middle" fill="var(--color-good)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Unique Cap = ΣL2 + L3</text>

            {/* 3. NINE + SF */}
            <rect x="460" y="16" width="206" height="154" rx="5" fill="var(--color-surface-2)" stroke="var(--color-good)" strokeWidth="1.4" />
            <text x="563" y="36" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">NINE + Snoop Filter</text>
            <rect x="480" y="48" width="166" height="32" rx="3" fill="var(--color-bg)" stroke="var(--color-good)" />
            <text x="563" y="68" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">L2: [A, B] (No L3 Data dup)</text>
            <rect x="480" y="96" width="166" height="36" rx="3" fill="var(--color-bg)" stroke="var(--color-accent)" />
            <text x="563" y="112" textAnchor="middle" fill="var(--color-accent)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">SF Tags: [A, B] | L3: [C, D]</text>
            <text x="563" y="126" textAnchor="middle" fill="var(--color-good)" fontSize="7.5" fontFamily="IBM Plex Mono, monospace">Zero dup · Fast snoop filter!</text>
            <text x="563" y="156" textAnchor="middle" fill="var(--color-good)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Best server/cloud balance</text>
          </svg>
        </DiagramFrame>
      </Layer>

      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Inclusion policy trade-offs in modern microarchitectures"
          headers={["Policy", "Aggregate Capacity", "Snoop Filter Cost", "Back-Inv Impact", "L2 Victim Traffic"]}
          rows={[
            ["Strictly Inclusive", "L3 only (worst if L2 big)", "0 (L3 tags ARE the SF)", "Severe when L3/L2 ratio < 2", "Dirty writebacks only"],
            ["Strictly Exclusive", "ΣL2 + L3 (maximum)", "Needs dedicated SF", "Only on SF conflict", "ALL L2 victims (clean + dirty)"],
            ["Non-Inclusive (NINE)", "Near ΣL2 + L3", "Dedicated SF (~1.5–2× L2)", "Rare (SF capacity evicts)", "Dirty + promoted shared victims"],
          ]}
        />
      </Layer>

      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify Inclusive L3 Back-Invalidations drain and capture dirty L1/L2 bytes before releasing the L3 victim slot to DRAM.",
            "Confirm Exclusive L2→L3 victim pushes never drop Coherence Owner (O/M) state or corrupt concurrent peer snoops.",
            "Ensure Sparse Snoop Filter in NINE hierarchies is ≥ 1.5–2× total aggregate private L1+L2 capacity with ≥16-way associativity.",
            "Test race conditions where L2 voluntarily evicts a line downward at the exact cycle L3 sends a BackInv upward.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic44() {
  return (
    <Chapter
      id="t44"
      n={44}
      title="Blocking and non-blocking caches"
      kicker="Lockup-free cache pipelines (Kroft 1981), decoupling miss resolution from subsequent hits, and hidden structural traps."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Suppose a 6-wide out-of-order core issues two loads per cycle. Load #0 misses L1D and takes 15 cycles to fetch from L2 (or 180 cycles from DRAM). In a naive <strong>blocking cache</strong>, the L1D controller sets a global <code className="font-mono text-[0.88em]">cache_busy</code> latch and locks the entire Tag/Data pipeline until Load #0 returns!
        </p>
        <p>
          Even though Loads #1 through #30 in the instruction window target completely different addresses sitting right inside L1D, none of them can touch Tag RAM! That single miss turns an expensive 6-wide OoO engine into a single-threaded stall machine. David Kroft's 1981 <strong>Lockup-Free (Non-Blocking) Cache</strong> decouples miss tracking from the main SRAM pipeline so hits and additional independent misses stream right past outstanding misses.
        </p>
      </Layer>

      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>1. Decoupled Miss Hand-off (The Non-Blocking Pipeline):</strong><br />
          When Load #0 misses Tag comparators at Cycle 2:<br />
          • Rather than freezing the SRAM pipe, the controller allocates an entry in the <strong>MSHR (Miss Status Holding Register)</strong> file, records Load #0's destination physical register (<code className="font-mono text-[0.88em]">PRF_dst</code>) and ROB slot, issues a downstream request to L2, and <strong>releases the L1D Tag/Data pipeline on Cycle 3</strong>!<br />
          • Load #1 enters Tag/Data SRAM on Cycle 3, hits cleanly, and bypasses its data straight to the ALU on Cycle 4—completely unaware Load #0 is still waiting for DRAM!
        </p>
        <p>
          <strong>2. Hit-Under-1-Miss vs. Full Lockup-Free (K-Misses):</strong><br />
          Simple embedded in-order cores sometimes implement <em>Hit-Under-1-Miss</em> (just 1 fill buffer: hits proceed, a 2nd miss stalls). Modern OoO cores implement <em>Full Lockup-Free Non-Blocking Caches</em> with 12–24 MSHRs at L1D and 32–64 MSHRs at L2—supporting both <strong>Hit-Under-Miss</strong> and <strong>Miss-Under-Miss</strong> concurrently!
        </p>
        <p>
          <strong>3. Non-Blocking Refill Commit Arbitration:</strong> When L2 finally returns 64 bytes for Load #0, the refill path arbitrates for an L1D write cycle (or steals a brief idle slot / dedicated refill buffer cycle) to commit the line into Data RAM without corrupting ongoing demand hits.
        </p>
      </Layer>

      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>4 Hidden Traps Where a "Non-Blocking" Cache Secretly Blocks!</strong><br />
          1. <strong>Victim Way Reservation Collision:</strong> Suppose Miss A and Miss B map to the same 8-way Set 4 and arrive 1 cycle apart. If Miss A doesn't lock/reserve its victim way until refill returns 50 cycles later, Miss B could select the <em>exact same way</em>—or worse, 9 concurrent misses to Set 4 exceed all 8 ways! Hardware either allocates a <strong>way-reservation bitmask</strong> on miss or replays the 9th miss until a way frees!<br />
          2. <strong>Writeback Buffer Full (<code className="font-mono text-[0.88em]">WBB_full</code>):</strong> Even with 10 free MSHRs, if evicting dirty victims fills the Writeback Buffer while DRAM writes back-pressure, no new dirty-evicting miss can retire into L1D.<br />
          3. <strong>Blocked-on-Same-Line Store Upgrade:</strong> A pending load miss followed by a store to the same line blocks the store drain until M ownership completes.<br />
          4. <strong>MSHR Exhaustion Replay Storm:</strong> When all 16 MSHRs fill during a sparse scatter-gather, newly missing loads get bounced to the Load Replay Queue and wake up repeatedly, burning Tag RAM energy unless gated by an <code className="font-mono text-[0.88em]">mshr_avail</code> wakeup signal!
        </p>
        <Callout kind="warning" title="Way-Lock Starvation Livelock in 4-Way Caches">
          <p>
            If 4 concurrent misses in Set 4 lock all 4 ways as "fill-pending," a 5th demand load hitting Set 4 cannot evict any locked way—and if that 5th load is older in ROB order than one of the locked misses? Never lock ways unconditionally on speculative prefetches; prioritize oldest ROB miss first!
          </p>
        </Callout>
      </Layer>

      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.44a — Blocking Cache IPC Collapse"
          expr="IPC_blocking = IPC_base / (1 + IPC_base · f_mem · MR_L1 · T_miss)"
          note="Every L1 miss stalls the entire core pipeline serially for T_miss cycles."
        />
        <Equation
          label="E.44b — Non-Blocking Effective Stall Overlap"
          expr="T_stall_nonblock = max(0, T_miss − N_indep_hits / IPC_base) + T_MSHR_full"
          note="Independent hits execute during the miss window; stall appears only when ROB head hits the oldest unresolved miss or MSHRs saturate."
        />
        <p>
          <strong>Worked Comparison (4-wide core, <code className="font-mono text-[0.88em]">IPC_base = 3.0</code>, 30% loads, 5% L1 miss, 15-cyc L2 miss penalty):</strong><br />
          • Misses per instruction = <code className="font-mono text-[0.88em]">0.30 × 0.05 = 0.015</code> misses/inst.<br />
          • <strong>Blocking Cache:</strong> <code className="font-mono text-[0.88em]">IPC = 3.0 / (1 + 3.0 × 0.015 × 15) = 3.0 / 1.675 = 1.79</code> (40% performance destroyed by L2 misses alone!).<br />
          • <strong>Non-Blocking Cache (16 MSHRs + OoO window):</strong> Next ~30–40 independent instructions hit L1D underneath the 15-cycle L2 fill, hiding ~85% of the miss latency → <strong>IPC ≈ 2.82 (58% faster!)</strong>.
        </p>
      </Layer>

      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Blocking Pipeline Freeze vs. Lockup-Free Non-Blocking Pipeline Execution">
          <svg viewBox="0 0 680 155" className="h-auto w-full" role="img" aria-label="Blocking vs non-blocking cache pipeline">
            {/* Cycle ruler */}
            <text x="16" y="20" fill="var(--color-muted)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">CYCLE →</text>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((c) => (
              <text key={c} x={125 + c * 46} y="20" textAnchor="middle" fill="var(--color-muted)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
                C{c}
              </text>
            ))}

            {/* Blocking row */}
            <text x="16" y="54" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Blocking:</text>
            <rect x="108" y="34" width="42" height="30" rx="3" fill="var(--color-bad)" opacity="0.25" stroke="var(--color-bad)" />
            <text x="129" y="53" textAnchor="middle" fill="var(--color-fg)" fontSize="8" fontFamily="IBM Plex Mono, monospace">LD0 M</text>
            <rect x="154" y="34" width="368" height="30" rx="3" fill="var(--color-bg)" stroke="var(--color-bad)" strokeDasharray="4 3" />
            <text x="338" y="53" textAnchor="middle" fill="var(--color-bad)" fontSize="9" fontFamily="IBM Plex Mono, monospace">PIPELINE FROZEN (LD1, LD2, LD3 blocked despite L1 Hit!)</text>
            <rect x="526" y="34" width="88" height="30" rx="3" fill="var(--color-good)" opacity="0.2" stroke="var(--color-good)" />
            <text x="570" y="53" textAnchor="middle" fill="var(--color-good)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Refill + LD1</text>

            {/* Non-blocking row */}
            <text x="16" y="106" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Non-Block:</text>
            <rect x="108" y="86" width="42" height="30" rx="3" fill="var(--color-accent)" opacity="0.25" stroke="var(--color-accent)" />
            <text x="129" y="105" textAnchor="middle" fill="var(--color-fg)" fontSize="8" fontFamily="IBM Plex Mono, monospace">MSHR0</text>
            <rect x="154" y="86" width="42" height="30" rx="3" fill="var(--color-good)" opacity="0.25" stroke="var(--color-good)" />
            <text x="175" y="105" textAnchor="middle" fill="var(--color-good)" fontSize="8" fontFamily="IBM Plex Mono, monospace">LD1 H</text>
            <rect x="200" y="86" width="42" height="30" rx="3" fill="var(--color-good)" opacity="0.25" stroke="var(--color-good)" />
            <text x="221" y="105" textAnchor="middle" fill="var(--color-good)" fontSize="8" fontFamily="IBM Plex Mono, monospace">LD2 H</text>
            <rect x="246" y="86" width="42" height="30" rx="3" fill="var(--color-trace-bl)" opacity="0.25" stroke="var(--color-trace-bl)" />
            <text x="267" y="105" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="8" fontFamily="IBM Plex Mono, monospace">MSHR1</text>
            <rect x="292" y="86" width="42" height="30" rx="3" fill="var(--color-good)" opacity="0.25" stroke="var(--color-good)" />
            <text x="313" y="105" textAnchor="middle" fill="var(--color-good)" fontSize="8" fontFamily="IBM Plex Mono, monospace">LD4 H</text>
            <rect x="338" y="86" width="134" height="30" rx="3" fill="var(--color-surface-2)" stroke="var(--color-border)" />
            <text x="405" y="105" textAnchor="middle" fill="var(--color-fg)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Hits + Misses overlap</text>
            <rect x="476" y="86" width="138" height="30" rx="3" fill="var(--color-accent)" opacity="0.22" stroke="var(--color-accent)" />
            <text x="545" y="105" textAnchor="middle" fill="var(--color-accent)" fontSize="8" fontFamily="IBM Plex Mono, monospace">MSHR0+1 Wakeup + Commit</text>

            <text x="340" y="140" textAnchor="middle" fill="var(--color-muted)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              MSHRs decouple downstream bus latency from L1D SRAM ports → sustains full IPC during hits &amp; parallel misses.
            </text>
          </svg>
        </DiagramFrame>
      </Layer>

      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Blocking vs. Non-Blocking cache architectures"
          headers={["Design Class", "MSHR / LFB Hardware", "Hit-Under-Miss?", "Miss-Under-Miss?", "Target Core"]}
          rows={[
            ["Blocking Cache", "1 simple FSM", "No (freezes whole pipe)", "No (1 miss max)", "Tiny embedded in-order (Cortex-M0/M4)"],
            ["Hit-Under-1-Miss", "1 LFB / MSHR", "Yes", "No (2nd miss stalls)", "Mid-range in-order (Cortex-A55)"],
            ["Full Lockup-Free (16–24 MSHRs)", "CAM + Sub-entries + Replay", "Yes", "Yes (16–24 lines)", "All modern OoO CPUs (Zen, Core, Apple M)"],
            ["GPU Streaming Lockup-Free", "64–256+ MSHRs per SM", "Yes", "Massive warp MLP", "NVIDIA / AMD GPU L1/L2"],
          ]}
        />
      </Layer>

      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify hit-under-miss loads hitting L1D never stall behind active MSHRs targeting different cache lines.",
            "Prove way-reservation logic prevents multiple concurrent misses in the same set from overwriting each other on out-of-order refill.",
            "Verify MSHR_full and WBB_full back-pressure signals wake queued replay loads fairly without starving older ROB entries.",
            "Confirm speculative branch-squash cleanly cancels target wake-up tags inside MSHR sub-entries without cancelling needed lines or leaking slots.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic45() {
  return (
    <Chapter
      id="t45"
      n={45}
      title="Miss Status Holding Registers (MSHR)"
      kicker="Primary miss allocation, secondary miss coalescing CAM, sub-entry target wait lists, and read-to-write upgrade hazards."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Suppose a vectorized loop executes four 64-bit loads <code className="font-mono text-[0.88em]">LD [p+0]</code>, <code className="font-mono text-[0.88em]">LD [p+8]</code>, <code className="font-mono text-[0.88em]">LD [p+16]</code>, and <code className="font-mono text-[0.88em]">LD [p+24]</code> across consecutive cycles, and the 64 B line at <code className="font-mono text-[0.88em]">p</code> is missing in L1D. Without a miss coalescing scoreboard, L1D would send four identical 64 B <code className="font-mono text-[0.88em]">ReadShared</code> requests downstream to L2—wasting 75% of MSHR slots, burning 4× NoC bandwidth, and risking coherence races if four copies of the same line commit out of order!
        </p>
        <p>
          <strong>Miss Status Holding Registers (MSHRs)</strong> act as a centralized, line-address CAM scoreboard that collapses multiple misses to the same 64 B line into a <em>single</em> downstream transaction while tracking every individual waiting register/ROB target inside <strong>Sub-Entries</strong>.
        </p>
      </Layer>

      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>1. Structural Anatomy of an MSHR File:</strong><br />
          • <strong>Address CAM (<code className="font-mono text-[0.88em]">PA[39:6]</code>):</strong> Compares incoming L1D misses against all active MSHRs on the 64 B line boundary (ignoring byte offset <code className="font-mono text-[0.88em]">[5:0]</code>!).<br />
          • <strong>Control &amp; Coherence State:</strong> <code className="font-mono text-[0.88em]">Valid</code>, <code className="font-mono text-[0.88em]">TxnID</code>, <code className="font-mono text-[0.88em]">State</code> (<code className="font-mono text-[0.88em]">IS^D</code>, <code className="font-mono text-[0.88em]">IM^AD</code>, <code className="font-mono text-[0.88em]">SM^A</code>), <code className="font-mono text-[0.88em]">NeedsUpgrade</code>, <code className="font-mono text-[0.88em]">TargetWay</code>, and pointer to the 512-bit <strong>Line Fill Buffer (LFB)</strong>.<br />
          • <strong>Sub-Entry Wait List (4–8 slots per MSHR):</strong> Each slot stores <code className="font-mono text-[0.88em]">&lbrace;Valid, IsStore, ROB_idx, PRF_dst, Offset[5:0], Size, SignExt&rbrace;</code>.
        </p>
        <p>
          <strong>2. Primary Miss vs. Secondary Miss Flow:</strong><br />
          • <strong>MSHR CAM Miss (Primary Miss):</strong> Allocate an empty MSHR row + LFB, write Sub-Entry 0, and launch ONE request (<code className="font-mono text-[0.88em]">ReadShared</code> or <code className="font-mono text-[0.88em]">ReadUnique</code>) to L2/NoC.<br />
          • <strong>MSHR CAM Hit (Secondary Miss / Coalesced):</strong> Suppress the L2 request completely! Simply append <code className="font-mono text-[0.88em]">&lbrace;PRF_dst, Offset, Size&rbrace;</code> into the next free Sub-Entry of that matching MSHR. When the 64 B fill arrives, the wakeup arbiter broadcasts the extracted slices to <em>all</em> coalesced sub-entries simultaneously!
        </p>
      </Layer>

      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Edge Case 1 — Read-to-Write Coalescing Hazard (<code className="font-mono text-[0.88em]">ReadShared → Store</code>):</strong> Suppose Load #1 allocates <code className="font-mono text-[0.88em]">MSHR#0</code> issuing <code className="font-mono text-[0.88em]">ReadShared</code> (which may return Shared <code className="font-mono text-[0.88em]">S</code>). Three cycles later, committed Store #2 misses on the <em>exact same line</em> and hits <code className="font-mono text-[0.88em]">MSHR#0</code>! You CANNOT let Store #2 write into a Shared (<code className="font-mono text-[0.88em]">S</code>) line! Hardware either: (a) refuses to coalesce stores into a read-only MSHR (blocking Store #2 in the SB until <code className="font-mono text-[0.88em]">MSHR#0</code> commits, then firing <code className="font-mono text-[0.88em]">CleanUnique</code>), OR (b) sets <code className="font-mono text-[0.88em]">upgrade_pending=1</code> on <code className="font-mono text-[0.88em]">MSHR#0</code> so it automatically sends <code className="font-mono text-[0.88em]">CleanUnique</code> if L2 returns <code className="font-mono text-[0.88em]">S</code> instead of <code className="font-mono text-[0.88em]">E/M</code>!
        </p>
        <p>
          <strong>Edge Case 2 — Sub-Entry Overflow vs. Implicit MSHR:</strong> What if 16 unrolled loads hit the exact same missing line, overflowing an MSHR's 4 sub-entry slots (<code className="font-mono text-[0.88em]">SubEntry_full</code>)? Rather than blowing up MSHR CAM area with 16 sub-entries per line, loads #5–16 simply bounce back to the <strong>Load Replay Queue</strong> (waiting on <code className="font-mono text-[0.88em]">LFB_commit</code>) or use an <em>implicit MSHR</em> (no sub-entries beyond 4, just sleep until fill).
        </p>
        <p>
          <strong>Edge Case 3 — Snoop Collision Against Active MSHR!</strong> While <code className="font-mono text-[0.88em]">MSHR#0</code> awaits L2 refill, an external snoop <code className="font-mono text-[0.88em]">SnpUnique</code> arrives for that same PA! Because L1D Tag RAM doesn't contain the line yet, snoops MUST CAM-search all active MSHRs too! If data hasn't arrived yet (<code className="font-mono text-[0.88em]">IS^D</code>), reply <code className="font-mono text-[0.88em]">SnpResp_I</code> cleanly; if data just arrived in the LFB awaiting commit, hold or forward/invalidate cleanly!
        </p>
        <Callout kind="warning" title="Hardware Prefetcher MSHR Poisoning">
          <p>
            If a stray hardware stride prefetcher allocates 12 of your 16 L1D MSHRs on low-value lines, real demand loads hit <code className="font-mono text-[0.88em]">MSHR_full</code> and stall! Always cap prefetch allocation to a strict watermark (e.g., prefetch only allowed if <code className="font-mono text-[0.88em]">Free_MSHRs ≥ 4</code>) and immediately promote a prefetch MSHR to a demand MSHR if a real load hits it!
          </p>
        </Callout>
      </Layer>

      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.45a — Little's Law MSHR Saturation Bandwidth Ceiling"
          expr="BW_max = (N_MSHR · 64 B) / T_roundtrip_ns"
          note="If N_MSHR < BW_channel · T_roundtrip / 64 B, a single core is mathematically incapable of saturating memory bandwidth!"
        />
        <Equation
          label="E.45b — Total MSHR Storage Footprint"
          expr="Bits_MSHR = N_MSHR · (TagBits + 512_LFB + N_sub · SubEntryBits)"
          note="Full 512-bit LFBs dominate MSHR area—sharing a pool of LFBs across demand + prefetch MSHRs saves silicon."
        />
        <p>
          <strong>Worked Server Core Sizing Check (1× DDR5-6400 channel = 51.2 GB/s, 80 ns DRAM latency):</strong><br />
          • Required inflight 64 B lines to saturate 51.2 GB/s at 80 ns = <code className="font-mono text-[0.88em]">(51.2 × 10⁹ × 80 × 10⁻⁹) / 64 = 64 MSHRs</code>!<br />
          • <strong>Why L1D only needs 16–22 MSHRs while L2 needs 48–64 MSHRs:</strong> When L1D misses to L2 (14 cycles = 3.5 ns at 4 GHz), 16 L1D MSHRs already deliver <code className="font-mono text-[0.88em]">16 × 64 / 3.5 ns = 292 GB/s</code>! When L2 misses to DRAM (80 ns), L1D transfers the miss tracking responsibility to L2's 48–64 MSHRs (plus prefetchers), or pairs 16–24 L1 MSHRs with L2 MSHRs so the whole core saturates DRAM cleanly!
        </p>
      </Layer>

      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="MSHR Hardware Anatomy: Line-PA CAM, LFB Data Staging, and Sub-Entry Wakeup Bus">
          <svg viewBox="0 0 680 185" className="h-auto w-full" role="img" aria-label="MSHR anatomy and coalescing">
            {/* Incoming Misses */}
            <rect x="14" y="22" width="144" height="114" rx="5" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="86" y="40" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">L1D Misses</text>
            <rect x="24" y="50" width="124" height="24" rx="3" fill="var(--color-bg)" stroke="var(--color-trace-bl)" />
            <text x="86" y="66" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="8" fontFamily="IBM Plex Mono, monospace">LD 0x1000 (Primary)</text>
            <rect x="24" y="79" width="124" height="24" rx="3" fill="var(--color-bg)" stroke="var(--color-good)" />
            <text x="86" y="95" textAnchor="middle" fill="var(--color-good)" fontSize="8" fontFamily="IBM Plex Mono, monospace">LD 0x1018 (Coalesce)</text>
            <rect x="24" y="108" width="124" height="20" rx="3" fill="var(--color-bg)" stroke="var(--color-bad)" />
            <text x="86" y="122" textAnchor="middle" fill="var(--color-bad)" fontSize="7.5" fontFamily="IBM Plex Mono, monospace">ST 0x1020 (Upgrade?)</text>

            <path d="M158 62 H198" stroke="var(--color-trace-bl)" strokeWidth="1.8" />
            <path d="M158 91 H198" stroke="var(--color-good)" strokeWidth="1.8" />

            {/* MSHR File Entry */}
            <rect x="198" y="18" width="322" height="124" rx="5" fill="var(--color-bg)" stroke="var(--color-trace-bl)" strokeWidth="1.5" />
            <text x="359" y="37" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="10" fontFamily="IBM Plex Mono, monospace">MSHR #0 (CAM Key = PA[39:6] = 0x1000)</text>

            {/* Sub-fields */}
            <rect x="210" y="46" width="142" height="40" rx="3" fill="var(--color-surface-2)" stroke="var(--color-border)" />
            <text x="281" y="62" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">FSM: IS^D | Way=3</text>
            <text x="281" y="77" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">TxnID=0x0 · LFB#0</text>

            <rect x="360" y="46" width="148" height="40" rx="3" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="434" y="62" textAnchor="middle" fill="var(--color-accent)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">LFB [511:0] (64 B)</text>
            <text x="434" y="77" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Collects 16B/32B beats</text>

            {/* Sub-Entry table */}
            <rect x="210" y="94" width="298" height="38" rx="3" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="359" y="110" textAnchor="middle" fill="var(--color-good)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              Sub0: PRF#12 +0x00 (8B)  |  Sub1: PRF#19 +0x18 (8B)
            </text>
            <text x="359" y="124" textAnchor="middle" fill="var(--color-muted)" fontSize="7.5" fontFamily="IBM Plex Mono, monospace">
              Broadcast wakeup fires Sub0 &amp; Sub1 together on fill!
            </text>

            {/* Downstream L2 */}
            <path d="M520 66 H554" stroke="var(--color-accent)" strokeWidth="2" />
            <rect x="554" y="34" width="112" height="68" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="610" y="58" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">L2 / CHI</text>
            <text x="610" y="74" textAnchor="middle" fill="var(--color-fg)" fontSize="8" fontFamily="IBM Plex Mono, monospace">1× ReadShared</text>
            <text x="610" y="89" textAnchor="middle" fill="var(--color-muted)" fontSize="7.5" fontFamily="IBM Plex Mono, monospace">(67% traffic cut)</text>

            <text x="340" y="166" textAnchor="middle" fill="var(--color-muted)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              Incoming external snoops ALSO CAM active MSHRs + LFBs so in-flight fills never miss coherence probes.
            </text>
          </svg>
        </DiagramFrame>
      </Layer>

      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="MSHR provisioning across commercial CPU generations"
          headers={["Microarchitecture", "L1D MSHRs (LFBs)", "L2 MSHRs", "Sub-Entries / Coalescing", "Prefetch Throttling"]}
          rows={[
            ["AMD Zen 4 / Zen 5", "22–24 L1D MABs", "48+ L2 MABs", "4–8 targets / MAB", "Dedicated demand reservation"],
            ["Intel Golden Cove", "16 L1D LFBs", "48–64 SuperQueue", "Coalesced load targets", "Dynamic LFB watermark"],
            ["Apple Firestorm / M3", "24+ L1D (128 B lines)", "64+ Cluster L2", "Wide SIMD gather coalescing", "Aggressive L1/L2 prefetch"],
            ["ARM Neoverse V2", "20 L1D MSHRs", "48–64 L2 MSHRs", "Per-beat CWF wakeup", "CHI P-credit aware"],
          ]}
        />
      </Layer>

      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify MSHR CAM ignores block offset [5:0] and matches strictly on 64 B physical line PA[PA_bits-1:6].",
            "Confirm Read-to-Write coalescing NEVER completes a store into Shared (S) permission without an RFO upgrade.",
            "Prove incoming external snoops probe active MSHRs and LFBs in addition to Tag RAM.",
            "Verify prefetch MSHRs leave reserved headroom for demand misses and promote immediately on demand CAM hit.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic46() {
  return (
    <Chapter
      id="t46"
      n={46}
      title="Hit-under-miss and miss-under-miss"
      kicker="Memory-Level Parallelism (MLP), joint ROB/PRF/Load-Queue sizing, pointer-chasing limits, and Runahead execution."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Having 32 non-blocking MSHRs in L2 achieves nothing if the CPU core stalls instruction dispatch 5 cycles after the first cache miss! To keep 10, 20, or 30 independent DRAM misses flying in parallel—a metric architects call <strong>Memory-Level Parallelism (MLP)</strong>—the out-of-order engine must race hundreds of instructions <em>ahead</em> of the stalled ROB head, rename registers, compute addresses, and feed misses into the MSHR pool while older misses sit in DRAM.
        </p>
        <p>
          Conversely, if the workload is a dependent linked-list traversal (<code className="font-mono text-[0.88em]">p = p-&gt;next</code>), no amount of hardware ROB depth or MSHR count can extract MLP—exposing the stark boundary between latency-bound and bandwidth-bound memory access.
        </p>
      </Layer>

      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>1. Hit-Under-Miss vs. Miss-Under-Miss:</strong><br />
          • <strong>Hit-Under-Miss:</strong> Allows younger L1D hits to read SRAM, bypass to ALU, and execute out-of-order while older misses sit in MSHRs. Keeps compute units busy whenever hit data is available.<br />
          • <strong>Miss-Under-Miss:</strong> Allows the Issue Queue and AGUs to execute younger loads that <em>also miss</em> L1/L2/L3—allocating multiple MSHRs simultaneously so DRAM ranks/banks service 16–32 misses concurrently in one ~80 ns DRAM round-trip!
        </p>
        <p>
          <strong>2. The 4-Structure Joint Bottleneck (ROB, PRF, IQ, LQ):</strong><br />
          Because an in-order <strong>Reorder Buffer (ROB)</strong> cannot retire any instruction younger than an unresolved DRAM miss at its head, hiding a 200-cycle DRAM miss on a 5-wide core requires keeping ALL four structures deep simultaneously:<br />
          • <strong>ROB:</strong> 320–630+ entries (Apple M3 P-core reaches 630+ ROB equivalents; Intel Lion Cove 576; AMD Zen 5 448).<br />
          • <strong>Physical Register Files (Int + FP/Vec PRF):</strong> Every unretired instruction producing a result holds a renamed register until retirement (~240–400+ Int PRFs).<br />
          • <strong>Load Queue (LQ) &amp; Store Queue (SQ):</strong> Every unretired load holds an LQ slot (~128–200 entries) until commit.<br />
          • <strong>Issue Queue / Scheduler (IQ):</strong> Holds unissued ops waiting for Miss #0's value, while independent ops drain out of the IQ to make room for Miss #1, #2, #3!
        </p>
      </Layer>

      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>1. Dependent Pointer Chasing (<code className="font-mono text-[0.88em]">MLP = 1.0</code> Wall):</strong> In <code className="font-mono text-[0.88em]">while (node) node = node-&gt;next;</code>, Load k+1's base register IS Load k's destination register. Even a 1,000-entry ROB executes Load k+1 at <code className="font-mono text-[0.88em]">t + T_DRAM</code>. Only software restructuring (e.g., flat arrays, B-trees, coroutines issuing parallel <code className="font-mono text-[0.88em]">__builtin_prefetch</code> across 8 independent lookups) or SMT threads restore MLP!
        </p>
        <p>
          <strong>2. Runahead Execution (Breaking Small-ROB Deadlocks):</strong> What if a low-power core only has a 128-entry ROB, and Miss #0 blocks the ROB head? Even if Miss #1 sits at instruction #160, the core stalls at #128! <strong>Runahead Execution</strong> checkpoints the architectural registers when ROB fills behind a DRAM miss, marks Miss #0's destination register <code className="font-mono text-[0.88em]">INV (poisoned)</code>, speculatively retires dummy ops past Miss #0 solely to compute addresses and trigger prefetches/MSHRs for Miss #1, #2, #3, and rolls back to the checkpoint when Miss #0 returns!
        </p>
        <p>
          <strong>3. Issue-Queue Poisoning Trap:</strong> If a dependent instruction chain stalls inside a unified 64-entry Scheduler waiting on Miss #0, it can clog the Scheduler long before the 512-entry ROB fills—killing MLP unless dependent consumers park in a secondary waiting queue or the Scheduler is huge (120–160+ entries)!
        </p>
        <Callout kind="insight" title="Why Apple Silicon Invested Massively in ROB + L1D Size">
          <p>
            Apple P-cores pair a massive 600+-op instruction window with a 128 KB L1D and 16–32 MB shared cluster L2. That huge ROB doesn't just find ILP—it reaches deep past L2 misses to extract 20+ concurrent DRAM requests (MLP), saturating LPDDR/Unified Memory channels from a single thread!
          </p>
        </Callout>
      </Layer>

      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.46a — Achieved Memory-Level Parallelism (MLP)"
          expr="MLP_achieved = min(N_MSHR_L2,  N_LQ_free,  (N_ROB_eff · Misses_Per_Inst))"
          note="The smallest resource among ROB window, Load Queue, PRF, and MSHRs caps real MLP."
        />
        <Equation
          label="E.46b — Effective Miss Latency Amortized by MLP"
          expr="T_eff_per_miss = T_DRAM / MLP_achieved"
          note="Overlapping 16 DRAM misses in one 200-cycle round-trip cuts effective cost from 200 cyc/miss down to 12.5 cyc/miss!"
        />
        <p>
          <strong>Worked Silicon Sizing (4.0 GHz OoO Core, 200-cycle DRAM miss, 1 independent L3 miss every 22 instructions):</strong><br />
          • <strong>Small ROB (160 entries, 48-entry LQ, 32 MSHRs):</strong> Can only inspect <code className="font-mono text-[0.88em]">160 / 22 = 7.2</code> misses before ROB head stalls! Effective DRAM cost = <code className="font-mono text-[0.88em]">200 / 7 = 28.6 cycles/miss</code> (25 of 32 MSHRs sit idle!).<br />
          • <strong>Flagship ROB (512 entries, 192-entry LQ, 32 MSHRs):</strong> Reaches <code className="font-mono text-[0.88em]">512 / 22 = 23.2</code> independent misses inside one window! Effective DRAM cost drops to <code className="font-mono text-[0.88em]">200 / 23 = 8.7 cycles/miss</code>—<strong>3.3× higher memory-bound IPC</strong> on the exact same DRAM latency!
        </p>
      </Layer>

      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Out-of-Order ROB Window Reaching Ahead to Unlock Miss-Under-Miss DRAM Concurrency">
          <svg viewBox="0 0 680 180" className="h-auto w-full" role="img" aria-label="ROB depth unlocking MLP">
            {/* Small ROB */}
            <text x="16" y="22" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Shallow ROB (160 entries): Window caps MLP = 1–2</text>
            <rect x="16" y="30" width="220" height="36" rx="4" fill="var(--color-surface-2)" stroke="var(--color-bad)" />
            <rect x="24" y="36" width="66" height="24" rx="3" fill="var(--color-bad)" opacity="0.25" stroke="var(--color-bad)" />
            <text x="57" y="52" textAnchor="middle" fill="var(--color-bad)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Miss #0 Head</text>
            <rect x="96" y="36" width="54" height="24" rx="3" fill="var(--color-good)" opacity="0.2" stroke="var(--color-good)" />
            <text x="123" y="52" textAnchor="middle" fill="var(--color-good)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Hits</text>
            <rect x="156" y="36" width="72" height="24" rx="3" fill="var(--color-trace-bl)" opacity="0.2" stroke="var(--color-trace-bl)" />
            <text x="192" y="52" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Miss #1</text>
            <rect x="244" y="30" width="420" height="36" rx="4" fill="var(--color-bg)" stroke="var(--color-border)" strokeDasharray="4 3" />
            <text x="454" y="52" textAnchor="middle" fill="var(--color-muted)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">ROB FULL STALL — Miss #2, #3, #4 blocked behind dispatch wall!</text>

            {/* Deep ROB */}
            <text x="16" y="96" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Deep ROB (512+ entries) + Large LQ/PRF: Overlaps 16–24 DRAM Misses Simultaneously</text>
            <rect x="16" y="104" width="648" height="42" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <rect x="24" y="112" width="68" height="26" rx="3" fill="var(--color-bad)" opacity="0.25" stroke="var(--color-bad)" />
            <text x="58" y="129" textAnchor="middle" fill="var(--color-bad)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Miss #0 Head</text>
            {[0, 1, 2, 3, 4].map((k) => {
              const x = 104 + k * 110;
              return (
                <g key={k}>
                  <rect x={x} y="112" width="42" height="26" rx="3" fill="var(--color-good)" opacity="0.2" stroke="var(--color-good)" />
                  <text x={x + 21} y="129" textAnchor="middle" fill="var(--color-good)" fontSize="7.5" fontFamily="IBM Plex Mono, monospace">Hits</text>
                  <rect x={x + 46} y="112" width="56" height="26" rx="3" fill="var(--color-trace-bl)" opacity="0.25" stroke="var(--color-trace-bl)" />
                  <text x={x + 74} y="129" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="7.5" fontFamily="IBM Plex Mono, monospace">Miss #{k + 1}</text>
                </g>
              );
            })}
            <text x="340" y="168" textAnchor="middle" fill="var(--color-accent)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              All MSHRs drain concurrently across parallel DRAM banks → T_eff = T_DRAM / MLP
            </text>
          </svg>
        </DiagramFrame>
      </Layer>

      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Co-tuning OoO core window vs. MSHR subsystem"
          headers={["Bottleneck Resource", "Architectural Symptom", "Silicon Solution", "Real Core Reference"]}
          rows={[
            ["ROB / PRF too shallow", "Dispatch halts while MSHRs idle", "Scale ROB (400–630) + PRF", "Intel Lion Cove (576 ROB), Apple M3"],
            ["Issue Queue clogged", "Miss #0 dependents starve independent loads", "Split Mem-IQ / larger scheduler", "AMD Zen 4/5 split FP/Int/AGU queues"],
            ["Load Queue too small", "Loads stall at dispatch despite free ROB", "160–220 entry LQ + hashed CAM", "Golden Cove (192 LQ) / Zen 5"],
            ["L2 MSHRs < MLP", "Replay storms flood L1/L2 pipes", "48–64 L2 MSHRs + back-pressure", "Neoverse V2 / Xeon / EPYC"],
          ]}
        />
      </Layer>

      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Jointly balance ROB depth, Physical Register count, Load Queue size, and L2 MSHRs via Little's Law on memory-streaming kernels.",
            "Verify younger instructions executing under an older stalled ROB-head miss NEVER leak architectural or Store-Buffer state before ROB commit.",
            "Confirm Scheduler/IQ back-pressure does not block independent younger loads behind a poisoned dependent chain.",
            "Verify MSHR_full back-pressure wakes up blocked loads cleanly in age order once an MSHR retires.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic47() {
  return (
    <Chapter
      id="t47"
      n={47}
      title="Critical-word-first and early restart"
      kicker="Wrapping sub-block beat ordering, Fill-Bypass MUX directly to the register file, per-beat ECC constraints, and LFB store merges."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          A 64-byte cache line does not teleport across a 64-bit DDR5 pin channel (8 B/beat) or a 16 B/256-bit NoC link in one cycle—it arrives in 2, 4, or 8 sequential beats! Suppose a pointer-chasing load misses on offset <code className="font-mono text-[0.88em]">+0x38</code> (the very last 8-byte doubleword of the line).
        </p>
        <p>
          If the memory controller always transmits linearly (<code className="font-mono text-[0.88em]">+0x00, +0x08, ..., +0x38</code>), AND the L1D waits until all 8 beats assemble inside the LFB, write into Data RAM, and get read back out before waking the waiting ALU—you just added <strong>10–14 wasted cycles</strong> to every single miss on the critical pointer path! <strong>Critical-Word-First (CWF)</strong> + <strong>Early Restart</strong> slices straight through both serialization delays.
        </p>
      </Layer>

      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>1. Critical-Word-First (Wrapping Sub-Block Bus Order):</strong><br />
          When L1D allocates an MSHR for an access at offset <code className="font-mono text-[0.88em]">+0x38</code>, the request packet carries <code className="font-mono text-[0.88em]">crit_beat = PA[5:3]</code> (or <code className="font-mono text-[0.88em]">PA[5:4]</code> on a 16 B bus). Downstream L2/HN-F/DDR5 reads the critical column first and streams beats in <strong>wrapping modulo order</strong>: e.g., on a 16 B/beat bus (4 beats): <code className="font-mono text-[0.88em]">Beat 3 (+0x30) → Beat 0 (+0x00) → Beat 1 (+0x10) → Beat 2 (+0x20)</code>.
        </p>
        <p>
          <strong>2. Early Restart &amp; Fill-Bypass MUX Datapath:</strong><br />
          The exact clock cycle Beat 0 (carrying the critical offset <code className="font-mono text-[0.88em]">+0x38</code>) arrives at the L1D refill port, it splits into two parallel paths:<br />
          • <strong>Fast Bypass Path:</strong> Goes straight through a byte-rotator and <strong>Fill-Bypass MUX</strong> onto the core's writeback / ALU bypass network, writing <code className="font-mono text-[0.88em]">PRF_dst</code> and waking dependent consumer uops <em>immediately</em>!<br />
          • <strong>Background LFB Commit Path:</strong> Beats 0..3 assemble inside the 512-bit Line Fill Buffer; only once the final beat lands does the L1D arbiter commit the complete 64 B line into Data SRAM + Tag SRAM!
        </p>
      </Layer>

      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>1. Per-Beat ECC Constraint (No Whole-Line 512-bit ECC for Early Restart!):</strong> If L2/DRAM protects an entire 64 B line with a single 512-bit ECC syndrome word transmitted on the last beat, Early Restart is <strong>illegal</strong>—you cannot commit speculative unverified Beat 0 data into the register file without risking silent corruption! Therefore, systems using CWF Early Restart compute SECDED ECC at <strong>64-bit or 128-bit beat granularity</strong> so every arriving beat verifies independently!
        </p>
        <p>
          <strong>2. Coalesced Sub-Entries on Different Offsets:</strong> Suppose Primary Miss requested <code className="font-mono text-[0.88em]">+0x38</code> (arrives on Beat 0 at cycle T) and Coalesced Secondary Miss requested <code className="font-mono text-[0.88em]">+0x08</code> (arrives on Beat 1 at cycle T+1). Each MSHR Sub-Entry compares its own <code className="font-mono text-[0.88em]">Offset[5:4]</code> against the incoming <code className="font-mono text-[0.88em]">DataID</code> beat tag—waking Primary Miss on cycle T and Secondary Miss on cycle T+1 before LFB commit even finishes!
        </p>
        <p>
          <strong>3. Committed Store Merge Hazard During LFB Assembly:</strong> Suppose a committed Senior Store writes bytes <code className="font-mono text-[0.88em]">[3:0]</code> into the line while the LFB is still waiting for Beats 1–3! Either the SB holds the store until LFB commit, OR the LFB merges the store's byte-enable mask cleanly so a younger Early-Restart load doesn't bypass stale memory bytes over a newer committed store!
        </p>
        <Callout kind="warning" title="256-bit NoC Out-of-Order Beat Arrival">
          <p>
            On packetized 2D meshes like ARM CHI with a 256-bit DAT channel (2 flits per 64 B line: <code className="font-mono text-[0.88em]">DataID=00</code> and <code className="font-mono text-[0.88em]">DataID=10</code>), adaptive routing can deliver <code className="font-mono text-[0.88em]">DataID=10</code> <em>before</em> <code className="font-mono text-[0.88em]">DataID=00</code>! Always match Early-Restart wakeup by explicit <code className="font-mono text-[0.88em]">DataID</code> beat address, never assume fixed arrival order!
          </p>
        </Callout>
      </Layer>

      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.47a — Critical-Word-First + Early Restart Latency Savings"
          expr="ΔT_saved = k_crit_beat · T_beat + T_LFB_wait + T_SRAM_wr_rd_roundtrip"
          note="Eliminates both sub-block serialization (k_crit_beat) and L1D SRAM commit-then-read turnaround (2–4 cycles)."
        />
        <Equation
          label="E.47b — Minimum Beat ECC Granularity Requirement"
          expr="Granule_ECC ≤ Width_Bus_Beat   (e.g. 64b SECDED on 64b DDR5)"
          note="Whole-line 512b ECC blocks Early Restart until the final beat arrives."
        />
        <p>
          <strong>Worked DDR5-6400 Example (64-bit / 8 B channel, BL8 = 8 beats @ 0.3125 ns/beat, 4.0 GHz CPU = 0.25 ns/cyc):</strong><br />
          • Load misses on offset <code className="font-mono text-[0.88em]">+0x38</code> (Beat 7 in linear order).<br />
          • <strong>Without CWF/Early Restart:</strong> Wait for Beats 0..7 (<code className="font-mono text-[0.88em]">8 × 0.3125 = 2.5 ns = 10 cyc</code>) + LFB→L1 SRAM write (2 cyc) + Replay load SRAM read (4 cyc) = <strong>16 extra cycles</strong>!<br />
          • <strong>With CWF + Early Restart:</strong> Beat 0 delivers <code className="font-mono text-[0.88em]">+0x38</code> at <code className="font-mono text-[0.88em]">0.3125 ns</code> (~1.25 cyc) + 1 cycle Fill-Bypass MUX straight to PRF → wakes ALU <strong>13+ cycles sooner</strong> while Beats 1..7 finish writing L1D invisibly in the background!
        </p>
      </Layer>

      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Critical-Word-First Wrapping Beat Schedule + Fill-Bypass Early Restart Datapath">
          <svg viewBox="0 0 680 180" className="h-auto w-full" role="img" aria-label="Critical word first and early restart bypass">
            {/* Incoming wrapping beats */}
            <text x="16" y="22" fill="var(--color-accent)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Wrapping CWF Beats (Request for +0x38 / Beat 3):</text>
            {[
              ["Beat 0 (+0x30)", true, 16],
              ["Beat 1 (+0x00)", false, 128],
              ["Beat 2 (+0x10)", false, 240],
              ["Beat 3 (+0x20)", false, 352],
            ].map(([label, crit, x]) => (
              <g key={String(label)}>
                <rect
                  x={Number(x)}
                  y="32"
                  width="104"
                  height="30"
                  rx="4"
                  fill={crit ? "var(--color-accent)" : "var(--color-surface-2)"}
                  opacity={crit ? 0.28 : 1}
                  stroke={crit ? "var(--color-accent)" : "var(--color-border)"}
                  strokeWidth={crit ? 1.8 : 1}
                />
                <text x={Number(x) + 52} y="51" textAnchor="middle" fill={crit ? "var(--color-accent)" : "var(--color-fg)"} fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
                  {label}
                </text>
              </g>
            ))}

            {/* Per-beat ECC */}
            <rect x="478" y="32" width="186" height="30" rx="4" fill="var(--color-bg)" stroke="var(--color-trace-bl)" />
            <text x="571" y="51" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Per-Beat 64b SECDED Check</text>

            {/* Split from Beat 0 */}
            <path d="M68 62 V102 H200" fill="none" stroke="var(--color-good)" strokeWidth="2.2" />
            <rect x="200" y="84" width="236" height="38" rx="4" fill="var(--color-good)" opacity="0.18" stroke="var(--color-good)" strokeWidth="1.5" />
            <text x="318" y="101" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">EARLY RESTART: Fill-Bypass MUX</text>
            <text x="318" y="115" textAnchor="middle" fill="var(--color-fg)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Wakes Primary Load + ALU on Cycle T0!</text>

            <path d="M292 62 V146 H200" fill="none" stroke="var(--color-trace-bl)" strokeWidth="1.6" />
            <rect x="200" y="130" width="236" height="36" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
            <text x="318" y="146" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">LFB Assemble [511:0] → L1D Write</text>
            <text x="318" y="159" textAnchor="middle" fill="var(--color-muted)" fontSize="7.5" fontFamily="IBM Plex Mono, monospace">Commits cleanly after final beat (T0 + 3)</text>

            {/* PRF box */}
            <path d="M436 103 H486" stroke="var(--color-good)" strokeWidth="2" />
            <rect x="486" y="84" width="178" height="38" rx="4" fill="var(--color-bg)" stroke="var(--color-good)" />
            <text x="575" y="101" textAnchor="middle" fill="var(--color-good)" fontSize="9" fontFamily="IBM Plex Mono, monospace">PRF Write + Bypass Bus</text>
            <text x="575" y="115" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Saves 5–13 pointer cycles!</text>
          </svg>
        </DiagramFrame>
      </Layer>

      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Refill delivery and bus width optimizations"
          headers={["Optimization", "Latency Gain", "Wire / ECC Constraint", "Commercial Usage"]}
          rows={[
            ["Critical-Word-First (Wrapping)", "Saves 1–7 beat delays", "Memory controller + NoC beat-wrap order", "DDR4/5, LPDDR5, AXI/CHI"],
            ["Early Restart Fill-Bypass MUX", "Saves LFB + SRAM write/read (3–5 cyc)", "Requires per-beat ECC & SB merge check", "All flagship OoO L1Ds"],
            ["Full 512-bit L2→L1 Bus", "0 beat serialization at L2", "High wire routing count inside core tile", "Intel Golden Cove / Apple M-series"],
            ["Out-of-Order Beat Wakeup", "Wakes coalesced misses by DataID", "Extra sub-entry beat CAM comparator", "CHI / multi-flit NoC designs"],
          ]}
        />
      </Layer>

      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify per-beat ECC syndrome checks pass BEFORE Early Restart commits critical data into the architectural bypass/PRF.",
            "Confirm Store-merged bytes held in the LFB or Store Buffer override incoming Beat 0 bytes before waking younger coalesced loads.",
            "Test out-of-order multi-flit beat arrivals (DataID=10 before DataID=00) to guarantee exact beat-offset extraction.",
            "Confirm wrapping burst alignment across 8 B (DDR), 16 B, and 32 B (CHI DAT) channel widths.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}
