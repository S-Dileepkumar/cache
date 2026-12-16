import { Chapter, Checklist, DiagramFrame, Equation, Layer, Matrix } from "@/manual/ui";
import { RooflineLab } from "@/manual/RooflineLab";

export function Module9() {
  return (
    <>
      <header id="m9" className="scroll-mt-24 mt-14 mb-8 max-w-3xl">
        <p className="font-mono text-xs tracking-[0.16em] text-accent uppercase">
          Module 9 · Topics 71–73 · Unlocked Edition
        </p>
        <h2 className="mt-1 text-3xl font-semibold tracking-tight">
          Performance modeling, profiling &amp; compiler/OS co-design
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Microarchitectural hardware only reaches peak throughput when paired with disciplined analytical models (Roofline), silicon telemetry (PMU counters &amp; Top-Down stall attribution), and compiler/OS co-design (loop tiling, power-of-2 padding, huge pages, and NUMA placement).
        </p>
      </header>
      <Topic71 />
      <Topic72 />
      <RooflineLab />
      <Topic73 />
    </>
  );
}

function Topic71() {
  return (
    <Chapter
      id="t71"
      n={71}
      title="Roofline Model & Arithmetic Intensity"
      kicker="Relating FLOPs/byte (arithmetic intensity) to memory bandwidth ceilings, compute ceilings, hierarchical cache roofs, and ridge points."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          A common optimization mistake is tuning SIMD vector instructions on a kernel that is fundamentally starved for DRAM bytes—or buying higher-bandwidth HBM when the kernel is actually compute-bound! The <strong>Roofline Model</strong> turns hardware performance limits into a visual log-log envelope bounded by just two numbers: <strong>Peak Compute (<code className="font-mono text-[0.88em]">π</code>, FLOP/s)</strong> and <strong>Peak Memory Bandwidth (<code className="font-mono text-[0.88em]">β</code>, Bytes/s)</strong>, plotted against the kernel’s <strong>Arithmetic Intensity (<code className="font-mono text-[0.88em]">AI</code>, FLOPs/Byte)</strong>!
        </p>
      </Layer>

      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>The Two Regimes &amp; The Ridge Point:</strong><br />
          • <strong>Memory-Bound Slope (<code className="font-mono text-[0.88em]">AI &lt; AI_ridge</code>):</strong> Attainable performance rises linearly with intensity as <code className="font-mono text-[0.88em]">P = β × AI</code>. Vectorizing math units delivers <strong>0% speedup</strong> here unless you first shrink off-chip byte traffic (tiling, fusion, quantization) or increase <code className="font-mono text-[0.88em]">β</code>!<br />
          • <strong>Compute-Bound Ceiling (<code className="font-mono text-[0.88em]">AI ≥ AI_ridge</code>):</strong> Performance hits the flat hardware roof <code className="font-mono text-[0.88em]">π</code>. Now Tensor Cores / AVX-512 FMA pipelines are the bottleneck, and memory bandwidth optimization yields zero further gain.<br />
          • <strong>Ridge Point (<code className="font-mono text-[0.88em]">AI_ridge = π / β</code>):</strong> Tells you how many FLOPs every single fetched byte must execute to keep all ALUs fed! Over the last decade, <code className="font-mono text-[0.88em]">π</code> (Tensor Cores) scaled far faster than <code className="font-mono text-[0.88em]">β</code> (DRAM/HBM)—pushing modern AI accelerator ridge points from ~5 FLOP/B to <strong>200–300+ FLOP/B</strong>!
        </p>
        <p>
          <strong>Hierarchical Cache Rooflines (L1, L2, L3, HBM/DDR).</strong> Because <code className="font-mono text-[0.88em]">Bytes</code> can be measured at DRAM pins, L3, or L1D, a Hierarchical Roofline plots parallel diagonal bandwidth slopes for L1, L2, and DRAM! Cache tiling shifts a kernel <em>rightward</em> (raising DRAM AI by reusing bytes in L1/L2) until it breaks past the DRAM slope and climbs onto the L2/L1 roofs!
        </p>
      </Layer>

      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Operational Intensity Trap: Accounting for Write-Allocate Traffic &amp; Compression.</strong> Remember Topic 25! If a streaming store kernel omits non-temporal stores, a write-allocate L1/L2 reads every 64 B output line <em>from DRAM before overwriting it</em>—silently doubling <code className="font-mono text-[0.88em]">Bytes_DRAM</code> and halving effective <code className="font-mono text-[0.88em]">AI</code>! Always measure actual hardware DRAM CAS read+write bytes via PMU counters (<code className="font-mono text-[0.88em]">DRAM_BYTES</code>), not naive source-code arrays!
        </p>
      </Layer>

      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.71 — Roofline Bound &amp; Hardware Ridge Point"
          expr="P_attainable(AI) = min( π_peak ,  β_mem × AI )   |   AI_ridge = π_peak / β_mem"
          note="Any point below the min() envelope reveals unexploited ILP, bank conflicts, poor prefetching, or cache misses."
        />
        <p>
          <strong>Worked Accelerator &amp; Kernel Example (1,000 TFLOP/s BF16 Compute, 4 TB/s HBM3e):</strong><br />
          • <strong>Ridge Point:</strong> <code className="font-mono text-[0.88em]">1,000 × 10¹² / (4 × 10¹²) = 250 FLOPs/Byte</code>!<br />
          • <strong>Kernel A — Vector Add / LayerNorm (<code className="font-mono text-[0.88em]">AI = 0.25 FLOP/B</code>):</strong> Max attainable = <code className="font-mono text-[0.88em]">4 TB/s × 0.25 = 1.0 TFLOP/s</code> (<strong>0.1%</strong> of Tensor Core peak!). Kernel fusion into the preceding GEMM is mandatory.<br />
          • <strong>Kernel B — Tiled GEMM (<code className="font-mono text-[0.88em]">4096×4096</code>, <code className="font-mono text-[0.88em]">AI ≈ 1,365 FLOP/B &gt; 250</code>):</strong> Compute-bound cleanly at <strong>1,000 TFLOP/s</strong>!
        </p>
      </Layer>

      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Log-Log Roofline Model: Memory Bandwidth Slope, Ridge Point &amp; Compute Ceiling">
          <svg viewBox="0 0 640 190" className="h-auto w-full" role="img" aria-label="Roofline model log-log plot">
            {/* Axes */}
            <line x1="60" y1="154" x2="600" y2="154" stroke="var(--color-border)" strokeWidth="1.5" />
            <line x1="60" y1="20" x2="60" y2="154" stroke="var(--color-border)" strokeWidth="1.5" />
            <text x="330" y="178" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Arithmetic Intensity (FLOPs / Byte, Log Scale)</text>
            <text x="20" y="90" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace" transform="rotate(-90 20 90)">GFLOP/s</text>

            {/* Hierarchical L1/L2 faint roof */}
            <polyline fill="none" stroke="var(--color-trace-bl)" strokeWidth="1.5" strokeDasharray="4 3" points="65,110 210,36 580,36" />
            <text x="148" y="60" fill="var(--color-trace-bl)" fontSize="8" fontFamily="IBM Plex Mono, monospace">L2 / L1 Cache BW Roof</text>

            {/* Main DRAM Roofline */}
            <polyline fill="none" stroke="var(--color-accent)" strokeWidth="2.8" points="70,150 320,36 580,36" />
            <text x="455" y="28" textAnchor="middle" fill="var(--color-accent)" fontSize="9" fontWeight="600" fontFamily="IBM Plex Mono, monospace">Peak Compute Ceiling (π)</text>
            <text x="198" y="114" fill="var(--color-accent)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace" transform="rotate(-24 198 114)">DRAM BW Slope (β × AI)</text>

            {/* Ridge Point */}
            <line x1="320" y1="36" x2="320" y2="154" stroke="var(--color-good)" strokeDasharray="3 3" />
            <circle cx="320" cy="36" r="4.5" fill="var(--color-good)" />
            <text x="320" y="166" textAnchor="middle" fill="var(--color-good)" fontSize="8.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">Ridge (π/β)</text>

            {/* Plotted Kernels */}
            <circle cx="115" cy="130" r="4.5" fill="var(--color-bad)" />
            <text x="122" y="142" fill="var(--color-bad)" fontSize="8" fontFamily="IBM Plex Mono, monospace">SAXPY (0.17)</text>

            <circle cx="165" cy="116" r="4.5" fill="var(--color-bad)" />
            <text x="172" y="128" fill="var(--color-fg)" fontSize="8" fontFamily="IBM Plex Mono, monospace">SpMV (0.25)</text>

            <circle cx="245" cy="88" r="4.5" fill="var(--color-trace-bl)" />
            <text x="252" y="96" fill="var(--color-trace-bl)" fontSize="8" fontFamily="IBM Plex Mono, monospace">3D Stencil (1.5)</text>

            <circle cx="470" cy="44" r="5" fill="var(--color-good)" />
            <text x="470" y="60" textAnchor="middle" fill="var(--color-good)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Tiled GEMM (Compute-Bound)</text>
          </svg>
        </DiagramFrame>

        <DiagramFrame title="How Optimization Shifts Kernels Inside the Roofline Envelope">
          <svg viewBox="0 0 640 100" className="h-auto w-full" role="img" aria-label="Kernel optimization paths on the roofline">
            {[
              { title: "1. Cache Tiling / Fusion", desc: "Moves RIGHT (Higher DRAM AI)", col: "var(--color-good)", x: 18 },
              { title: "2. SIMD / Tensor / FMA", desc: "Moves UP (Closer to π Roof)", col: "var(--color-trace-bl)", x: 224 },
              { title: "3. NUMA / Stream Prefetch", desc: "Moves UP to β Slope Ceiling", col: "var(--color-accent)", x: 430 },
            ].map((b) => (
              <g key={b.title}>
                <rect x={b.x} y="16" width="192" height="66" rx="4" fill="var(--color-surface-2)" stroke={b.col} />
                <text x={b.x + 96} y="40" textAnchor="middle" fill={b.col} fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">{b.title}</text>
                <text x={b.x + 96} y="62" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">{b.desc}</text>
              </g>
            ))}
          </svg>
        </DiagramFrame>
      </Layer>

      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Diagnostic actions by Roofline position"
          headers={["Kernel Position", "Primary Bottleneck", "Winning Optimization", "Useless Optimization"]}
          rows={[
            ["On DRAM Slope (Left of Ridge)", "Off-chip memory bandwidth (β)", "Operator fusion, FP8/INT8, L2 tiling", "Unrolling math or adding more cores"],
            ["Under DRAM Slope (Gap)", "Latency / poor MLP / bank conflicts", "Prefetching, huge pages, MSHR overlap", "Switching to AVX-512 width"],
            ["Under Compute Roof (Right)", "ALU latency / low occupancy", "ILP unrolling, Tensor Core / FMA pipe", "Increasing DRAM channels or HBM stack"],
            ["At Peak Compute Roof", "Hardware FLOP limit (π)", "Algorithmic FLOP reduction (FlashAttn/FFT)", "Micro-tuning loop prefetch distance"],
          ]}
        />
      </Layer>

      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Measure empirical DRAM bytes from hardware IMC/PMU counters (capturing prefetch & write-allocate overhead) rather than theoretical array sizes.",
            "Compare kernel AI against the target chip’s actual BF16/FP32/FP64 ridge point before selecting compute vs. memory optimizations.",
            "Inspect L1, L2, and DRAM hierarchical rooflines separately to spot cache-thrashing kernels disguised below the DRAM line.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic72() {
  return (
    <Chapter
      id="t72"
      n={72}
      title="Hardware Performance Counters & PMU Events"
      kicker="Using MPKI (misses per kilo-instruction), LLC/TLB miss rates, and Top-Down memory-bound stall cycles to pinpoint silicon bottlenecks."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Blindly reading raw cache hit percentages (<code className="font-mono text-[0.88em]">"96% L1 hit rate!"</code>) deceives engineers constantly—if a tight loop executes 400 memory ops per 1,000 instructions, a 4% miss rate is <strong>16 misses per kilo-instruction (MPKI)</strong>, stalling the ROB half the time! Hardware <strong>Performance Monitoring Units (PMUs)</strong> expose exact cycle-level attribution via <strong>Top-Down Microarchitecture Analysis (TMA)</strong>, separating harmless overlapping misses from genuine retirement-blocking memory stalls!
        </p>
      </Layer>

      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Why MPKI Beats Raw Miss Rate &amp; How TMA Attributes Stalls:</strong><br />
          • <strong>MPKI (<code className="font-mono text-[0.88em]">1000 × Misses / Instructions_Retired</code>):</strong> Normalizes cache misses against useful instruction work regardless of instruction mix! Typically, <code className="font-mono text-[0.88em]">LLC MPKI &gt; 5</code> signals severe off-chip DRAM latency/bandwidth saturation, while <code className="font-mono text-[0.88em]">dTLB Walk Cycles &gt; 10%</code> points directly to huge-page exhaustion.<br />
          • <strong>Top-Down Microarchitecture Analysis (TMA Level 1 → Level 3):</strong> Every cycle issues up to <code className="font-mono text-[0.88em]">W_pipeline</code> (e.g., 6 or 8) µop slots categorized into four mutually exclusive buckets: <strong>Retiring</strong>, <strong>Bad Speculation</strong>, <strong>Frontend Bound</strong>, and <strong>Backend Bound</strong>. Inside Backend Bound, PMU counters check whether the ROB head is stalled waiting on an outstanding load (<code className="font-mono text-[0.88em]">Cycle_Activity.Stalls_Mem_Any</code>) and split it by hierarchy level: <strong>L1 Bound</strong> (store forwarding blocks / 4K aliasing), <strong>L2/L3 Bound</strong> (contested locks / shared lines), <strong>DRAM Bound</strong> (latency vs. SQ-full bandwidth), and <strong>Store Bound</strong> (full Store Buffer)!
        </p>
      </Layer>

      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Skid, PEBS/IBS Precise Sampling &amp; Speculative Over-Counting.</strong> Standard interrupt-based PMU sampling suffers <em>skid</em>—attributing a cache miss to an instruction 10–30 cycles <em>after</em> the offending load! Hardware precise sampling (<strong>Intel PEBS / AMD IBS / ARM SPE</strong>) tags a single micro-op at dispatch and snapshots its exact <code className="font-mono text-[0.88em]">VA</code>, <code className="font-mono text-[0.88em]">PA</code>, data source (<code className="font-mono text-[0.88em]">L1/L2/L3/Local DRAM/Remote NUMA</code>), and cycle latency cleanly—letting tools pinpoint the exact pointer-chase line causing false sharing (<code className="font-mono text-[0.88em]">HITM</code>) or DRAM latency!
        </p>
      </Layer>

      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.72 — MPKI &amp; Memory-Stall CPI Contribution"
          expr="MPKI = (Misses / Inst_Retired) × 1000   |   CPI_mem ≈ (LLC_MPKI / 1000) × (T_miss_effective / MLP)"
          note="Hardware MLP (MSHR concurrency) shrinks effective miss penalty; serialized pointer chains have MLP = 1!"
        />
        <p>
          <strong>Worked TMA Bottleneck Diagnosis Example (3.5 GHz Server Core):</strong><br />
          • Suppose a graph-traversal binary reports <code className="font-mono text-[0.88em]">L3 Hit Rate = 80%</code> (looks fine!), yet <code className="font-mono text-[0.88em]">IPC = 0.35</code> (CPI = 2.86).<br />
          • Checking PMU events reveals <code className="font-mono text-[0.88em]">LLC MPKI = 18</code>, <code className="font-mono text-[0.88em]">MLP_avg = 1.2</code> (pointer chase!), and <code className="font-mono text-[0.88em]">Stalls_L3_Miss = 72%</code> of cycles.<br />
          • Expected DRAM stall CPI = <code className="font-mono text-[0.88em]">(18 / 1000) × (280 cyc / 1.2) = 4.2</code> (partially overlapped with compute)—proving the workload is 100% <strong>DRAM Latency Bound</strong>, not compute-bound! Software prefetching + batching raises MLP from 1.2 → 6, cutting CPI by &gt;3×!
        </p>
      </Layer>

      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Top-Down Microarchitecture Analysis (TMA) Memory-Bound Attribution Tree">
          <svg viewBox="0 0 640 165" className="h-auto w-full" role="img" aria-label="Top-Down Microarchitecture Analysis hierarchy">
            <rect x="210" y="12" width="220" height="28" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="320" y="30" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">Pipeline Issue Slots (100%)</text>

            {/* Level 1 */}
            {[
              { lbl: "Retiring", x: 18, col: "var(--color-good)" },
              { lbl: "Bad Speculation", x: 170, col: "var(--color-muted)" },
              { lbl: "Frontend Bound", x: 322, col: "var(--color-muted)" },
              { lbl: "Backend Bound", x: 474, col: "var(--color-bad)" },
            ].map((b) => (
              <g key={b.lbl}>
                <line x1="320" y1="40" x2={b.x + 74} y2="58" stroke="var(--color-border)" />
                <rect x={b.x} y="58" width="148" height="28" rx="4" fill="var(--color-surface-2)" stroke={b.col} />
                <text x={b.x + 74} y="76" textAnchor="middle" fill={b.col} fontSize="9" fontWeight="600" fontFamily="IBM Plex Mono, monospace">{b.lbl}</text>
              </g>
            ))}

            {/* Backend -> Memory Bound */}
            <line x1="548" y1="86" x2="320" y2="108" stroke="var(--color-bad)" strokeWidth="1.5" />
            {[
              { lbl: "L1 Bound", sub: "4K Alias / DTLB", x: 18, col: "var(--color-trace-bl)" },
              { lbl: "L3 Bound", sub: "HITM False Share", x: 170, col: "var(--color-accent)" },
              { lbl: "DRAM Bound", sub: "Mem Lat / BW", x: 322, col: "var(--color-bad)" },
              { lbl: "Store Bound", sub: "SB Full / Flush", x: 474, col: "var(--color-trace-blb)" },
            ].map((leaf) => (
              <g key={leaf.lbl}>
                <rect x={leaf.x} y="108" width="148" height="44" rx="4" fill="var(--color-surface-2)" stroke={leaf.col} />
                <text x={leaf.x + 74} y="126" textAnchor="middle" fill={leaf.col} fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">{leaf.lbl}</text>
                <text x={leaf.x + 74} y="142" textAnchor="middle" fill="var(--color-fg)" fontSize="8" fontFamily="IBM Plex Mono, monospace">{leaf.sub}</text>
              </g>
            ))}
          </svg>
        </DiagramFrame>

        <DiagramFrame title="PMU Telemetry Diagnostic Thresholds (CPU Core &amp; Uncore)">
          <svg viewBox="0 0 640 105" className="h-auto w-full" role="img" aria-label="PMU diagnostic signal thresholds">
            {[
              { metric: "L1D MPKI > 40", fix: "Tile / Unroll Struct AoS->SoA", col: "var(--color-trace-bl)", x: 16 },
              { metric: "LLC MPKI > 5–10", fix: "L3 Blocking / Prefetch / NUMA", col: "var(--color-accent)", x: 174 },
              { metric: "HITM Snoop Spike", fix: "Pad 64B False Sharing Locks", col: "var(--color-bad)", x: 332 },
              { metric: "PTW Cycles > 10%", fix: "Enable 2MB Huge Pages", col: "var(--color-good)", x: 490 },
            ].map((p) => (
              <g key={p.metric}>
                <rect x={p.x} y="14" width="134" height="74" rx="4" fill="var(--color-surface-2)" stroke={p.col} />
                <text x={p.x + 67} y="38" textAnchor="middle" fill={p.col} fontSize="9" fontWeight="600" fontFamily="IBM Plex Mono, monospace">{p.metric}</text>
                <text x={p.x + 67} y="62" textAnchor="middle" fill="var(--color-fg)" fontSize="8" fontFamily="IBM Plex Mono, monospace">{p.fix}</text>
              </g>
            ))}
          </svg>
        </DiagramFrame>
      </Layer>

      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="PMU profiling modes &amp; diagnostic fidelity"
          headers={["Profiling Method", "Hardware Mechanism", "Overhead", "Best Diagnostic Target"]}
          rows={[
            ["Counting (perf stat)", "Fixed + programmable event counters", "&lt;0.5%", "TMA breakdown, MPKI, DRAM BW saturation"],
            ["Statistical Sampling", "Counter overflow PMI interrupt", "1–3%", "Hot function PC attribution (suffers skid)"],
            ["PEBS / IBS / SPE", "Hardware-tagged µop snapshot", "1–4%", "Exact load VA/PA, HITM false sharing, latency"],
            ["Uncore IMC Counters", "Memory controller CAS Rd/Wr", "~0%", "True package DRAM BW, row-hit rate, Roofline β"],
          ]}
        />
      </Layer>

      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Prefer MPKI and TMA Stall cycles over raw cache hit percentage when evaluating memory-bound regressions.",
            "Enable PEBS/IBS/SPE data-address sampling whenever L3 HITM counts spike to isolate false-shared cachelines.",
            "Exclude speculative mispredicted-path counter inflation by checking retired-only or TMA-gated stall events.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic73() {
  return (
    <Chapter
      id="t73"
      n={73}
      title="Compiler & OS Memory Optimizations"
      kicker="Loop tiling and cache blocking, array padding against set conflicts, huge pages vs. fragmentation, and NUMA-aware first-touch allocation."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Even the finest out-of-order core with 16-way caches and 12-channel DDR5 crawls at a fraction of peak performance if software feeds it hostile address patterns: traversing 2D matrices along power-of-2 column strides that hammer a single cache set, thrashing a 4 KB-paged TLB across a 64 GB hash table, or allocating worker memory on the wrong CPU socket! Compiler transformations and OS memory policies co-design address layout so hardware caches, TLBs, and NUMA interconnects hit their theoretical curves!
        </p>
      </Layer>

      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>1. Loop Tiling (Cache Blocking) &amp; Array Padding:</strong><br />
          • <strong>Hierarchical Blocking:</strong> Splits large loops (<code className="font-mono text-[0.88em]">N = 4096</code>) into nested micro-tiles sized so active <code className="font-mono text-[0.88em]">A, B, C</code> blocks fit cleanly inside <strong>Registers → L1D (32–48 KB) → L2 (1–2 MB) → L3</strong> simultaneously—maximizing temporal reuse!<br />
          • <strong>Power-of-2 Array Padding:</strong> Suppose an image or FFT grid has row stride <code className="font-mono text-[0.88em]">4096 B</code> (exactly 2¹²!). Accessing column <code className="font-mono text-[0.88em]">row[0..15][j]</code> maps all 16 rows to the <em>exact same L1D Set</em>—thrashing an 8-way cache into 100% conflict misses! Adding <code className="font-mono text-[0.88em]">+64 B</code> (1 cache line) of padding shifts each row by +1 set, restoring full multi-set spatial spread!
        </p>
        <p>
          <strong>2. Huge Pages (2 MB / 1 GB) vs. Fragmentation &amp; Bloat:</strong><br />
          Mapping large heaps with <strong>2 MB Transparent Huge Pages (THP)</strong> or explicit <code className="font-mono text-[0.88em]">hugetlbfs</code> multiplies STLB reach by <strong>512×</strong> and eliminates leaf page-table walks. However, indiscriminate THP causes memory bloat on sparse structs, lock contention during <code className="font-mono text-[0.88em]">khugepaged</code> compaction, and Copy-on-Write (<code className="font-mono text-[0.88em]">fork()</code>) 2 MB page copies instead of 4 KB!
        </p>
        <p>
          <strong>3. NUMA First-Touch &amp; Interleaving:</strong><br />
          Linux allocates physical page frames lazily on the <em>first page fault</em>—placing them in the DDR5 controller of whichever CPU socket first writes the page (<strong>First-Touch Policy</strong>)! If Thread 0 initializes a 64 GB array serially before spawning OpenMP workers across 4 NUMA sockets, 75% of worker accesses cross slow UPI/Infinity Fabric inter-socket links! Parallelizing initialization (so each worker first-touches its own partition) or using <code className="font-mono text-[0.88em]">numactl --interleave=all</code> for shared read-only tables cures cross-socket congestion.
        </p>
      </Layer>

      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>4K-Aliasing in Store-to-Load Forwarding &amp; Prefetch Page-Boundary Stops.</strong> On x86 cores, store-to-load disambiguation often compares only low 12 bits <code className="font-mono text-[0.88em]">VA[11:0]</code> speculatively! If an unrolled loop reads <code className="font-mono text-[0.88em]">B[i]</code> right after storing <code className="font-mono text-[0.88em]">A[i]</code> where <code className="font-mono text-[0.88em]">(addr(B) - addr(A)) % 4096 == 0</code>, hardware triggers a 5-cycle <em>4K-aliasing replay stall</em>! Shifting stack/heap buffers by 64–256 bytes eliminates false forwarding stalls immediately.
        </p>
      </Layer>

      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.73 — Conflict-Free Tile Budget &amp; Stride Set Collisions"
          expr="∑ Footprints_tile ≤ α · Cap_cache   (α ≈ 0.65–0.75)   |   Set(addr) = (addr / LineSize) mod S_sets"
          note="Reserving 25–35% slack prevents self-interference and stack/prefetch evictions inside set-associative L1D."
        />
        <p>
          <strong>Worked Power-of-2 Stride Padding Example (32 KB, 8-Way, 64 B Line L1D = 64 Sets):</strong><br />
          • Set wrap period = <code className="font-mono text-[0.88em]">64 sets × 64 B = 4,096 B</code>! A column traversal across 12 rows separated by <code className="font-mono text-[0.88em]">4,096 B</code> hits <strong>Set 0 twelve times</strong>—overflowing 8 ways and causing <strong>100% miss thrashing</strong> even though only 768 bytes out of 32 KB are active!<br />
          • Padding row width to <code className="font-mono text-[0.88em]">4,096 + 64 = 4,160 B</code> spreads rows cleanly across Sets <code className="font-mono text-[0.88em]">0, 1, 2, ..., 11</code> → <strong>0% conflict misses!</strong>
        </p>
      </Layer>

      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Power-of-2 Stride Conflict Thrash vs. +64 B Array Padding &amp; 3-Level Loop Tiling">
          <svg viewBox="0 0 640 155" className="h-auto w-full" role="img" aria-label="Array padding resolving power-of-2 cache set conflicts">
            {/* Left: Unpadded Thrash */}
            <rect x="16" y="16" width="292" height="124" rx="5" fill="var(--color-surface-2)" stroke="var(--color-bad)" />
            <text x="162" y="34" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">Stride = 4,096 B (Unpadded)</text>
            <text x="162" y="54" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Row 0..11 all hash to Set 0!</text>
            {[0, 1, 2, 3].map((s) => (
              <g key={s}>
                <rect x={44 + s * 60} y="68" width="48" height="36" rx="3" fill={s === 0 ? "var(--color-bad)" : "var(--color-bg)"} fillOpacity={s === 0 ? 0.35 : 1} stroke={s === 0 ? "var(--color-bad)" : "var(--color-border)"} />
                <text x={68 + s * 60} y="90" textAnchor="middle" fill={s === 0 ? "var(--color-bad)" : "var(--color-muted)"} fontSize="8.5" fontFamily="IBM Plex Mono, monospace">{s === 0 ? "THRASH" : `Set ${s}`}</text>
              </g>
            ))}
            <text x="162" y="124" textAnchor="middle" fill="var(--color-bad)" fontSize="8" fontFamily="IBM Plex Mono, monospace">8 Ways Overflow → 100% Conflict Misses</text>

            {/* Right: Padded + Tiled */}
            <rect x="332" y="16" width="292" height="124" rx="5" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="478" y="34" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">Stride = 4,096 + 64 B (Padded)</text>
            <text x="478" y="54" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Each Row Shifts +1 Cache Set</text>
            {[0, 1, 2, 3].map((s) => (
              <g key={s}>
                <rect x={360 + s * 60} y="68" width="48" height="36" rx="3" fill="var(--color-good)" fillOpacity="0.2" stroke="var(--color-good)" />
                <text x={384 + s * 60} y="90" textAnchor="middle" fill="var(--color-good)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Set {s}</text>
              </g>
            ))}
            <text x="478" y="124" textAnchor="middle" fill="var(--color-good)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Full 64-Set Utilization → 0% Conflict</text>
          </svg>
        </DiagramFrame>

        <DiagramFrame title="NUMA First-Touch Placement: Cross-Socket Congestion vs. Local-Socket Partitioning">
          <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="NUMA first touch local allocation vs remote cross-socket hop">
            <rect x="18" y="16" width="288" height="88" rx="4" fill="var(--color-surface-2)" stroke="var(--color-bad)" />
            <text x="162" y="36" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">Serial Init (Single-Thread Trap)</text>
            <text x="162" y="56" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">100% Pages Land on Socket 0 DDR</text>
            <text x="162" y="76" textAnchor="middle" fill="var(--color-bad)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Socket 1 Workers Pay Remote UPI Hop!</text>

            <rect x="334" y="16" width="288" height="88" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="478" y="36" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">Parallel First-Touch / MPOL_LOCAL</text>
            <text x="478" y="56" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Each Socket Touches Its Own Shard</text>
            <text x="478" y="76" textAnchor="middle" fill="var(--color-good)" fontSize="8" fontFamily="IBM Plex Mono, monospace">2× Aggregate Socket Bandwidth Unlocked!</text>
          </svg>
        </DiagramFrame>
      </Layer>

      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Compiler &amp; OS memory co-design levers"
          headers={["Optimization", "Target Bottleneck", "Speedup Lever", "Caveat / Watch-out"]}
          rows={[
            ["Loop Tiling (Blocking)", "L1/L2/L3 capacity misses", "Reuses tiles before eviction", "Tile over ~75% cache size to leave headroom"],
            ["Array / Struct Padding", "Power-of-2 set conflicts &amp; 4K alias", "Spreads indices across all sets", "Slightly higher memory footprint (+1–4%)"],
            ["2 MB / 1 GB Huge Pages", "dTLB / STLB miss walks", "512×–262,144× TLB reach", "Fragmentation &amp; heavy fork() CoW penalties"],
            ["Parallel First-Touch NUMA", "Cross-socket UPI/IF bandwidth", "Local DRAM latency &amp; N× BW", "Useless if single thread zeros buffer first"],
          ]}
        />
      </Layer>

      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Audit 2D/3D tensor row strides for exact powers of two >= 4 KB and insert +64 B skew padding where conflict thrashing appears.",
            "Ensure parallel worker arrays are initialized (first-touched) by the worker threads or pinned with explicit NUMA mbind/interleave policies.",
            "Benchmark 2 MB huge pages via madvise(MADV_HUGEPAGE) on large random-access heaps while monitoring memory RSS fragmentation.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}
