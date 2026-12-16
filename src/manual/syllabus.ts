export type Topic = {
  n: number;
  title: string;
  blurb: string;
  anchor: string;
  prereqs: number[];
  leadsTo: number[];
  labId?: string;
};

export type Module = {
  id: string;
  n: number;
  title: string;
  gated?: boolean;
  topics: Topic[];
};

const t = (
  n: number,
  title: string,
  blurb: string,
  prereqs: number[],
  leadsTo: number[],
  labId?: string,
): Topic => ({
  n,
  title,
  blurb,
  anchor: `t${String(n).padStart(2, "0")}`,
  prereqs,
  leadsTo,
  ...(labId ? { labId } : {}),
});

export const FOUNDATION_TOPIC_COUNT = 62;

export const LAB_DIRECTORY: Record<string, { title: string; topicNum: number; gated?: boolean }> = {
  "lab-sram": { title: "Lab 1: 6T SRAM Cell", topicNum: 3 },
  "lab-slicer": { title: "Lab 2: Tag & Index Slicer", topicNum: 16 },
  "lab-policy": { title: "Lab 3: Replacement & Write", topicNum: 25 },
  "lab-mshr": { title: "Lab 4: MSHR & Store Buffer", topicNum: 35 },
  "lab-coherence": { title: "Lab 5a: MOESI / SWMR", topicNum: 50 },
  "lab-snoop-dir": { title: "Lab 5b: Snoop vs Directory", topicNum: 51 },
  "lab-false-sharing": { title: "Lab 5c: False Sharing", topicNum: 52 },
  "lab-flit-atomic": { title: "Lab 5d: Flits & Atomics", topicNum: 54 },
  "lab-vipt": { title: "Lab 6: VIPT Aliasing", topicNum: 59 },
  "lab-litmus": { title: "Lab 7: Consistency Litmus", topicNum: 62 },
  "lab-security": { title: "Lab 8: Side-Channel & CAT", topicNum: 69, gated: true },
  "lab-roofline": { title: "Lab 9: Roofline & PMU", topicNum: 72, gated: true },
};

