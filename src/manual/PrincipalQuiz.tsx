import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CheckCircle2, RotateCcw, ShieldAlert, XCircle } from "lucide-react";

type SchematicKind =
  | "sram_read_upset"
  | "ddr_row_miss"
  | "blocking_vs_tile"
  | "phased_vs_parallel"
  | "tag_overhead"
  | "way_halting"
  | "srrip_scan"
  | "amat_mlp"
  | "wt_coalesce_hazard"
  | "lsq_4k_alias"
  | "bank_conflict"
  | "secded_mbu"
  | "nuca_slice_hash"
  | "nine_back_inv"
  | "false_sharing_mesh"
  | "vipt_color_alias"
  | "tso_sb_litmus"
  | "pcid_tlb_shootdown";

interface QuizQuestion {
  id: string;
  moduleNum: 1 | 2 | 3 | 4 | 5 | 6;
  moduleName: string;
  topicNum: number;
  topicAnchor: string;
  difficulty: "Staff" | "Principal" | "Fellow";
  title: string;
  scenario: string;
  options: [string, string, string, string];
  correctIdx: number;
  equation: string;
  rootCause: string;
  schematic: SchematicKind;
}

const QUESTIONS: QuizQuestion[] = [
  {
    id: "q-m1-sram",
    moduleNum: 1,
    moduleName: "Memory Fundamentals",
    topicNum: 3,
    topicAnchor: "t03",
    difficulty: "Principal",
    title: "6T SRAM Read-Upset Under High-VT Corner",
    scenario:
      "At the slow-NMOS / fast-PMOS (SNFP) corner at 0.55 V Vmin, a 6T SRAM cell storing Q=0 flips to Q=1 during a Read-0 cycle as soon as WL asserts. Which transistor sizing failure explains this read disturb?",
    options: [
      "Pull-up PMOS (PU) is stronger than Access NMOS (AX), preventing BL discharge",
      "Cell Ratio (W_PD / W_AX) is too low (< 1.2), lifting internal node Q above the inverter trip point V_M",
      "Bitline precharge PMOS stayed ON during WL assertion, clamping BLB to VDD",
      "Write-enable driver over-drove BLB below GND via capacitive coupling",
    ],
    correctIdx: 1,
    equation: "CR = (W_PD / L_PD) / (W_AX / L_AX) >= 1.5  =>  V_Q(read) = VDD * R_PD / (R_PD + R_AX) < V_M",
    rootCause:
      "During Read-0, BL is precharged at VDD while Q=0. Pull-down NMOS (PD) and Access NMOS (AX) form a resistive voltage divider. If CR is too small, current from BL raises Q above the opposite inverter's switching threshold V_M, destructively flipping the bistable latch.",
    schematic: "sram_read_upset",
  },
  {
    id: "q-m1-ddr",
    moduleNum: 1,
    moduleName: "Memory Fundamentals",
    topicNum: 5,
    topicAnchor: "t05",
    difficulty: "Staff",
    title: "DDR5 Row-Buffer Thrashing Latency Cliff",
    scenario:
      "A single thread streams 64-byte strides across 32 threads hitting different 4 KB pages in the same DDR5 bank group (tRP=14 ns, tRCD=14 ns, tCAS=14 ns, same-row hit=14 ns). Why does effective bank latency jump from 14 ns to 42 ns?",
    options: [
      "Every access pays tCAS only because open-page policy stays active",
      "Each conflicting row forces PRE (tRP) + ACT (tRCD) + RD (tCAS) = 42 ns serialized command sequence",
      "tREFI refresh consumes 66% of total DRAM bank cycles",
      "DRAM DLL relocks on every column address change",
    ],
    correctIdx: 1,
    equation: "t_row_miss = tRP (14 ns) + tRCD (14 ns) + tCAS (14 ns) = 42 ns  (3x row-hit penalty)",
    rootCause:
      "An open row buffer holds one row per bank. When requests to different rows land in the same bank, the memory controller must Precharge the bitlines (tRP), Activate the new row into sense amps (tRCD), and issue Column Read (tCAS)—tripling per-access latency.",
    schematic: "ddr_row_miss",
  },
  {
    id: "q-m1-tile",
    moduleNum: 1,
    moduleName: "Memory Fundamentals",
    topicNum: 6,
    topicAnchor: "t06",
    difficulty: "Staff",
    title: "GEMM Cache-Blocked Tile Sizing",
    scenario:
      "You are sizing a square double-precision matrix tile (B x B doubles, 8 B each) for C += A * B inside a 32 KB 8-way L1D cache where three active tiles (A_tile, B_tile, C_tile) must remain simultaneously hot without capacity thrash. What is the safe upper bound on B?",
    options: [
      "B = 64 (each matrix tile = 32 KB)",
      "B = 36 (3 * 36^2 * 8 B = 31.1 KB, safe against L1D conflict margin)",
      "B = 32 (3 * 32^2 * 8 B = 24.0 KB, leaving ~25% headroom for stack and associativity skew)",
      "B = 128 (hardware prefetcher hides capacity misses)",
    ],
    correctIdx: 2,
    equation: "3 * B^2 * 8 B <= 0.75 * 32 KB = 24,576 B  =>  B <= sqrt(1024) = 32",
    rootCause:
      "Holding all three working blocks in a 32 KB L1D requires 3*B^2*8 <= 32 KB. B=36 uses 31.1 KB (95% fill), triggering self-interference/OS-page conflict misses; B=32 (24 KB, 75% occupancy) gives deterministic residency inside an 8-way L1D.",
    schematic: "blocking_vs_tile",
  },
  {
    id: "q-m2-phased",
    moduleNum: 2,
    moduleName: "Cache Fundamentals",
    topicNum: 10,
    topicAnchor: "t10",
    difficulty: "Principal",
    title: "Phased L2/L3 Lookup vs. Parallel L1D Energy Budget",
    scenario:
      "A 2 MB 16-way L2 cache burns 1.8 W excess dynamic power when firing all 16 data-array sub-banks in parallel with Tag RAM. How does switching L2 to a phased lookup change energy and cycle timing?",
    options: [
      "Data-array dynamic read energy drops ~16x (only 1 hit way activates), at the cost of +1–2 cycles hit latency",
      "Tag-array energy drops 16x while hit latency decreases by 1 cycle",
      "Way-select MUX is eliminated completely",
      "Miss bandwidth to L3 doubles automatically",
    ],
    correctIdx: 0,
    equation: "E_parallel = 16 * E_data_way + 16 * E_tag  vs.  E_phased = 1 * E_data_way + 16 * E_tag (-93% Data Energy)",
    rootCause:
      "L1D reads Tag and all Data ways in parallel to hit 4-cycle load-to-use latency. At L2/L3, latency tolerance is higher (+1–2 cyc acceptable), so Tag RAM + XOR comparators resolve the one-hot hit vector first and pulse WL/SAE on ONLY the winning Data way.",
    schematic: "phased_vs_parallel",
  },
  {
    id: "q-m2-overhead",
    moduleNum: 2,
    moduleName: "Cache Fundamentals",
    topicNum: 13,
    topicAnchor: "t13",
    difficulty: "Principal",
    title: "Exact Physical SRAM Overhead of 32 KB 8-Way L1D",
    scenario:
      "Calculate the per-way metadata overhead for a 32 KB, 8-way, 64 B-line cache on a 40-bit PA machine with Valid (1b), Dirty (1b), MESI state (2b), and SECDED ECC (8b per 64-bit QWord + 1b tag parity). How many total tag+meta bits accompany each 512-bit data line?",
    options: [
      "28 bits total per line (just the PA tag)",
      "97 bits total per line (28b Tag + 1b TagParity + 4b State + 64b DataECC across 8 QWords)",
      "48 bits total per line (Tag + MESI)",
      "128 bits total per line",
    ],
    correctIdx: 1,
    equation: "Index=log2(32KB/(64*8))=6b, Off=6b => Tag=40-12=28b; Meta=28+1(par)+1(V)+1(D)+2(MESI)+8*8(ECC)=97b (~18.9% overhead)",
    rootCause:
      "Architects frequently overlook per-64b-word SECDED ECC (8 check bits x 8 QWords = 64b) plus tag parity and coherence bits. Together with the 28-bit physical tag, metadata adds ~97 bits per 512-bit payload (~18.9% extra SRAM cells).",
    schematic: "tag_overhead",
  },
  {
    id: "q-m2-wayhalt",
    moduleNum: 2,
    moduleName: "Cache Fundamentals",
    topicNum: 17,
    topicAnchor: "t17",
    difficulty: "Fellow",
    title: "Way-Halting SRAM Power Optimization",
    scenario:
      "An ultra-low-power 8-way L1D cannot afford a full extra cycle for phased lookup, yet wants to cut full tag-comparator and data-array switching power by >80%. How does a Way-Halting cache achieve zero extra hit cycles?",
    options: [
      "It drops associativity to 1-way during low-power modes",
      "A tiny 4-bit CAM pre-tag slice checks low tag bits in parallel with Row Decoder WL setup, halting mismatched ways BEFORE main sense amps fire",
      "It turns off Valid bits on odd ways",
      "It forwards all loads through the Store Buffer",
    ],
    correctIdx: 1,
    equation: "P_match_false = (1/2)^4 = 6.25%  =>  ~93.75% of wrong ways halted before main Tag/Data SA fires",
    rootCause:
      "A 4-bit pre-tag CAM per way matches Tag[3:0] during the Row Decoder phase. Roughly 15/16 of non-matching ways are immediately gated off (halted) before the 24-bit upper Tag Sense Amps and Data Sense Amps consume dynamic bitline discharge energy.",
    schematic: "way_halting",
  },
  {
    id: "q-m3-srrip",
    moduleNum: 3,
    moduleName: "Cache Operations & Policies",
    topicNum: 23,
    topicAnchor: "t23",
    difficulty: "Principal",
    title: "Streaming Scan Resistance: True LRU vs. SRRIP",
    scenario:
      "A 4-way LLC holds a 3-way working set that is reused every 500 cycles, while a video decoder streams a 16 MB sequential buffer through the same sets. Why does True LRU drop to 0% hit rate while 2-bit SRRIP preserves the hot working set?",
    options: [
      "LRU uses fewer state bits per set than SRRIP",
      "LRU inserts new streaming lines at MRU (position 0), flushing hot lines down to LRU; SRRIP inserts with RRPV=2 (long-ish), evicting un-reused scan lines before RRPV=0 hot lines",
      "SRRIP bypasses all writes automatically",
      "LRU cannot evict dirty lines without a writeback buffer",
    ],
    correctIdx: 1,
    equation: "SRRIP insert RRPV = 2^(M)-2 = 2; Hit promotes RRPV -> 0; Victim sweep evicts RRPV=3 first",
    rootCause:
      "Under True LRU, any un-reused sequential scan marches across all 4 ways and evicts genuinely hot data. SRRIP inserts incoming misses with RRPV=2 (near-distant) and only promotes lines to RRPV=0 on a second hit, causing streaming lines to self-evict while hot lines survive.",
    schematic: "srrip_scan",
  },
  {
    id: "q-m3-amat",
    moduleNum: 3,
    moduleName: "Cache Operations & Policies",
    topicNum: 28,
    topicAnchor: "t28",
    difficulty: "Principal",
    title: "Recursive AMAT vs. OoO Memory-Level Parallelism",
    scenario:
      "A core has L1 hit=4 cyc (5% local miss), L2 hit=14 cyc (20% local miss), DRAM=200 cyc. On a dependent pointer chase (MLP=1), AMAT = 4 + 0.05*(14 + 0.20*200) = 6.7 cyc. On a vector loop achieving MLP=4 parallel misses, what happens to effective stall per miss?",
    options: [
      "DRAM latency shrinks from 200 cyc to 50 cyc physically",
      "4 independent 200-cyc DRAM misses overlap in flight across MSHRs, dividing the exposed miss penalty by MLP (~4x) to ~50 cyc/miss",
      "L1 hit latency drops from 4 cycles to 1 cycle",
      "Write-back traffic to DRAM drops by 75%",
    ],
    correctIdx: 1,
    equation: "AMAT_OoO ~ T_L1 + (MR_L1 / MLP) * (T_L2 + MR_L2 * T_DRAM) = 4 + (0.05/4)*(54) = 4.68 cyc",
    rootCause:
      "Classical AMAT assumes sequential blocking misses (MLP=1). Out-of-order cores with non-blocking MSHRs overlap independent L2/DRAM latencies in parallel, amortizing the global miss penalty across concurrent outstanding requests.",
    schematic: "amat_mlp",
  },
  {
    id: "q-m3-write",
    moduleNum: 3,
    moduleName: "Cache Operations & Policies",
    topicNum: 24,
    topicAnchor: "t24",
    difficulty: "Staff",
    title: "Write-Through Bus Saturation Without Coalescing",
    scenario:
      "A 16-core SoC uses a Write-Through L1D without a Write-Coalescing Buffer. Each core executes a tight byte-store loop updating a local histogram bucket at 1 store/cycle (4 GHz). What happens to the L2/NoC write port?",
    options: [
      "Stores coalesce automatically inside L1D Data RAM",
      "16 cores x 4B/cyc = 64 B/cyc (256 GB/s) of unmerged fine-grain writes saturate L2 request queues and stall every core's Store Buffer",
      "Dirty bits in L1D accumulate until eviction",
      "L1D hit latency doubles to 8 cycles",
    ],
    correctIdx: 1,
    equation: "BW_WT = N_cores * f_clk * StoreRate = 16 * 4 GHz * 4 B = 256 GB/s raw write-through traffic",
    rootCause:
      "Write-Through forwards every scalar store downstream immediately. Without a Write-Back dirty bit or Write-Combining Buffer to absorb repeated overwrites on hot cache lines, the downstream L2 interface chokes on redundant store traffic.",
    schematic: "wt_coalesce_hazard",
  },
  {
    id: "q-m4-4kalias",
    moduleNum: 4,
    moduleName: "Cache Microarchitecture",
    topicNum: 34,
    topicAnchor: "t34",
    difficulty: "Fellow",
    title: "False 4 KB Partial-Address Aliasing Replay Storm",
    scenario:
      "A tight loop writes to array A[i] (0x7000_1080) and immediately loads array B[i] (0x7000_9080 — 32 KB apart, identical PA[11:0] = 0x080). Performance collapses by 3.5x on a speculative OoO core even though A and B never overlap. Why?",
    options: [
      "The 32 KB distance exceeds the L1D capacity",
      "The Load-Store Queue disambiguator initially compares only bits [11:0] before TLB resolves, misidentifying a false store-to-load dependency and triggering Store-Queue replay flushes",
      "VIPT cache aliasing invalidates both lines in L1D",
      "SECDED ECC flags a bit-flip on bit 15",
    ],
    correctIdx: 1,
    equation: "Addr_Store[11:0] == Addr_Load[11:0] (0x080 == 0x080)  =>  False 4K-Alias Pipeline Replay (~15 cyc penalty)",
    rootCause:
      "Because full 40-bit PAs are unavailable at early AGU cycle, fast LSQ comparators hash on VA[11:0] (4 KB offset). Stores and loads separated by exact 4 KB multiples collide on [11:0], stalling the load or flushing speculative execution until the predictor learns to suppress false disambiguation.",
    schematic: "lsq_4k_alias",
  },
  {
    id: "q-m4-bank",
    moduleNum: 4,
    moduleName: "Cache Microarchitecture",
    topicNum: 36,
    topicAnchor: "t36",
    difficulty: "Principal",
    title: "Dual-Load L1D Bank Conflict Under SIMD Gather",
    scenario:
      "A core supports 2 loads/cycle via 8 interleaved 1R1W SRAM banks indexed by PA[5:3] (8 bytes/bank). An AVX-512 gather issues two loads to 0x1008 and 0x1048 in the same cycle. Why does Load #2 replay?",
    options: [
      "0x1008 and 0x1048 map to different cache sets",
      "Both addresses have PA[5:3] = 0b001 (Bank 1), colliding on Bank 1's single read port while Banks 0,2..7 sit idle",
      "Store Buffer blocks dual loads on odd addresses",
      "MSHR #0 coalesced both loads",
    ],
    correctIdx: 1,
    equation: "Bank(0x1008) = (0x1008 >> 3) & 7 = 1;  Bank(0x1048) = (0x1048 >> 3) & 7 = 1  => Structural Bank Conflict",
    rootCause:
      "Interleaved 1R1W banks give pseudo-multiport bandwidth ONLY when concurrent loads hit distinct banks. Stride-64B (line-aligned) gathers land on identical PA[5:3] bank bits, forcing arbitration and a 1-cycle replay for the losing load.",
    schematic: "bank_conflict",
  },
  {
    id: "q-m4-ecc",
    moduleNum: 4,
    moduleName: "Cache Microarchitecture",
    topicNum: 40,
    topicAnchor: "t40",
    difficulty: "Principal",
    title: "Alpha-Particle Multi-Bit Upset (MBU) Defeating SECDED",
    scenario:
      "A single neutron strike flips 2 physically adjacent SRAM bitcells in the same L2 word, causing SECDED ECC to report an uncorrectable DUE crash. How do SRAM macro designers defeat spatial MBU without paying double ECC area?",
    options: [
      "Increase Vdd above 1.2 V across the cache",
      "Physical 4-way or 8-way Column Bit-Interleaving (MUX4/MUX8) scatters logical bits of one word across physically separated columns, converting a 2-bit physical burst into two independent 1-bit SECDED errors",
      "Replace SECDED with single-bit odd parity",
      "Disable hardware prefetching",
    ],
    correctIdx: 1,
    equation: "Physical distance >= MUX_fold * Cell_Pitch  =>  2-bit burst maps to 1 bit in Word A + 1 bit in Word B (both corrected)",
    rootCause:
      "Single-bit Error Correction Double-bit Error Detection (SECDED) corrects 1 bit per 64b word. By interleaving column bits of 4 logical words side by side (W0[0], W1[0], W2[0], W3[0]), any adjacent physical upset flips at most 1 bit per ECC codeword, keeping both words 100% correctable.",
    schematic: "secded_mbu",
  },
  {
    id: "q-m5-nuca",
    moduleNum: 5,
    moduleName: "Advanced Cache Architecture",
    topicNum: 42,
    topicAnchor: "t42",
    difficulty: "Principal",
    title: "Why Hashed S-NUCA Slices Defeat Mesh Hotspots",
    scenario:
      "In a 32-core 2D mesh L3, naive address-range partitioning maps sequential 16 MB array allocations onto just two physical L3/HN-F slices, causing severe NoC congestion. How does XOR slice hashing fix this?",
    options: [
      "It forces all cores to share one global L1D",
      "An irreversible XOR hash of upper PA bits spreads consecutive 64 B lines uniformly across all 32 L3/HN-F slices, balancing mesh bisection bandwidth",
      "It increases cache line size to 4 KB",
      "It moves coherence directories into DRAM",
    ],
    correctIdx: 1,
    equation: "Slice_ID = Hash(PA[39:6]) mod N_slices  (every 64B increment routes to a pseudo-random mesh tile)",
    rootCause:
      "Contiguous physical pages allocate sequentially in DRAM. Without XOR-folded PA hashing in the Home-Node mapper, hot arrays hotspot a single mesh tile and saturate its local injection port and POCQ serialization queue.",
    schematic: "nuca_slice_hash",
  },
  {
    id: "q-m5-nine",
    moduleNum: 5,
    moduleName: "Advanced Cache Architecture",
    topicNum: 43,
    topicAnchor: "t43",
    difficulty: "Fellow",
    title: "Strict Inclusion Back-Invalidation Hazard",
    scenario:
      "A 4-core CPU uses a Strictly Inclusive 4-way L3. An L3 set fills up and evicts clean line X to make room for streaming video data, even though Core 0 has line X hot in L1D in state Modified (M). What mandatory action preserves strict inclusion?",
    options: [
      "Silently drop X from L3 and let Core 0 keep M in L1D",
      "L3 must send a Back-Invalidation snoop (SnpUnique) to Core 0, flushing dirty X out of L1D and stalling Core 0 on a future L1D access",
      "Promote X directly into Core 0's Store Buffer",
      "Switch L3 to Write-Through mode dynamically",
    ],
    correctIdx: 1,
    equation: "Inclusion Invariant: (L1 U L2) subset of L3  =>  L3 Evict(X) forces Back-Invalidate(L1/L2, X)",
    rootCause:
      "Strict inclusion requires every line in L1/L2 to also exist in L3 so L3 acts as the coherence directory. Consequently, an L3 conflict eviction MUST back-invalidate active L1/L2 lines—wasting capacity (inclusion shadow) and causing unexpected L1D stalls. Modern CPUs use Non-Inclusive (NINE) + Snoop Filters to avoid this.",
    schematic: "nine_back_inv",
  },
  {
    id: "q-m5-false-share",
    moduleNum: 5,
    moduleName: "Advanced Cache Architecture",
    topicNum: 52,
    topicAnchor: "t52",
    difficulty: "Staff",
    title: "False Sharing 64-Byte Coherency Ping-Pong",
    scenario:
      "Core 0 increments stats.rx_pkts (+0x00) and Core 1 increments stats.tx_pkts (+0x04) in a tight loop on an AMBA CHI mesh. Neither thread reads the other's counter, yet throughput scales at 0.12x instead of 2.0x. Why?",
    options: [
      "MOESI state O refuses shared reads on adjacent words",
      "Coherence tracks 64 B lines, not 4 B words: each write forces ReadUnique/SnpUnique invalidation across the mesh, causing continuous M <-> I ownership bounce",
      "The Store Buffer cannot forward 32-bit integers",
      "TLB shootdowns trigger on every counter increment",
    ],
    correctIdx: 1,
    equation: "T_iter(false_share) ~ 45–90 cyc coherence RFO  vs.  T_iter(padded 64B/128B) = 1–4 cyc L1D M-hit",
    rootCause:
      "Single-Writer Multiple-Reader (SWMR) coherence operates at 64-byte cache-line granularity (and spatial prefetchers often pair 128 B). Putting independent thread-hot variables in the same 64 B line forces endless RFO invalidation storms; alignas(64) or alignas(128) restores full parallel L1D Modified hits.",
    schematic: "false_sharing_mesh",
  },
  {
    id: "q-m6-vipt",
    moduleNum: 6,
    moduleName: "Virtual Memory & Cache Interaction",
    topicNum: 59,
    topicAnchor: "t59",
    difficulty: "Principal",
    title: "VIPT Virtual Color-Bit Synonym Collision",
    scenario:
      "An architect proposes a 64 KB, 4-way, 64 B-line VIPT L1D on an OS with 4 KB pages. How many virtual color bits leak out of the invariant page offset into the cache set index, and what bug occurs if ignored?",
    options: [
      "0 color bits; 64 KB 4-way VIPT is always synonym-free at 4 KB pages",
      "2 color bits (VA[13:12]); two virtual synonyms mapping the same PA can reside in 4 different L1D sets simultaneously, creating duplicate dirty copies",
      "4 color bits; every tag compare fails on kernel pages",
      "1 color bit; solved automatically by setting Valid=0",
    ],
    correctIdx: 1,
    equation: "Way_Size = 64 KB / 4 = 16 KB > Page_Size (4 KB)  =>  Color_Bits = log2(16 KB / 4 KB) = 2 bits (VA[13:12])",
    rootCause:
      "With 4 KB pages, only VA[11:0] are invariant across VA->PA translation. A 16 KB way needs 14 index+offset bits ([13:0]), so bits [13:12] come from the untranslated VPN. Two virtual addresses aliasing one PA can map to different sets, risking silent data corruption without hardware synonym back-invalidation or 8-way+ associativity (Way <= 4 KB).",
    schematic: "vipt_color_alias",
  },
  {
    id: "q-m6-tso",
    moduleNum: 6,
    moduleName: "Virtual Memory & Cache Interaction",
    topicNum: 62,
    topicAnchor: "t62",
    difficulty: "Fellow",
    title: "Dekker / SB Litmus Test Under x86-TSO",
    scenario:
      "Initial: [x]=0, [y]=0. Core 0 runs { ST [x]=1; LD r1=[y] } while Core 1 runs { ST [y]=1; LD r2=[x] }. Even on coherent x86-TSO hardware with full MESI coherence, both cores can observe (r1==0, r2==0). Why does coherence NOT prevent this?",
    options: [
      "MESI allows dirty writes to remain invisible forever in DRAM",
      "Each core buffers its own store in its private FIFO Store Buffer and speculatively executes the younger load ahead of draining the store to global L1D coherence",
      "Store-to-load forwarding bypasses the wrong variable",
      "TSO permits Store-Store reordering globally",
    ],
    correctIdx: 1,
    equation: "TSO relaxes W -> R (younger read overtakes buffered store); MFENCE / lock xchg drains SB before Load",
    rootCause:
      "Coherence governs ordering on ONE address across caches, whereas Memory Consistency governs multi-address interleaving including CPU Store Buffers. In TSO, each core's younger load reads L1D (seeing 0) while its own older store still sits buffered in its private Store Buffer waiting to acquire M. Inserting MFENCE (or DMB SY on ARM) drains the SB first.",
    schematic: "tso_sb_litmus",
  },
  {
    id: "q-m6-pcid",
    moduleNum: 6,
    moduleName: "Virtual Memory & Cache Interaction",
    topicNum: 57,
    topicAnchor: "t57",
    difficulty: "Principal",
    title: "PCID/ASID Context-Switch Immunity vs. Cross-Core Shootdown",
    scenario:
      "Enabling 12-bit PCID/ASID tags eliminates CR3/TTBR0 context-switch TLB flushes on single-core scheduling. Yet when Thread A frees/unmaps a shared mmap page on Core 0 while Thread B runs on Core 1, what expensive operation is STILL mandatory?",
    options: [
      "Flushing all 8 L1D ways via WBINVD",
      "An inter-processor interrupt (IPI) TLB Shootdown forcing remote cores with matching ASID/PFN to execute INVLPG / TLBI and acknowledge via DSB",
      "Re-hashing all L3 NUCA slices",
      "Resetting the hardware stride prefetcher",
    ],
    correctIdx: 1,
    equation: "Remote Unmap Cost ~ IPI Trap + TLBI/INVLPG Broadcast + DSB Sync (~1,500–4,000 cycles)",
    rootCause:
      "TLBs are NOT hardware-coherent on traditional x86 (or require dedicated DVM broadcast packets on ARM CHI). PCID prevents local stale hits across processes, but cross-core PTE invalidation still requires OS-driven IPI TLB shootdowns (or ARM CHI DVM/Broadcast TLBI) before freeing the physical frame.",
    schematic: "pcid_tlb_shootdown",
  },
];

