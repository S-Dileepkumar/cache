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
  "lab-sram": { title: "Lab 1: Memory Cell (6T SRAM)", topicNum: 3 },
  "lab-slicer": { title: "Lab 2: Address Splitter (Tag & Index)", topicNum: 16 },
  "lab-policy": { title: "Lab 3: Eviction & Write Policies", topicNum: 25 },
  "lab-mshr": { title: "Lab 4: Miss Tracker & Store Buffer", topicNum: 35 },
  "lab-coherence": { title: "Lab 5a: Multi-Core Sharing (MOESI)", topicNum: 50 },
  "lab-snoop-dir": { title: "Lab 5b: Snooping vs. Directory", topicNum: 51 },
  "lab-false-sharing": { title: "Lab 5c: False Sharing", topicNum: 52 },
  "lab-flit-atomic": { title: "Lab 5d: Chip Messages & Atomics", topicNum: 54 },
  "lab-vipt": { title: "Lab 6: Virtual Memory Cache (VIPT)", topicNum: 59 },
  "lab-litmus": { title: "Lab 7: Memory Ordering Tests", topicNum: 62 },
  "lab-security": { title: "Lab 8: Cache Side-Channels & Isolation", topicNum: 69 },
  "lab-roofline": { title: "Lab 9: Speed & Bottlenecks (Roofline)", topicNum: 72 },
};