export const modules: Module[] = [
  {
    id: "m1",
    n: 1,
    title: "Memory Fundamentals",
    topics: [
      t(1, "Memory hierarchy", "Registers, L1–L3, HBM, DDR, CXL, NVMe — latency, bandwidth, energy, cost.", [], [2, 6, 7]),
      t(2, "SRAM and DRAM architecture", "6T CMOS cell versus 1T1C trench/stack, leakage, tREFI, destructive read.", [1], [3, 4, 5]),
      t(3, "SRAM read and write operations", "Precharge, cell ratio, pull-up ratio, sense-amp differential.", [2], [10, 40], "lab-sram"),
      t(4, "Memory organization", "Depth, width, banks, ports, mats, decoders, column mux, 1R1W vs 2R1W.", [2], [10, 36, 63]),
      t(5, "Memory latency and bandwidth", "Access vs cycle time, Little’s law, DDR tRCD/tCAS/tRP/tRAS.", [2, 4], [28, 45, 71]),
      t(6, "Temporal and spatial locality", "Working sets, tiling, stride-1 vs stride-N, hardware vs compiler.", [1], [7, 9, 22, 73]),
      t(7, "Need for cache memory", "The memory wall, frequency divergence, CV²f of off-chip capacitance.", [1, 6], [8, 28, 71]),
    ],
  },
  {
    id: "m2",
    n: 2,
    title: "Cache Fundamentals",
    topics: [
      t(8, "Cache architecture", "Control vs data path, tag RAM, data RAM, status, way-select.", [7], [9, 10, 11]),
      t(9, "Cache line, block, word and byte", "Spatial granularity, fragmentation, critical word.", [6, 8], [12, 47, 52]),
      t(10, "Tag RAM and Data RAM", "Macro aspect ratio, parallel vs phased lookup.", [3, 4, 8], [13, 18, 32]),
      t(11, "Valid bit and dirty bit", "Cold start, flash clear, coherence, write-back.", [8], [21, 24, 50]),
      t(12, "Tag, index and offset", "Bit-slice of byte, block, set index, and tag.", [9], [13, 14, 58, 59]),
      t(13, "Cache size and address calculations", "Data bits vs tag, valid, dirty, ECC, LRU overhead.", [10, 12], [16, 40]),
      t(14, "Direct-mapped cache", "1-way index, zero way-mux, conflict thrash.", [12], [15, 16, 22]),
      t(15, "Fully associative cache", "CAM matchlines, search power, TLB and victim caches.", [14], [16, 57]),
      t(16, "Set-associative cache", "N-way comparators and hit-rate diminishing returns.", [13, 14, 15], [17, 18, 59], "lab-slicer"),
      t(17, "Cache sets, ways and associativity", "Way prediction, halting, pseudo- and skew-associative.", [16], [18, 23, 69]),
    ],
  },
  {
    id: "m3",
    n: 3,
    title: "Cache Operations and Policies",
    topics: [
      t(18, "Cache lookup and tag comparison", "Decode, XOR trees, one-hot hit, data mux.", [10, 16, 17], [19, 32]),
      t(19, "Cache hit and miss", "Hit path cycles, speculative wake-up, miss signaling.", [18], [20, 27, 33]),
      t(20, "Cache line allocation and refill", "Line-fill buffers, burst order, refill hazards.", [19], [21, 35, 45]),
      t(21, "Cache eviction and victim selection", "Clean drop vs dirty writeback, victim buffers.", [11, 20], [23, 43]),
      t(22, "Compulsory, capacity and conflict misses", "Hill’s 3Cs plus coherence misses.", [6, 14], [23, 38, 52, 73]),
      t(23, "Replacement policies", "FIFO, true LRU, tree-PLRU, random, SRRIP.", [17, 21, 22], [24, 42]),
      t(24, "Write-through and write-back", "Bus saturation, write buffers, resilience, power.", [11, 23], [25, 48]),
      t(25, "Write-allocate and no-write-allocate", "Fetch-on-write vs write-around, streaming stores.", [24], [26, 39, 71], "lab-policy"),
      t(26, "Cache cleaning, flushing and invalidation", "Clean, invalidate, PoU/PoC, CLFLUSH/CLWB/WBINVD.", [25], [39, 62, 67]),
      t(27, "Hit rate, miss rate and miss penalty", "Local, global, solo rates and MPKI.", [19], [28, 72]),
      t(28, "Average Memory Access Time", "Recursive AMAT and MLP overlap.", [5, 7, 27], [42, 46, 71]),
    ],
  },
  {
    id: "m4",
    n: 4,
    title: "Cache Microarchitecture",
    topics: [
      t(29, "Instruction cache and data cache", "Split L1, wide fetch, predecode, SMC snoop.", [19, 26], [30, 60]),
      t(30, "Unified and split cache", "L1 bandwidth isolation vs L2/L3 capacity sharing.", [29], [31, 42]),
      t(31, "Cache controller architecture", "Arbitration FSMs, hazard CAMs, snoop response.", [30], [32, 37, 45]),
      t(32, "Cache lookup pipeline", "Address, tag read, compare, way-select, data.", [10, 18, 31], [33, 58, 59]),
      t(33, "CPU pipeline and cache interaction", "Load-use, replay, LSQ coupling.", [19, 32], [34, 46, 48]),
      t(34, "Cache stalls and pipeline hazards", "Port conflicts, bank conflicts, memory disambiguation.", [33], [35, 36, 72]),
      t(35, "Fill buffers and write buffers", "LFB, write combining, store-to-load forwarding.", [20, 34], [45, 48, 68], "lab-mshr"),
      t(36, "Cache banking and multiport access", "True multiport vs banks vs double-pump.", [4, 34], [37, 66]),
      t(37, "Cache arbitration", "Snoop, demand, drain, prefetch priority.", [31, 36], [38, 51]),
      t(38, "Cache prefetching", "Stride, stream, spatial/temporal, software PREFETCH.", [22, 37], [46, 68, 72]),
      t(39, "Cacheable and non-cacheable memory", "MMIO, WC, WT, WB, MTRR/PAT, MAIR.", [25, 26], [48, 56, 64]),
      t(40, "Cache parity and SECDED ECC", "Tag parity, Hsiao data ECC, scrubbing.", [3, 13], [41, 70]),
      t(41, "Cache scrambling and security", "Prime+Probe, Flush+Reload, Spectre, CAT.", [40], [67, 68, 69]),
    ],
  },
  {
    id: "m5",
    n: 5,
    title: "Advanced Cache Architecture",
    topics: [
      t(42, "L1, L2 and L3 caches", "Private vs shared, NUCA, slice hashing.", [23, 28, 30], [43, 51, 69]),
      t(43, "Inclusive, exclusive and non-inclusive", "Back-invalidate, victims, Intel vs AMD.", [21, 42], [49, 51, 61]),
      t(44, "Blocking and non-blocking caches", "Lockup-free miss decoupling.", [31], [45, 46]),
      t(45, "Miss Status Holding Registers", "Primary vs secondary miss, MSHR full stalls.", [5, 31, 35, 44], [46, 47, 72]),
      t(46, "Hit-under-miss and miss-under-miss", "Memory-level parallelism and the ROB.", [28, 33, 38, 44, 45], [47, 71, 72]),
      t(47, "Critical-word-first and early restart", "Sub-block order, bypass to the register file.", [9, 45, 46], [48]),
      t(48, "Store buffers and write combining", "Speculative buffering, commit drain, coalescing.", [24, 33, 35, 39, 47], [49, 62, 68]),
      t(49, "Cache coherence and memory consistency", "SWMR coherence vs multi-address consistency.", [43, 48], [50, 51, 52, 62], "lab-litmus"),
      t(50, "MSI, MESI, MOSI and MOESI", "State tables, silent upgrade, Owned, RFO.", [11, 49], [51, 52, 53, 64], "lab-coherence"),
      t(51, "Snooping and directory-based coherence", "Broadcast limits, sparse directories, snoop filters.", [37, 42, 43, 49, 50], [53, 54, 64], "lab-snoop-dir"),
      t(52, "False sharing", "64 B ping-pong and alignment padding.", [9, 22, 49, 50], [54, 72, 73], "lab-false-sharing"),
      t(53, "Coherence interconnects", "ACE, CHI, TileLink.", [50, 51], [54, 64, 65]),
      t(54, "Atomic operations and coherence", "LL/SC vs near/far atomics.", [51, 52, 53], [62, 65, 66], "lab-flit-atomic"),
    ],
  },
  {
    id: "m6",
    n: 6,
    title: "Virtual Memory and Cache Interaction",
    topics: [
      t(55, "Physical and virtual addresses", "Page offset invariance, privilege rings.", [12], [56, 58, 59]),
      t(56, "Memory Management Unit", "Radix page tables, PTEs, walkers, huge pages.", [39, 55], [57, 61, 73]),
      t(57, "Translation Lookaside Buffer", "iTLB, dTLB, STLB, ASID/PCID, shootdown.", [15, 56], [58, 59, 60, 72]),
      t(58, "PIPT caches", "Physically indexed, physically tagged.", [12, 32, 55, 57], [59, 61]),
      t(59, "VIPT caches", "Parallel TLB and index; way size ≤ page size.", [12, 16, 32, 55, 57, 58], [60, 61], "lab-vipt"),
      t(60, "VIVT caches", "Virtually indexed and tagged; flush and alias hazards.", [29, 57, 59], [61]),
      t(61, "Cache aliasing", "Synonyms, homonyms, page coloring.", [43, 56, 58, 59, 60], [62, 73]),
      t(62, "Memory ordering and barriers", "SC, TSO, weak order, DMB/DSB/ISB, MFENCE, acquire/release.", [26, 48, 49, 54, 61], [64, 68], "lab-litmus"),
    ],
  },
  {
    id: "m7",
    n: 7,
    title: "Modern Memory Fabrics, Packaging & Accelerator Memory",
    gated: true,
    topics: [
      t(63, "High-Bandwidth Memory (HBM) & 2.5D/3D Packaging", "Stacked DRAM dies, TSVs, base logic dies, silicon interposers, HBM2e/3/3e/4.", [4, 5], [64, 65, 66, 71]),
      t(64, "Compute Express Link (CXL) & Disaggregated Memory", "CXL.cache, CXL.mem, CXL.io protocols, expansion, CXL 3.x pooling and sharing.", [39, 50, 51, 53, 62, 63], [65, 73]),
      t(65, "Chiplet Interconnects & Memory Semantics", "UCIe die-to-die physical/logical links carrying coherent memory semantics.", [53, 54, 63, 64], [66, 70]),
      t(66, "Scratchpad Memories, SPM vs. Cache & Near/In-Memory Compute", "Software-managed SRAM, GPU SMEM, CIM/PIM reducing data movement.", [36, 54, 63, 65], [71, 73]),
    ],
  },
  {
    id: "m8",
    n: 8,
    title: "Microarchitectural Security & Reliability",
    gated: true,
    topics: [
      t(67, "Cache Timing Side Channels", "Flush+Reload, Prime+Probe, Flush+Flush, and Evict+Reload leak mechanics.", [26, 41], [68, 69]),
      t(68, "Speculative Execution & Transient Leaks", "Speculative loads, L1D fill buffers, and store buffers in Spectre/Meltdown.", [35, 38, 41, 48, 62, 67], [69], "lab-security"),
      t(69, "Hardware Mitigations & Partitioning", "Intel CAT way partitioning, index/tag randomization, flush trade-offs, MTE.", [17, 41, 42, 67, 68], [70], "lab-security"),
      t(70, "RAS (Reliability, Availability, Serviceability) in Caches", "Patrol scrubbing, error containment, poison bits, and SDC protection.", [40, 65, 69], [72]),
    ],
  },
  {
    id: "m9",
    n: 9,
    title: "Performance Modeling, Profiling & Compiler/OS Co-Design",
    gated: true,
    topics: [
      t(71, "Roofline Model & Arithmetic Intensity", "FLOPs/byte intensity, memory vs compute ceilings, and ridge points.", [5, 7, 25, 28, 46, 63, 66], [72, 73], "lab-roofline"),
      t(72, "Hardware Performance Counters & PMU Events", "MPKI, LLC/TLB miss rates, and memory-bound stall diagnostics.", [27, 34, 38, 45, 46, 52, 57, 70, 71], [73], "lab-roofline"),
      t(73, "Compiler & OS Memory Optimizations", "Loop tiling/blocking, array padding, huge pages, and NUMA-aware allocation.", [6, 22, 52, 56, 61, 64, 66, 71, 72], [], "lab-roofline"),
    ],
  },
];

export const foundationTopics: Topic[] = modules
  .filter((m) => !m.gated)
  .flatMap((m) => m.topics);

export const allTopics: Topic[] = modules.flatMap((m) => m.topics);

const topicMap = new Map<number, Topic>(allTopics.map((topic) => [topic.n, topic]));

export function topicByNumber(n: number): Topic | undefined {
  return topicMap.get(n);
}

export function moduleOf(n: number): Module {
  const found = modules.find((m) => m.topics.some((topic) => topic.n === n));
  if (!found) throw new Error(`topic ${n} missing`);
  return found;
}