function QuizSchematic({ kind, verified }: { kind: SchematicKind; verified: boolean }) {
  const accent = verified ? "var(--color-good)" : "var(--color-bad)";
  const badgeText = verified ? "VERIFIED FIX / PATH" : "FAULT / SCENARIO PROBE";

  switch (kind) {
    case "sram_read_upset":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="6T SRAM read upset schematic">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "CR = W_PD / W_AX >= 1.5 keeps Q < V_M" : "Low CR lifts Q=0 above trip point V_M!"}
          </text>
          <rect x="34" y="48" width="90" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
          <text x="79" y="71" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="10" fontFamily="IBM Plex Mono, monospace">BL = 0.55 V</text>
          <path d="M 124 67 L 208 67" stroke={accent} strokeWidth="2.5" />
          <rect x="208" y="48" width="110" height="38" rx="4" fill="var(--color-surface-2)" stroke={accent} />
          <text x="263" y="65" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">AX NMOS (R_AX)</text>
          <text x="263" y="79" textAnchor="middle" fill={accent} fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Divider Current →</text>
          <path d="M 318 67 L 382 67" stroke={accent} strokeWidth="2.5" />
          <circle cx="382" cy="67" r="14" fill="var(--color-surface-2)" stroke={accent} strokeWidth="2" />
          <text x="382" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontWeight="700" fontFamily="IBM Plex Mono, monospace">Q</text>
          <path d="M 396 67 L 456 67" stroke="var(--color-good)" strokeWidth="2.2" />
          <rect x="456" y="48" width="140" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
          <text x="526" y="65" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">PD NMOS → GND</text>
          <text x="526" y="79" textAnchor="middle" fill="var(--color-good)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
            {verified ? "Strong PD holds V_Q < V_M" : "Weak PD -> V_Q > V_M"}
          </text>
        </svg>
      );

    case "ddr_row_miss":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="DDR5 row miss timing">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "tRP (14ns) + tRCD (14ns) + tCAS (14ns) = 42 ns" : "Open Row Conflict inside Bank Group"}
          </text>
          <rect x="34" y="48" width="175" height="36" rx="4" fill="var(--color-bad)" fillOpacity="0.16" stroke="var(--color-bad)" />
          <text x="121" y="70" textAnchor="middle" fill="var(--color-bad)" fontSize="10" fontFamily="IBM Plex Mono, monospace">PRE (tRP = 14 ns)</text>
          <rect x="220" y="48" width="175" height="36" rx="4" fill="var(--color-accent)" fillOpacity="0.16" stroke="var(--color-accent)" />
          <text x="307" y="70" textAnchor="middle" fill="var(--color-accent)" fontSize="10" fontFamily="IBM Plex Mono, monospace">ACT (tRCD = 14 ns)</text>
          <rect x="406" y="48" width="190" height="36" rx="4" fill="var(--color-good)" fillOpacity="0.16" stroke="var(--color-good)" />
          <text x="501" y="70" textAnchor="middle" fill="var(--color-good)" fontSize="10" fontFamily="IBM Plex Mono, monospace">RD (tCAS = 14 ns) → 42ns</text>
        </svg>
      );

    case "blocking_vs_tile":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="GEMM cache tiling footprint">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "3 x 32x32 x 8B = 24 KB <= 32 KB (75% Safe Residency)" : "3 Hot Tiles Competing in 32 KB 8-Way L1D"}
          </text>
          {[
            ["A_tile (32x32)", "8.0 KB", 36, "var(--color-trace-bl)"],
            ["B_tile (32x32)", "8.0 KB", 196, "var(--color-trace-blb)"],
            ["C_tile (32x32)", "8.0 KB", 356, "var(--color-good)"],
            ["Stack + Skew", "8.0 KB Margin", 516, "var(--color-accent)"],
          ].map(([lbl, sz, x, col]) => (
            <g key={String(lbl)}>
              <rect x={Number(x)} y="48" width="108" height="38" rx="4" fill="var(--color-surface-2)" stroke={String(col)} />
              <text x={Number(x) + 54} y="65" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">{lbl}</text>
              <text x={Number(x) + 54} y="79" textAnchor="middle" fill={String(col)} fontSize="9" fontFamily="IBM Plex Mono, monospace">{sz}</text>
            </g>
          ))}
        </svg>
      );

    case "phased_vs_parallel":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Phased L2 lookup">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "Phase 1: 16x Tag -> One-Hot -> Phase 2: Fire ONLY 1 Data Way (-93% Power)" : "Parallel 16-way Data Read Burns 15 Wasted Ways"}
          </text>
          <rect x="34" y="48" width="170" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
          <text x="119" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">C1: 16x Tag + XOR</text>
          <path d="M 204 67 L 264 67" stroke={accent} strokeWidth="2.5" />
          <rect x="264" y="48" width="140" height="38" rx="4" fill="var(--color-surface-2)" stroke={accent} />
          <text x="334" y="71" textAnchor="middle" fill={accent} fontSize="10" fontFamily="IBM Plex Mono, monospace">One-Hot Hit[5]=1</text>
          <path d="M 404 67 L 456 67" stroke="var(--color-good)" strokeWidth="2.5" />
          <rect x="456" y="48" width="150" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
          <text x="531" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="10" fontFamily="IBM Plex Mono, monospace">C2: Read Way 5 Only</text>
        </svg>
      );

    case "tag_overhead":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="SRAM bit budget breakdown">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "97 Metadata Bits / 512 Data Bits (~18.9% Area Overhead)" : "Per-Line SRAM Macro Bit Anatomy"}
          </text>
          <rect x="32" y="48" width="330" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
          <text x="197" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Data Array: 512 bits (8 x 64b QWords)</text>
          <rect x="370" y="48" width="108" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
          <text x="424" y="71" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Tag 28b + 5b Meta</text>
          <rect x="486" y="48" width="122" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
          <text x="547" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">ECC 64b (8x8b)</text>
        </svg>
      );

    case "way_halting":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Way halting 4-bit pre-tag CAM">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "4b Pre-Match Gates 15/16 Mismatched Ways Before Main Sense Amp" : "Pre-Match Guard During Row WL Setup"}
          </text>
          <rect x="34" y="48" width="160" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
          <text x="114" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">4b Pre-Tag CAM∥WL</text>
          <path d="M 194 67 L 244 67" stroke={accent} strokeWidth="2.5" />
          <rect x="244" y="48" width="170" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-bad)" />
          <text x="329" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Mismatch → HALT WL</text>
          <rect x="434" y="48" width="172" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
          <text x="520" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Match → Fire Tag+Data SA</text>
        </svg>
      );

    case "srrip_scan":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="SRRIP scan resistance vs LRU">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "SRRIP Inserts Scan Lines at RRPV=2 (Self-Evict at 3), Protecting RRPV=0 Hot Set" : "16 MB Stream Sweeping Through 4-Way Set"}
          </text>
          {[
            ["W0: Hot A", "RRPV=0 (Safe)", 34, "var(--color-good)"],
            ["W1: Hot B", "RRPV=0 (Safe)", 178, "var(--color-good)"],
            ["W2: Hot C", "RRPV=1 (Safe)", 322, "var(--color-trace-bl)"],
            ["W3: Stream", "RRPV=2→3 Evict", 466, "var(--color-bad)"],
          ].map(([t, s, x, c]) => (
            <g key={String(t)}>
              <rect x={Number(x)} y="48" width="136" height="38" rx="4" fill="var(--color-surface-2)" stroke={String(c)} />
              <text x={Number(x) + 68} y="64" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">{t}</text>
              <text x={Number(x) + 68} y="79" textAnchor="middle" fill={String(c)} fontSize="9" fontFamily="IBM Plex Mono, monospace">{s}</text>
            </g>
          ))}
        </svg>
      );

    case "amat_mlp":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="MLP 4 parallel DRAM misses">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "MLP=4 Overlaps 4x200 cyc Misses -> 50 cyc Effective Penalty/Miss" : "Pointer Chase (MLP=1) vs OoO MSHR Parallel (MLP=4)"}
          </text>
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <rect x="42" y={46 + i * 14} width="260" height="10" rx="2" fill="var(--color-good)" opacity={0.45 + i * 0.14} />
              <text x="316" y={54 + i * 14} fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
                MSHR#{i}: 200 cyc DRAM overlapped
              </text>
            </g>
          ))}
        </svg>
      );

    case "wt_coalesce_hazard":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Write through saturation">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "16 Cores x 4B/cyc = 256 GB/s Chokes L2 Without Write-Coalescing" : "Unmerged Scalar Stores Flooding L2 Bus"}
          </text>
          <rect x="34" y="48" width="160" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-bad)" />
          <text x="114" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">16x Core 4B/cyc</text>
          <path d="M 194 67 L 294 67" stroke="var(--color-bad)" strokeWidth="4" strokeDasharray="6 3" />
          <rect x="294" y="48" width="310" height="38" rx="4" fill="var(--color-bad)" fillOpacity="0.14" stroke="var(--color-bad)" />
          <text x="449" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">L2 Queue Full → Store Buffer Backpressure</text>
        </svg>
      );

    case "lsq_4k_alias":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="LSQ 4K aliasing hazard">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "PA[11:0]=0x080 Match Triggers False Speculative Store-Load Replay" : "0x...1080 vs 0x...9080 (32 KB Apart)"}
          </text>
          <rect x="34" y="48" width="190" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
          <text x="129" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">ST 0x...1[080]</text>
          <rect x="242" y="48" width="160" height="38" rx="4" fill="var(--color-bad)" fillOpacity="0.16" stroke="var(--color-bad)" />
          <text x="322" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">CMP [11:0] == 0x080!</text>
          <rect x="420" y="48" width="186" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
          <text x="513" y="71" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">LD 0x...9[080] Replay!</text>
        </svg>
      );

    case "bank_conflict":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="L1D bank conflict">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "Both PA[5:3] == 0b001 Collide on Bank 1 (1R1W Port)" : "Dual SIMD Load Port Arbitration"}
          </text>
          <rect x="34" y="48" width="170" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
          <text x="119" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">LD0 0x1008 → Bank 1</text>
          <rect x="224" y="48" width="170" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-bad)" />
          <text x="309" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">LD1 0x1048 → Bank 1</text>
          <rect x="414" y="48" width="192" height="38" rx="4" fill="var(--color-bad)" fillOpacity="0.16" stroke="var(--color-bad)" />
          <text x="510" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Bank 1 Busy → LD1 Stalls</text>
        </svg>
      );

    case "secded_mbu":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="4-way bit interleaving for MBU">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "MUX4 Interleaving Turns 2-Bit Burst Into 2 Independent 1-Bit SECDED Fixes" : "Adjacent Neutron Upset Across Physical Columns"}
          </text>
          {["W0[0]", "W1[0]", "W2[0]", "W3[0]", "W0[1]", "W1[1]"].map((cell, i) => {
            const hit = i === 1 || i === 2;
            return (
              <g key={cell}>
                <rect x={42 + i * 94} y="48" width="84" height="38" rx="4" fill={hit ? "var(--color-accent)" : "var(--color-surface-2)"} fillOpacity={hit ? 0.2 : 1} stroke={hit ? "var(--color-accent)" : "var(--color-border)"} />
                <text x={84 + i * 94} y="66" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">{cell}</text>
                <text x={84 + i * 94} y="80" textAnchor="middle" fill={hit ? "var(--color-good)" : "var(--color-muted)"} fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
                  {hit ? "1b Fixed!" : "Clean"}
                </text>
              </g>
            );
          })}
        </svg>
      );

    case "nuca_slice_hash":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="NUCA slice XOR hashing">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "XOR PA Hash Uniformly Distributes Sequential Lines Across All L3/HN-F Tiles" : "Linear Mapping vs XOR Slice Hashing"}
          </text>
          <rect x="34" y="48" width="160" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
          <text x="114" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Seq 64B PA[39:6]</text>
          <path d="M 194 67 L 244 67" stroke={accent} strokeWidth="2.5" />
          <rect x="244" y="48" width="124" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
          <text x="306" y="71" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">XOR Hash Tree</text>
          <rect x="394" y="48" width="212" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
          <text x="500" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Slice 0..31 Balanced Mesh</text>
        </svg>
      );

    case "nine_back_inv":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Inclusion back-invalidation">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "Inclusive L3 Victim Forces SnpUnique Back-Invalidation of Hot L1D M Line" : "Strict Inclusion Victim vs Hot Private L1D"}
          </text>
          <rect x="34" y="48" width="160" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-bad)" />
          <text x="114" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">L3 Evicts X (Conflict)</text>
          <path d="M 194 67 L 264 67" stroke="var(--color-bad)" strokeWidth="2.5" />
          <rect x="264" y="48" width="170" height="38" rx="4" fill="var(--color-bad)" fillOpacity="0.16" stroke="var(--color-bad)" />
          <text x="349" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">SnpUnique Back-Inv →</text>
          <rect x="454" y="48" width="152" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
          <text x="530" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">C0 L1D Flush + Stall</text>
        </svg>
      );

    case "false_sharing_mesh":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="False sharing ping-pong">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "rx(+0x00) & tx(+0x04) Share 64B Line → Endless M ↔ I Mesh RFO Ping-Pong" : "False Sharing Across Two Cores"}
          </text>
          <rect x="34" y="48" width="150" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-bad)" />
          <text x="109" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">C0 Write +0x00 (M)</text>
          <path d="M 184 61 L 456 61" stroke="var(--color-bad)" strokeWidth="2.2" />
          <path d="M 456 75 L 184 75" stroke="var(--color-accent)" strokeWidth="2.2" />
          <text x="320" y="57" textAnchor="middle" fill="var(--color-bad)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">RFO / SnpUnique Bounce (45–90 cyc)</text>
          <rect x="456" y="48" width="150" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
          <text x="531" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">C1 Write +0x04 (I→M)</text>
        </svg>
      );

    case "vipt_color_alias":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="VIPT 2 color bits hazard">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "VA[13:12] Leaks 2 Color Bits → 4 Potential Colliding L1D Sets per PA" : "64 KB 4-Way VIPT @ 4 KB Pages"}
          </text>
          <rect x="34" y="48" width="128" height="38" rx="4" fill="var(--color-bad)" fillOpacity="0.18" stroke="var(--color-bad)" />
          <text x="98" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Color VA[13:12]</text>
          <rect x="172" y="48" width="220" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
          <text x="282" y="71" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Page Offset Idx VA[11:6]</text>
          <rect x="402" y="48" width="204" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
          <text x="504" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">8-Way Shrinks Way to 8/4 KB</text>
        </svg>
      );

    case "tso_sb_litmus":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="TSO Store Buffer litmus test">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "Private FIFO Store Buffers Let Younger Loads Bypass Older Buffered Stores → (0,0)" : "TSO Store-Load Bypass"}
          </text>
          <rect x="34" y="48" width="250" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
          <text x="159" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">C0: ST [x]=1 in SB; LD [y]→0</text>
          <rect x="356" y="48" width="250" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
          <text x="481" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">C1: ST [y]=1 in SB; LD [x]→0</text>
        </svg>
      );

    case "pcid_tlb_shootdown":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="TLB shootdown IPI">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "munmap() Requires Cross-Core IPI + INVLPG/TLBI + Sync (~2,000+ cyc)" : "Non-Coherent Private TLBs"}
          </text>
          <rect x="34" y="48" width="160" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
          <text x="114" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">C0 Unmap → IPI</text>
          <path d="M 194 67 L 264 67" stroke="var(--color-bad)" strokeWidth="2.4" />
          <rect x="264" y="48" width="170" height="38" rx="4" fill="var(--color-bad)" fillOpacity="0.14" stroke="var(--color-bad)" />
          <text x="349" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">C1..CN INVLPG + DSB</text>
          <rect x="454" y="48" width="152" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
          <text x="530" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Ack → Free PFN</text>
        </svg>
      );
  }
}