export const modules: Module[] = [
  {
    id: "m1",
    n: 1,
    title: "Memory Fundamentals",
    topics: [
      t(1, "Memory hierarchy", "How registers, caches, RAM, and SSDs trade speed, size, power, and cost.", [], [2, 6, 7]),
      t(2, "SRAM and DRAM architecture", "How fast 6-transistor SRAM caches compare to dense capacitor-based DRAM main memory.", [1], [3, 4, 5]),
      t(3, "SRAM read and write operations", "How a 6T SRAM cell safely reads a bit without overwriting it, and writes new values.", [2], [10, 40], "lab-sram"),
      t(4, "Memory organization", "How large memories split into rows, columns, banks, and ports to stay fast.", [2], [10, 36, 63]),
      t(5, "Memory latency and bandwidth", "Wait time vs. total data rate, Little's Law, and why parallel requests unlock RAM speed.", [2, 4], [28, 45, 71]),
      t(6, "Temporal and spatial locality", "Why programs reuse recent data and nearby bytes, and how tiling speeds up loops.", [1], [7, 9, 22, 73]),
      t(7, "Need for cache memory", "Why CPU speeds outpaced RAM ('the memory wall') and how on-chip caches save time and power.", [1, 6], [8, 28, 71]),
    ],
  },
  {
    id: "m2",
    n: 2,
    title: "Cache Fundamentals",
    topics: [
      t(8, "Cache architecture", "How a cache pairs a Tag table (labels) with a Data table (stored bytes).", [7], [9, 10, 11]),
      t(9, "Cache line, block, word and byte", "Why caches move data in 64-byte chunks instead of one byte at a time.", [6, 8], [12, 47, 52]),
      t(10, "Tag RAM and Data RAM", "Parallel lookup (fastest for L1) vs. two-step phased lookup (power-saving for L2/L3).", [3, 4, 8], [13, 18, 32]),
      t(11, "Valid bit and dirty bit", "How two simple status flags track whether a slot holds real data or unsaved edits.", [8], [21, 24, 50]),
      t(12, "Tag, index and offset", "How binary memory addresses split into byte offset, cache row index, and tag.", [9], [13, 14, 58, 59]),
      t(13, "Cache size and address calculations", "Counting both data bytes and extra tag, status, and error-check (ECC) storage.", [10, 12], [16, 40]),
      t(14, "Direct-mapped cache", "Simplest 1-slot-per-row cache—fast, but suffers conflict misses when addresses collide.", [12], [15, 16, 22]),
      t(15, "Fully associative cache", "Flexible 'place anywhere' cache used for tiny tables like TLBs and victim buffers.", [14], [16, 57]),
      t(16, "Set-associative cache", "Grouping N slots ('ways') per row to balance hit rate, speed, and hardware power.", [13, 14, 15], [17, 18, 59], "lab-slicer"),
      t(17, "Cache sets, ways and associativity", "Choosing the right number of ways plus way-prediction tricks for speed and energy.", [16], [18, 23, 69]),
    ],
  },
  {
    id: "m3",
    n: 3,
    title: "Cache Operations and Policies",
    topics: [
      t(18, "Cache lookup and tag comparison", "How address decoding and tag comparators pick the matching cache way cleanly.", [10, 16, 17], [19, 32]),
      t(19, "Cache hit and miss", "What happens in the CPU on a fast hit vs. a slow miss, including speculative replay.", [18], [20, 27, 33]),
      t(20, "Cache line allocation and refill", "Using fill buffers to assemble incoming 64-byte bursts from lower memory safely.", [19], [21, 35, 45]),
      t(21, "Cache eviction and victim selection", "Dropping clean lines vs. writing modified ('dirty') lines back to RAM on eviction.", [11, 20], [23, 43]),
      t(22, "Compulsory, capacity and conflict misses", "The classic 3Cs (plus coherence misses) explaining why misses happen and how to fix each.", [6, 14], [23, 38, 52, 73]),
      t(23, "Replacement policies", "Choosing which line to evict: FIFO, LRU, Tree-PLRU, Random, and scan-resistant SRRIP.", [17, 21, 22], [24, 42]),
      t(24, "Write-through and write-back", "Updating RAM on every write vs. buffering edits in the cache until eviction.", [11, 23], [25, 48]),
      t(25, "Write-allocate and no-write-allocate", "Whether a write miss loads the line into cache first or writes directly around it.", [24], [26, 39, 71], "lab-policy"),
      t(26, "Cache cleaning, flushing and invalidation", "Software commands (CLFLUSH, CLWB) to save or discard cached lines for devices and persistence.", [25], [39, 62, 67]),
      t(27, "Hit rate, miss rate and miss penalty", "Measuring cache performance properly using local/global rates and misses per 1,000 instructions (MPKI).", [19], [28, 72]),
      t(28, "Average Memory Access Time", "Using the AMAT formula to balance hit speed against miss penalties across levels.", [5, 7, 27], [42, 46, 71]),
    ],
  },
  {
    id: "m4",
    n: 4,
    title: "Cache Microarchitecture",
    topics: [
      t(29, "Instruction cache and data cache", "Why L1 separates instructions and variables so both can be read every cycle.", [19, 26], [30, 60]),
      t(30, "Unified and split cache", "Dedicated L1 bandwidth vs. shared L2/L3 capacity that adapts to code and data.", [29], [31, 42]),
      t(31, "Cache controller architecture", "The control logic and state machines coordinating hits, misses, refills, and snoops.", [30], [32, 37, 45]),
      t(32, "Cache lookup pipeline", "Splitting a cache read into assembly-line stages to start a new lookup every cycle.", [10, 18, 31], [33, 58, 59]),
      t(33, "CPU pipeline and cache interaction", "How the Load-Store Queue and execution units coordinate with L1 hit/miss timing.", [19, 32], [34, 46, 48]),
      t(34, "Cache stalls and pipeline hazards", "Solving bank conflicts, port limits, and unknown store-load address dependencies.", [33], [35, 36, 72]),
      t(35, "Fill buffers and write buffers", "Staging buffers for incoming fills and outgoing writes, plus fast store-to-load forwarding.", [20, 34], [45, 48, 68], "lab-mshr"),
      t(36, "Cache banking and multiport access", "Using banks and double-pumping to serve multiple accesses per cycle without huge cells.", [4, 34], [37, 66]),
      t(37, "Cache arbitration", "Prioritizing snoops, demand reads, refills, and prefetches so traffic never deadlocks.", [31, 36], [38, 51]),
      t(38, "Cache prefetching", "Hardware and software prediction that fetches sequential or strided data before it is needed.", [22, 37], [46, 68, 72]),
      t(39, "Cacheable and non-cacheable memory", "Marking hardware device registers (MMIO) uncacheable vs. fast Write-Back and Write-Combining RAM.", [25, 26], [48, 56, 64]),
      t(40, "Cache parity and SECDED ECC", "Extra error-checking bits that catch or automatically repair rare random bit-flips.", [3, 13], [41, 70]),
      t(41, "Cache scrambling and security", "Preventing timing leaks across shared caches using partitioning and scrambling.", [40], [67, 68, 69]),
    ],
  },
  {
    id: "m5",
    n: 5,
    title: "Advanced Cache Architecture",
    topics: [
      t(42, "L1, L2 and L3 caches", "Private per-core caches vs. large shared L3 slices distributed across a chip network.", [23, 28, 30], [43, 51, 69]),
      t(43, "Inclusive, exclusive and non-inclusive", "Rules for whether lower caches duplicate upper caches or keep unique copies.", [21, 42], [49, 51, 61]),
      t(44, "Blocking and non-blocking caches", "Why modern caches keep serving hits and new misses instead of freezing on one miss.", [31], [45, 46]),
      t(45, "Miss Status Holding Registers", "How MSHRs track pending misses, merge duplicates, and set the limit on parallel misses.", [5, 31, 35, 44], [46, 47, 72]),
      t(46, "Hit-under-miss and miss-under-miss", "Overlapping multiple memory misses in flight so out-of-order cores don't stall.", [28, 33, 38, 44, 45], [47, 71, 72]),
      t(47, "Critical-word-first and early restart", "Forwarding the needed bytes to the CPU right away before the whole 64-byte line finishes loading.", [9, 45, 46], [48]),
      t(48, "Store buffers and write combining", "Holding uncommitted writes safely in a queue and merging adjacent stores for efficiency.", [24, 33, 35, 39, 47], [49, 62, 68]),
      t(49, "Cache coherence and memory consistency", "Single-address agreement (coherence) vs. multi-address event order across cores (consistency).", [43, 48], [50, 51, 52, 62], "lab-litmus"),
      t(50, "MSI, MESI, MOSI and MOESI", "How state labels (Modified, Owned, Exclusive, Shared, Invalid) coordinate multi-core sharing.", [11, 49], [51, 52, 53, 64], "lab-coherence"),
      t(51, "Snooping and directory-based coherence", "Broadcasting checks on small chips vs. tracking sharers with a directory on large servers.", [37, 42, 43, 49, 50], [53, 54, 64], "lab-snoop-dir"),
      t(52, "False sharing", "Why unrelated variables sharing one 64-byte line bounce between cores—and how padding fixes it.", [9, 22, 49, 50], [54, 72, 73], "lab-false-sharing"),
      t(53, "Coherence interconnects", "How modern on-chip buses (AMBA ACE/CHI and RISC-V TileLink) carry coherent packets.", [50, 51], [54, 64, 65]),
      t(54, "Atomic operations and coherence", "Making thread-safe updates (locks, counters) reliable with LL/SC and home-node atomics.", [51, 52, 53], [62, 65, 66], "lab-flit-atomic"),
    ],
  },
  {
    id: "m6",
    n: 6,
    title: "Virtual Memory and Cache Interaction",
    topics: [
      t(55, "Physical and virtual addresses", "How every program sees private virtual addresses that map cleanly onto shared physical RAM.", [12], [56, 58, 59]),
      t(56, "Memory Management Unit", "Hardware translation using OS page tables and huge pages to map virtual to physical RAM.", [39, 55], [57, 61, 73]),
      t(57, "Translation Lookaside Buffer", "The small fast cache storing recent address translations so the CPU skips slow page walks.", [15, 56], [58, 59, 60, 72]),
      t(58, "PIPT caches", "Simple, alias-free caches that translate the address first before looking up the cache.", [12, 32, 55, 57], [59, 61]),
      t(59, "VIPT caches", "Clever L1 design overlapping TLB lookup and cache indexing in parallel without aliasing bugs.", [12, 16, 32, 55, 57, 58], [60, 61], "lab-vipt"),
      t(60, "VIVT caches", "Using virtual addresses everywhere—fast, but suffers tricky sharing and flush bugs.", [29, 57, 59], [61]),
      t(61, "Cache aliasing", "Synonym and homonym address mix-ups in virtual caches, and how VIPT or page coloring avoids them.", [43, 56, 58, 59, 60], [62, 73]),
      t(62, "Memory ordering and barriers", "Comparing strict SC, x86 TSO, and ARM/RISC-V weak ordering, plus barrier instructions.", [26, 48, 49, 54, 61], [64, 68], "lab-litmus"),
    ],
  },
  {
    id: "m7",
    n: 7,
    title: "Modern Memory Fabrics, Packaging & Accelerator Memory",
    topics: [
      t(63, "High-Bandwidth Memory (HBM) & 2.5D/3D Packaging", "Stacking DRAM dies vertically right beside GPUs and CPUs for terabytes/sec bandwidth.", [4, 5], [64, 65, 66, 71]),
      t(64, "Compute Express Link (CXL) & Disaggregated Memory", "Expanding and pooling coherent server RAM across high-speed PCIe lanes with CXL.", [39, 50, 51, 53, 62, 63], [65, 73]),
      t(65, "Chiplet Interconnects & Memory Semantics", "Connecting modular compute and memory chiplets inside one package via UCIe links.", [53, 54, 63, 64], [66, 70]),
      t(66, "Scratchpad Memories, SPM vs. Cache & Near/In-Memory Compute", "Software-controlled SRAM (like GPU shared memory) and moving math closer to DRAM.", [36, 54, 63, 65], [71, 73]),
    ],
  },
  {
    id: "m8",
    n: 8,
    title: "Microarchitectural Security & Reliability",
    topics: [
      t(67, "Cache Timing Side Channels", "How attackers measure hit-vs-miss timing (Flush+Reload, Prime+Probe) to infer secrets.", [26, 41], [68, 69]),
      t(68, "Speculative Execution & Transient Leaks", "How wrong branch guesses (Spectre/Meltdown) leave readable traces behind in caches.", [35, 38, 41, 48, 62, 67], [69], "lab-security"),
      t(69, "Hardware Mitigations & Partitioning", "Defending caches with Intel CAT way partitioning, randomization, barriers, and memory tagging.", [17, 41, 42, 67, 68], [70], "lab-security"),
      t(70, "RAS (Reliability, Availability, Serviceability) in Caches", "Protecting servers from bit flips using patrol scrubbing, poison bits, and containment.", [40, 65, 69], [72]),
    ],
  },
  {
    id: "m9",
    n: 9,
    title: "Performance Modeling, Profiling & Compiler/OS Co-Design",
    topics: [
      t(71, "Roofline Model & Arithmetic Intensity", "Visualizing whether code is limited by memory bandwidth or compute speed using FLOPs/byte.", [5, 7, 25, 28, 46, 63, 66], [72, 73], "lab-roofline"),
      t(72, "Hardware Performance Counters & PMU Events", "Using built-in CPU counters (MPKI, stall metrics) to diagnose real memory bottlenecks.", [27, 34, 38, 45, 46, 52, 57, 70, 71], [73], "lab-roofline"),
      t(73, "Compiler & OS Memory Optimizations", "Speeding up software using loop tiling, alignment padding, huge pages, and NUMA placement.", [6, 22, 52, 56, 61, 64, 66, 71, 72], [], "lab-roofline"),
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
