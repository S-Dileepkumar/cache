export type Topic = {
  n: number;
  title: string;
  blurb: string;
  anchor: string;
};

export type Module = {
  id: string;
  n: number;
  title: string;
  gated?: boolean;
  topics: Topic[];
};

const t = (n: number, title: string, blurb: string): Topic => ({
  n,
  title,
  blurb,
  anchor: `t${String(n).padStart(2, "0")}`,
});

export const FOUNDATION_TOPIC_COUNT = 62;

export const modules: Module[] = [
  {
    id: "m1",
    n: 1,
    title: "Memory Fundamentals",
    topics: [
      t(1, "Memory hierarchy", "Registers, L1–L3, HBM, DDR, CXL, NVMe — latency, bandwidth, energy, cost."),
      t(2, "SRAM and DRAM architecture", "6T CMOS cell versus 1T1C trench/stack, leakage, tREFI, destructive read."),
      t(3, "SRAM read and write operations", "Precharge, cell ratio, pull-up ratio, sense-amp differential."),
      t(4, "Memory organization", "Depth, width, banks, ports, mats, decoders, column mux, 1R1W vs 2R1W."),
      t(5, "Memory latency and bandwidth", "Access vs cycle time, Little’s law, DDR tRCD/tCAS/tRP/tRAS."),
      t(6, "Temporal and spatial locality", "Working sets, tiling, stride-1 vs stride-N, hardware vs compiler."),
      t(7, "Need for cache memory", "The memory wall, frequency divergence, CV²f of off-chip capacitance."),
    ],
  },
  {
    id: "m2",
    n: 2,
    title: "Cache Fundamentals",
    topics: [
      t(8, "Cache architecture", "Control vs data path, tag RAM, data RAM, status, way-select."),
      t(9, "Cache line, block, word and byte", "Spatial granularity, fragmentation, critical word."),
      t(10, "Tag RAM and Data RAM", "Macro aspect ratio, parallel vs phased lookup."),
      t(11, "Valid bit and dirty bit", "Cold start, flash clear, coherence, write-back."),
      t(12, "Tag, index and offset", "Bit-slice of byte, block, set index, and tag."),
      t(13, "Cache size and address calculations", "Data bits vs tag, valid, dirty, ECC, LRU overhead."),
      t(14, "Direct-mapped cache", "1-way index, zero way-mux, conflict thrash."),
      t(15, "Fully associative cache", "CAM matchlines, search power, TLB and victim caches."),
      t(16, "Set-associative cache", "N-way comparators and hit-rate diminishing returns."),
      t(17, "Cache sets, ways and associativity", "Way prediction, halting, pseudo- and skew-associative."),
    ],
  },
  {
    id: "m3",
    n: 3,
    title: "Cache Operations and Policies",
    topics: [
      t(18, "Cache lookup and tag comparison", "Decode, XOR trees, one-hot hit, data mux."),
      t(19, "Cache hit and miss", "Hit path cycles, speculative wake-up, miss signaling."),
      t(20, "Cache line allocation and refill", "Line-fill buffers, burst order, refill hazards."),
      t(21, "Cache eviction and victim selection", "Clean drop vs dirty writeback, victim buffers."),
      t(22, "Compulsory, capacity and conflict misses", "Hill’s 3Cs plus coherence misses."),
      t(23, "Replacement policies", "FIFO, true LRU, tree-PLRU, random, SRRIP."),
      t(24, "Write-through and write-back", "Bus saturation, write buffers, resilience, power."),
      t(25, "Write-allocate and no-write-allocate", "Fetch-on-write vs write-around, streaming stores."),
      t(26, "Cache cleaning, flushing and invalidation", "Clean, invalidate, PoU/PoC, CLFLUSH/CLWB/WBINVD."),
      t(27, "Hit rate, miss rate and miss penalty", "Local, global, solo rates and MPKI."),
      t(28, "Average Memory Access Time", "Recursive AMAT and MLP overlap."),
    ],
  },
  {
    id: "m4",
    n: 4,
    title: "Cache Microarchitecture",
    topics: [
      t(29, "Instruction cache and data cache", "Split L1, wide fetch, predecode, SMC snoop."),
      t(30, "Unified and split cache", "L1 bandwidth isolation vs L2/L3 capacity sharing."),
      t(31, "Cache controller architecture", "Arbitration FSMs, hazard CAMs, snoop response."),
      t(32, "Cache lookup pipeline", "Address, tag read, compare, way-select, data."),
      t(33, "CPU pipeline and cache interaction", "Load-use, replay, LSQ coupling."),
      t(34, "Cache stalls and pipeline hazards", "Port conflicts, bank conflicts, memory disambiguation."),
      t(35, "Fill buffers and write buffers", "LFB, write combining, store-to-load forwarding."),
      t(36, "Cache banking and multiport access", "True multiport vs banks vs double-pump."),
      t(37, "Cache arbitration", "Snoop, demand, drain, prefetch priority."),
      t(38, "Cache prefetching", "Stride, stream, spatial/temporal, software PREFETCH."),
      t(39, "Cacheable and non-cacheable memory", "MMIO, WC, WT, WB, MTRR/PAT, MAIR."),
      t(40, "Cache parity and SECDED ECC", "Tag parity, Hsiao data ECC, scrubbing."),
      t(41, "Cache scrambling and security", "Prime+Probe, Flush+Reload, Spectre, CAT."),
    ],
  },
  {
    id: "m5",
    n: 5,
    title: "Advanced Cache Architecture",
    topics: [
      t(42, "L1, L2 and L3 caches", "Private vs shared, NUCA, slice hashing."),
      t(43, "Inclusive, exclusive and non-inclusive", "Back-invalidate, victims, Intel vs AMD."),
      t(44, "Blocking and non-blocking caches", "Lockup-free miss decoupling."),
      t(45, "Miss Status Holding Registers", "Primary vs secondary miss, MSHR full stalls."),
      t(46, "Hit-under-miss and miss-under-miss", "Memory-level parallelism and the ROB."),
      t(47, "Critical-word-first and early restart", "Sub-block order, bypass to the register file."),
      t(48, "Store buffers and write combining", "Speculative buffering, commit drain, coalescing."),
      t(49, "Cache coherence and memory consistency", "SWMR coherence vs multi-address consistency."),
      t(50, "MSI, MESI, MOSI and MOESI", "State tables, silent upgrade, Owned, RFO."),
      t(51, "Snooping and directory-based coherence", "Broadcast limits, sparse directories, snoop filters."),
      t(52, "False sharing", "64 B ping-pong and alignment padding."),
      t(53, "Coherence interconnects", "ACE, CHI, TileLink."),
      t(54, "Atomic operations and coherence", "LL/SC vs near/far atomics."),
    ],
  },
  {
    id: "m6",
    n: 6,
    title: "Virtual Memory and Cache Interaction",
    topics: [
      t(55, "Physical and virtual addresses", "Page offset invariance, privilege rings."),
      t(56, "Memory Management Unit", "Radix page tables, PTEs, walkers, huge pages."),
      t(57, "Translation Lookaside Buffer", "iTLB, dTLB, STLB, ASID/PCID, shootdown."),
      t(58, "PIPT caches", "Physically indexed, physically tagged."),
      t(59, "VIPT caches", "Parallel TLB and index; way size ≤ page size."),
      t(60, "VIVT caches", "Virtually indexed and tagged; flush and alias hazards."),
      t(61, "Cache aliasing", "Synonyms, homonyms, page coloring."),
      t(62, "Memory ordering and barriers", "SC, TSO, weak order, DMB/DSB/ISB, MFENCE, acquire/release."),
    ],
  },
  {
    id: "m7",
    n: 7,
    title: "Modern Memory Fabrics, Packaging & Accelerator Memory",
    gated: true,
    topics: [
      t(63, "High-Bandwidth Memory (HBM) & 2.5D/3D Packaging", "Stacked DRAM dies, TSVs, base logic dies, silicon interposers, HBM2e/3/3e/4."),
      t(64, "Compute Express Link (CXL) & Disaggregated Memory", "CXL.cache, CXL.mem, CXL.io protocols, expansion, CXL 3.x pooling and sharing."),
      t(65, "Chiplet Interconnects & Memory Semantics", "UCIe die-to-die physical/logical links carrying coherent memory semantics."),
      t(66, "Scratchpad Memories, SPM vs. Cache & Near/In-Memory Compute", "Software-managed SRAM, GPU SMEM, CIM/PIM reducing data movement."),
    ],
  },
  {
    id: "m8",
    n: 8,
    title: "Microarchitectural Security & Reliability",
    gated: true,
    topics: [
      t(67, "Cache Timing Side Channels", "Flush+Reload, Prime+Probe, Flush+Flush, and Evict+Reload leak mechanics."),
      t(68, "Speculative Execution & Transient Leaks", "Speculative loads, L1D fill buffers, and store buffers in Spectre/Meltdown."),
      t(69, "Hardware Mitigations & Partitioning", "Intel CAT way partitioning, index/tag randomization, flush trade-offs, MTE."),
      t(70, "RAS (Reliability, Availability, Serviceability) in Caches", "Patrol scrubbing, error containment, poison bits, and SDC protection."),
    ],
  },
  {
    id: "m9",
    n: 9,
    title: "Performance Modeling, Profiling & Compiler/OS Co-Design",
    gated: true,
    topics: [
      t(71, "Roofline Model & Arithmetic Intensity", "FLOPs/byte intensity, memory vs compute ceilings, and ridge points."),
      t(72, "Hardware Performance Counters & PMU Events", "MPKI, LLC/TLB miss rates, and memory-bound stall diagnostics."),
      t(73, "Compiler & OS Memory Optimizations", "Loop tiling/blocking, array padding, huge pages, and NUMA-aware allocation."),
    ],
  },
];

export const foundationTopics: Topic[] = modules
  .filter((m) => !m.gated)
  .flatMap((m) => m.topics);

export const allTopics: Topic[] = modules.flatMap((m) => m.topics);

export function moduleOf(n: number): Module {
  const found = modules.find((m) => m.topics.some((topic) => topic.n === n));
  if (!found) throw new Error(`topic ${n} missing`);
  return found;
}