const STORAGE_KEY = "st-principal-quiz-v1";

export function PrincipalQuiz({ onJumpToTopic }: { onJumpToTopic: (anchor: string) => void }) {
  const [modFilter, setModFilter] = useState<number>(0); // 0 = All
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, number>;
        if (parsed && typeof parsed === "object") setAnswers(parsed);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const persistAnswers = (next: Record<string, number>) => {
    setAnswers(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const filtered = useMemo(
    () => (modFilter === 0 ? QUESTIONS : QUESTIONS.filter((q) => q.moduleNum === modFilter)),
    [modFilter],
  );

  const safeIdx = Math.min(qIndex, Math.max(0, filtered.length - 1));
  const cur = filtered[safeIdx] ?? QUESTIONS[0];
  const selected = answers[cur.id];
  const isAnswered = typeof selected === "number";
  const isCorrect = isAnswered && selected === cur.correctIdx;

  const stats = useMemo(() => {
    let totalAnswered = 0;
    let totalCorrect = 0;
    const perMod: Record<number, { total: number; answered: number; correct: number }> = {
      1: { total: 0, answered: 0, correct: 0 },
      2: { total: 0, answered: 0, correct: 0 },
      3: { total: 0, answered: 0, correct: 0 },
      4: { total: 0, answered: 0, correct: 0 },
      5: { total: 0, answered: 0, correct: 0 },
      6: { total: 0, answered: 0, correct: 0 },
    };
    for (const q of QUESTIONS) {
      perMod[q.moduleNum].total += 1;
      const a = answers[q.id];
      if (typeof a === "number") {
        totalAnswered += 1;
        perMod[q.moduleNum].answered += 1;
        if (a === q.correctIdx) {
          totalCorrect += 1;
          perMod[q.moduleNum].correct += 1;
        }
      }
    }
    return { totalAnswered, totalCorrect, perMod };
  }, [answers]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 md:px-8">
      {/* Header summary */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="font-mono text-xs tracking-[0.16em] text-accent uppercase">
            Principal Verification Bench · 18 Silicon Scenarios · Modules 1–6
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-fg md:text-3xl">
            Architectural Quiz &amp; Immediate Schematic Verification
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Diagnose timing corners, bit-budgets, coherence races, and memory-model litmus bugs. Selecting an option immediately verifies the hardware schematic and first-principles equation.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="rounded-md border border-border bg-surface px-3.5 py-2 text-right font-mono">
            <p className="text-[0.65rem] text-muted uppercase">Verified Score</p>
            <p className="text-base font-semibold text-fg tabular-nums">
              {stats.totalCorrect} / {QUESTIONS.length}{" "}
              <span className="text-xs text-muted">({stats.totalAnswered} tried)</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              persistAnswers({});
              setQIndex(0);
            }}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-surface-2 px-3 text-xs font-mono text-fg hover:border-accent"
          >
            <RotateCcw className="size-3.5" />
            Reset Exam
          </button>
        </div>
      </div>

      {/* Module filter segmented controls */}
      <div className="mt-5 flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-surface p-1.5">
        <button
          type="button"
          onClick={() => {
            setModFilter(0);
            setQIndex(0);
          }}
          className={`min-h-9 rounded px-3 font-mono text-xs transition-colors ${
            modFilter === 0 ? "bg-accent text-accent-fg font-semibold" : "text-muted hover:text-fg"
          }`}
        >
          All Modules ({QUESTIONS.length})
        </button>
        {[1, 2, 3, 4, 5, 6].map((m) => {
          const pm = stats.perMod[m];
          return (
            <button
              key={m}
              type="button"
              onClick={() => {
                setModFilter(m);
                setQIndex(0);
              }}
              className={`min-h-9 rounded px-3 font-mono text-xs transition-colors tabular-nums ${
                modFilter === m ? "bg-accent text-accent-fg font-semibold" : "text-muted hover:text-fg"
              }`}
            >
              M{m} ({pm.correct}/{pm.total})
            </button>
          );
        })}
      </div>

      {/* Question selector strip */}
      <div className="mt-4 flex flex-wrap gap-1.5">
        {filtered.map((q, idx) => {
          const ans = answers[q.id];
          const done = typeof ans === "number";
          const ok = done && ans === q.correctIdx;
          const active = idx === safeIdx;
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => setQIndex(idx)}
              className={`min-h-9 rounded border px-2.5 font-mono text-xs transition-colors tabular-nums ${
                active
                  ? "border-accent bg-accent/15 text-fg font-semibold"
                  : done
                    ? ok
                      ? "border-good/50 bg-good/10 text-good"
                      : "border-bad/50 bg-bad/10 text-bad"
                    : "border-border bg-surface text-muted hover:text-fg"
              }`}
            >
              Q{idx + 1} · T{String(q.topicNum).padStart(2, "0")}
            </button>
          );
        })}
      </div>

      {/* Active Scenario Card */}
      <article className="mt-5 rounded-lg border border-border bg-surface p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-muted">
          <span>
            Module {cur.moduleNum}: {cur.moduleName} · Topic {String(cur.topicNum).padStart(2, "0")} · {cur.difficulty} Level
          </span>
          <span className="tabular-nums">
            Scenario {safeIdx + 1} of {filtered.length}
          </span>
        </div>

        <h2 className="mt-2 text-xl font-semibold text-fg">{cur.title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-fg/95 md:text-[0.97rem]">{cur.scenario}</p>

        {/* Interactive / Verification Schematic */}
        <div className="mt-4">
          <QuizSchematic kind={cur.schematic} verified={isAnswered} />
        </div>

        {/* Multiple choice options */}
        <div className="mt-5 space-y-2.5" role="radiogroup" aria-label={cur.title}>
          {cur.options.map((opt, idx) => {
            const picked = selected === idx;
            const rightOpt = idx === cur.correctIdx;
            let tone = "border-border bg-bg text-fg hover:border-accent";
            if (isAnswered) {
              if (rightOpt) tone = "border-good bg-good/10 text-fg";
              else if (picked) tone = "border-bad bg-bad/10 text-fg";
              else tone = "border-border bg-bg/60 text-muted opacity-75";
            }
            return (
              <button
                key={opt}
                type="button"
                onClick={() => persistAnswers({ ...answers, [cur.id]: idx })}
                className={`flex w-full min-h-12 items-start gap-3 rounded-md border px-4 py-3 text-left text-sm transition-colors ${tone}`}
              >
                <span className="mt-0.5 shrink-0 font-mono text-xs font-semibold text-accent">
                  {String.fromCharCode(65 + idx)}.
                </span>
                <span className="flex-1 leading-relaxed">{opt}</span>
                {isAnswered && rightOpt ? (
                  <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-semibold text-good">
                    <CheckCircle2 className="size-4" />
                    PASS
                  </span>
                ) : null}
                {isAnswered && picked && !rightOpt ? (
                  <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-semibold text-bad">
                    <XCircle className="size-4" />
                    FAIL
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Immediate Verification Feedback */}
        {isAnswered ? (
          <div
            className={`mt-5 rounded-lg border p-4 ${
              isCorrect ? "border-good/50 bg-good/10" : "border-bad/50 bg-bad/10"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className={`inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase ${isCorrect ? "text-good" : "text-bad"}`}>
                {isCorrect ? <CheckCircle2 className="size-4" /> : <ShieldAlert className="size-4" />}
                {isCorrect ? "Verified — Silicon Root Cause Confirmed" : "Mismatch — Review Architectural Invariant"}
              </p>
              <button
                type="button"
                onClick={() => onJumpToTopic(cur.topicAnchor)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded border border-border bg-surface px-3 font-mono text-xs text-fg hover:border-accent"
              >
                Open Topic {String(cur.topicNum).padStart(2, "0")}
                <ArrowRight className="size-3.5" />
              </button>
            </div>
            <p className="mt-2 rounded border border-border bg-bg px-3 py-2 font-mono text-xs text-accent">
              {cur.equation}
            </p>
            <p className="mt-2.5 text-sm leading-relaxed text-fg">{cur.rootCause}</p>
          </div>
        ) : null}

        {/* Navigation footer */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <button
            type="button"
            disabled={safeIdx === 0}
            onClick={() => setQIndex((i) => Math.max(0, i - 1))}
            className="min-h-11 rounded-md border border-border bg-surface-2 px-4 text-sm text-fg disabled:opacity-40"
          >
            Previous Scenario
          </button>
          <button
            type="button"
            onClick={() => {
              if (safeIdx < filtered.length - 1) setQIndex((i) => i + 1);
              else setQIndex(0);
            }}
            className="min-h-11 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg"
          >
            {safeIdx < filtered.length - 1 ? "Next Scenario" : "Loop to First"}
          </button>
        </div>
      </article>
    </div>
  );
}
