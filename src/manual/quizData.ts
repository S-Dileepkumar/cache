export type QuizLevel = "Staff" | "Principal" | "Fellow";

export type SchematicKind =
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
  | "pcid_tlb_shootdown"
  | "sram_snm_butterfly"
  | "ddr5_per_bank_ref"
  | "roofline_bw_wall"
  | "skewed_assoc"
  | "way_pred_replay"
  | "dm_vs_2way"
  | "drrip_set_duel"
  | "crit_word_first"
  | "nontemporal_memset"
  | "sq_bloom_cam"
  | "mshr_exhaust"
  | "prefetch_page_clip"
  | "chi_vc_deadlock"
  | "sf_evict_backinv"
  | "victim_cache_swap"
  | "arm_ldar_stlr"
  | "page_walk_cache"
  | "thp_tlb_reach"
  | "hbm4_2048b"
  | "cxl3_bi_snp"
  | "ucie_vc_flow"
  | "smem_bank_pad"
  | "spectre_rob_lfb"
  | "cat_mte_isolation"
  | "ras_poison_srar"
  | "roofline_ridge_shift"
  | "numa_stride_pad";

export interface QuizQuestion {
  id: string;
  moduleNum: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
  moduleName: string;
  topicNum: number;
  topicAnchor: string;
  difficulty: QuizLevel;
  title: string;
  scenario: string;
  options: [string, string, string, string];
  correctIdx: number;
  equation: string;
  rootCause: string;
  schematic: SchematicKind;
}

export const ROUND_1_QUESTIONS: QuizQuestion[] = [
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
    difficulty: "Staff",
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

export const ROUND_2_QUESTIONS: QuizQuestion[] = [
  {
    id: "q2-m1-snm",
    moduleNum: 1,
    moduleName: "Memory Fundamentals",
    topicNum: 3,
    topicAnchor: "t03",
    difficulty: "Fellow",
    title: "6T SRAM Hold vs. Read Static Noise Margin (SNM) Collapse",
    scenario:
      "An L1D 6T bitcell measures 210 mV Hold SNM with WL=0, yet Read SNM plunges to 95 mV the moment WL rises to VDD. Why does asserting the Wordline cut noise margin in half inside the butterfly curve?",
    options: [
      "Precharge PMOS pulls both internal storage nodes Q and Qb simultaneously to GND",
      "The active Access NMOS pulls the 0-side storage node upward toward VDD, compressing the inverter Voltage Transfer Curve knee toward V_M",
      "Sense-amp positive feedback leaks directly through the bitline capacitance during precharge",
      "NMOS body bias switches from reverse to forward conduction whenever WL=1",
    ],
    correctIdx: 1,
    equation: "SNM_read ~ 0.45 * SNM_hold  (BL @ VDD -> AX NMOS voltage-divides node Q=0 upward, shrinking VTC eye)",
    rootCause:
      "During Hold (WL=0), the cross-coupled inverters are isolated and swing full-rail, maximizing the inscribed butterfly square. During Read (WL=1), current flows from precharged BL through AX into the 0-node PD NMOS, raising V_Q and shifting the inverter trip knee inward (often mitigated with read-assist wordline underdrive or 8T decoupled read ports).",
    schematic: "sram_snm_butterfly",
  },
  {
    id: "q2-m1-refresh",
    moduleNum: 1,
    moduleName: "Memory Fundamentals",
    topicNum: 5,
    topicAnchor: "t05",
    difficulty: "Principal",
    title: "DDR5 Same-Bank Refresh (REFpb) vs. All-Bank Refresh Stall",
    scenario:
      "High-density 32 Gb DDR5 DRAM dies suffer tRFCab = 410 ns when refreshing all banks together, starving latency-critical LLC misses every tREFI = 3.9 us. How does DDR5 Same-Bank Refresh (REFsb) recover effective rank concurrency?",
    options: [
      "It eliminates capacitor leakage so DRAM never needs refresh pulses",
      "REFsb refreshes one target bank per bank group concurrently while all other banks across those bank groups continue serving active reads/writes",
      "It stores DRAM refresh tables inside the CPU L1D",
      "It doubles CAS latency to hide tRFC completely",
    ],
    correctIdx: 1,
    equation: "All-Bank Stall = 100% rank blocked for tRFCab;  Same-Bank = (N_BG - 1) / N_BG banks remain schedulable",
    rootCause:
      "All-Bank Refresh (REFab) freezes every bank in the rank simultaneously. DDR5's per-bank / same-bank refresh (REFsb) isolates the refresh charge-pump wordline sweep to one bank per bank group, allowing memory controller FR-FCFS schedulers to keep servicing pending hits/misses on sibling banks.",
    schematic: "ddr5_per_bank_ref",
  },
  {
    id: "q2-m1-stream",
    moduleNum: 1,
    moduleName: "Memory Fundamentals",
    topicNum: 6,
    topicAnchor: "t06",
    difficulty: "Staff",
    title: "Roofline Bandwidth Wall: Arithmetic Intensity Cap",
    scenario:
      "A vector SAXPY-like streaming kernel performs 2 FLOPs per 16 bytes loaded from DRAM (AI = 0.125 FLOP/B) on a CPU rated at 3,200 GFLOP/s peak compute and 100 GB/s sustained DRAM bandwidth. What is the hard hardware ceiling on sustained compute?",
    options: [
      "3,200 GFLOP/s (CPU compute ports run at full peak)",
      "12.5 GFLOP/s (0.125 FLOP/B * 100 GB/s = 12.5 GFLOP/s; strictly memory-bandwidth bound)",
      "800 GFLOP/s (limited by L1D 4-cycle latency)",
      "100 GFLOP/s (1 FLOP per GB/s)",
    ],
    correctIdx: 1,
    equation: "Perf_max = min(Peak_Compute, AI * Peak_BW) = min(3200, 0.125 * 100) = 12.5 GFLOP/s  (Ridge Point = 32 FLOP/B)",
    rootCause:
      "With a Roofline ridge point of 3200 / 100 = 32 FLOP/B, any kernel with AI = 0.125 FLOP/B sits far below the ridge on the memory-bound slope. Over 99.6% of SIMD ALU slots sit stalled waiting on DRAM bytes unless data reuse is raised via cache blocking.",
    schematic: "roofline_bw_wall",
  },
  {
    id: "q2-m2-skew",
    moduleNum: 2,
    moduleName: "Cache Fundamentals",
    topicNum: 14,
    topicAnchor: "t14",
    difficulty: "Fellow",
    title: "2-Way Skewed-Associative Cache Conflict Immunity",
    scenario:
      "A scientific code traverses a matrix with a power-of-two stride hitting 4 addresses that all share identical standard index bits. On a 2-way Set-Associative cache all 4 thrash 1 set (0% hits), yet a 2-way Skewed-Associative cache achieves >75% hits. Why?",
    options: [
      "Skewed caches physically double total SRAM cell count",
      "Each way uses a distinct inter-bank XOR skew hash f_0(addr) != f_1(addr), scattering addresses that collide in Way 0 into completely unrelated sets in Way 1",
      "Way 0 becomes a victim FIFO while Way 1 is direct-mapped",
      "Skewed caches disable tag comparison on odd strides",
    ],
    correctIdx: 1,
    equation: "Idx_Way0 = f_0(Addr);  Idx_Way1 = f_1(Addr)  =>  f_0(A)==f_0(B) implies f_1(A)!=f_1(B) with high probability",
    rootCause:
      "Standard set-associativity feeds identical index bits into all ways, so power-of-two strides always contend for the same N slots. Skewed-associative caches compute independent permutation hashes per way—giving effective conflict resilience comparable to 4-way or 8-way associativity at 2-way hardware cost.",
    schematic: "skewed_assoc",
  },
  {
    id: "q2-m2-waypred",
    moduleNum: 2,
    moduleName: "Cache Fundamentals",
    topicNum: 17,
    topicAnchor: "t17",
    difficulty: "Principal",
    title: "Way-Prediction Misspeculation Replay vs. Energy Cut",
    scenario:
      "A high-frequency 16-way L1D uses an MRU/XOR Way Predictor (92% accurate) to speculatively activate only 1 Data RAM way alongside the 16-way Tag compare. What happens on the 8% of hits where the predicted way misses, yet another way holds the tag?",
    options: [
      "The access is treated as an L1 miss and fetched again from DRAM",
      "Tag comparators detect hit in Way K != Predicted; hardware issues a 1–2 cycle structural replay pulsing ONLY Way K's Data RAM",
      "Both lines are invalidated to prevent synonym corruption",
      "All 16 ways automatically stay permanently enabled afterward",
    ],
    correctIdx: 1,
    equation: "Avg_Lat = 4 + 0.08*(2) = 4.16 cyc;  Avg_Data_Energy = (0.92*1 + 0.08*2)/16 ~ 6.75% of parallel read!",
    rootCause:
      "Way prediction preserves L1D single-phase hit latency on 92% of accesses while cutting Data RAM bitline energy by ~14x. The remaining 8% false predictions still resolve cleanly in the parallel Tag array, triggering a cheap local Data-way re-read rather than an L2 miss.",
    schematic: "way_pred_replay",
  },
  {
    id: "q2-m2-direct",
    moduleNum: 2,
    moduleName: "Cache Fundamentals",
    topicNum: 12,
    topicAnchor: "t12",
    difficulty: "Staff",
    title: "Direct-Mapped vs. 2-Way Set-Associative Ping-Pong",
    scenario:
      "A tight inner loop alternates loads between A (PA 0x0000_0040) and B (PA 0x0000_8040, 32 KB apart) in a 32 KB cache with 64 B lines. Compare steady-state hit rate under Direct-Mapped (1-way) vs. 2-Way Set-Associative.",
    options: [
      "Both caches achieve 100% hit rate because 2 lines easily fit in 32 KB",
      "Direct-Mapped drops to 0% hits (both map to Set 1 and evict each other every iteration); 2-Way jumps to 100% hits (coexisting in Set 1 Way 0 & Way 1)",
      "Direct-Mapped hits 50% and 2-Way hits 50%",
      "2-Way fails because index bit 14 differs",
    ],
    correctIdx: 1,
    equation: "1-Way: Idx = Addr[14:6] = 1 for both (0% Hit);  2-Way: Idx = Addr[13:6] = 1 (Way 0 + Way 1 -> 100% Hit)",
    rootCause:
      "In a 32 KB direct-mapped cache (512 sets, bits [14:6]), addresses separated by 32 KB share identical index bits and relentlessly overwrite the single slot (classic conflict miss). Adding just 2-way associativity halves sets to 256 (bits [13:6]) and gives two slots per set, eliminating the 2-address thrash completely.",
    schematic: "dm_vs_2way",
  },
  {
    id: "q2-m3-drrip",
    moduleNum: 3,
    moduleName: "Cache Operations & Policies",
    topicNum: 23,
    topicAnchor: "t23",
    difficulty: "Fellow",
    title: "DRRIP Dynamic Set-Dueling Between SRRIP & BIP",
    scenario:
      "An LLC serves two alternating workloads: one has a working set of 1.2x LLC size (thrashing under pure SRRIP), while the other is scan-heavy with reusable hot keys. How does Dynamic RRIP (DRRIP) prevent catastrophic thrash in BOTH phases?",
    options: [
      "It randomly flips every line's dirty bit",
      "It dedicates ~32 sample sets to always run SRRIP and ~32 sets to BIP (inserting RRPV=3 ~97% of the time), steering a 10-bit PSEL counter to select the winning policy for all follower sets",
      "It disables cache eviction when miss rate exceeds 50%",
      "It forces all misses directly to DRAM",
    ],
    correctIdx: 1,
    equation: "Miss in SRRIP-Sample => PSEL++;  Miss in BIP-Sample => PSEL--;  Follower uses MSB(PSEL) (BIP if < 512 else SRRIP)",
    rootCause:
      "When working set exceeds LLC capacity (>100%), SRRIP thrashes at 0% hit rate, whereas Bimodal Insertion (BIP) retains a small fraction of lines at RRPV=2 while inserting most at RRPV=3. DRRIP uses lightweight Set-Dueling (~64 sample sets + 1 10-bit PSEL saturating counter) to adopt whichever policy generates fewer misses in real time.",
    schematic: "drrip_set_duel",
  },
  {
    id: "q2-m3-critword",
    moduleNum: 3,
    moduleName: "Cache Operations & Policies",
    topicNum: 26,
    topicAnchor: "t26",
    difficulty: "Principal",
    title: "Critical-Word-First + Early Restart Pipeline Wakeup",
    scenario:
      "A 64 B cache line transfers from L2 to L1D over a 16 B/cycle fill bus (4 data beats: Beat 0 [+0x00], Beat 1 [+0x10], Beat 2 [+0x20], Beat 3 [+0x30]). A missing load demands +0x28 (in Beat 2). How many fill cycles are saved with Critical-Word-First + Early Restart?",
    options: [
      "0 cycles; L1D cannot wake the ROB until all 64 bytes pass ECC check",
      "2 cycles saved: L2 rotates Beat 2 (+0x20..+0x2F) to transmit FIRST, waking the stalled load immediately on Beat 1 while Beats 3,0,1 stream in the background",
      "4 cycles saved (0-cycle fill transfer)",
      "Only 1 byte is transferred instead of 64 bytes",
    ],
    correctIdx: 1,
    equation: "Natural Order Wakeup = Beat 3 (Cycle 3);  CWF + Early Restart Wakeup = Beat 1 (Cycle 1) => 2 cycles saved",
    rootCause:
      "Without Critical-Word-First, a load targeting +0x28 stalls through Beats 0 and 1 before receiving its QWord on Cycle 3 (or Cycle 4 without Early Restart). CWF sends the requested 16 B beat first with wrap-around order, bypassing it straight to the ROB/PRF while the Line Fill Buffer collects the remaining beats.",
    schematic: "crit_word_first",
  },
  {
    id: "q2-m3-memset",
    moduleNum: 3,
    moduleName: "Cache Operations & Policies",
    topicNum: 24,
    topicAnchor: "t24",
    difficulty: "Staff",
    title: "Write-Allocate RFO Waste During Large Buffer Zeroing",
    scenario:
      "Zeroing a cold 128 MB tensor buffer via normal stores on a Write-Back + Write-Allocate cache triggers 128 MB of useless Read-For-Ownership (RFO) DRAM reads before every line is overwritten. Which microarchitectural optimization eliminates those 128 MB reads?",
    options: [
      "Switching L1D to Write-Through with 1-entry Store Buffer",
      "Non-Temporal streaming stores (MOVNTI/STNP) via Write-Combining Buffers OR whole-line zero instructions (DC ZVA / CLZERO) that allocate a zeroed M line directly",
      "Increasing associative ways from 8 to 16",
      "Disabling hardware page walks",
    ],
    correctIdx: 1,
    equation: "Normal Memset BW = 128 MB Read (RFO) + 128 MB Writeback = 256 MB;  Zero-Alloc / NT = 128 MB Write (2x faster!)",
    rootCause:
      "Because scalar stores don't signal full-line overwrite intent, standard Write-Allocate must fetch old DRAM data first to preserve untouched bytes. Write-Combining non-temporal stores merge full 64 B writes and stream straight to memory without polluting caches, while DC ZVA / CLZERO directly create a valid Modified zeroed line.",
    schematic: "nontemporal_memset",
  },
  {
    id: "q2-m4-sqbloom",
    moduleNum: 4,
    moduleName: "Cache Microarchitecture",
    topicNum: 34,
    topicAnchor: "t34",
    difficulty: "Fellow",
    title: "72-Entry Store-Queue Timing vs. Speculative Disambiguation",
    scenario:
      "An aggressive OoO core retires 6 instructions/cycle with a 72-entry Store Queue (SQ) and 3 load ports. Why cannot each load run an exact 48-bit age-ordered associative CAM search across all 72 SQ entries within a single 5 GHz execution cycle?",
    options: [
      "Store Queue entries do not contain virtual addresses",
      "A 3-ported 72 x 48-bit CAM + priority age-encoder exceeds single-cycle RC/gate delay (~200 ps); cores use hashed partial-address checks + Store-Set predictors for fast speculative forward, re-verifying at retire",
      "DRAM does not allow 3 loads per cycle",
      "Store-to-load forwarding only applies to floating-point registers",
    ],
    correctIdx: 1,
    equation: "3 ports * 72 entries * 48b CAM = 10,368 match transistors/cycle => split fast [11:0] probe + Store-Set Predictor",
    rootCause:
      "Full-width multi-ported CAMs with youngest-older-than-load priority trees blow power and 200 ps clock budgets. Modern cores index a tiny Store-Set / MDP predictor in parallel with AGU/L1D, checking only `[11:0]` fast matchlines early and deferring full PA verification against younger/older ordering violations.",
    schematic: "sq_bloom_cam",
  },
  {
    id: "q2-m4-mshr",
    moduleNum: 4,
    moduleName: "Cache Microarchitecture",
    topicNum: 35,
    topicAnchor: "t35",
    difficulty: "Principal",
    title: "MSHR Structural Exhaustion & Replay-Queue Throttling",
    scenario:
      "An L1D holds 12 MSHRs (Miss Status Holding Registers). An unrolled sparse gather fires 16 misses to 16 distinct cache lines in 8 cycles. What happens on miss #13 when all 12 MSHRs are occupied?",
    options: [
      "Miss #13 silently overwrites MSHR #0",
      "MSHR allocation NACKs miss #13 into the Replay Queue (or stalls Load Queue dispatch), holding back new miss allocation until an L2 fill retires an active MSHR",
      "The core dynamically switches MSHR #12 into a 2-line buffer",
      "Miss #13 is converted into a synchronous page fault",
    ],
    correctIdx: 1,
    equation: "Max Outstanding Distinct Line Misses = N_MSHR (12);  Miss #13 -> Structural Stall until L2 Fill frees slot",
    rootCause:
      "While secondary misses to the SAME 64 B line coalesce inside an existing MSHR sub-entry, misses to DISTINCT lines each require a primary MSHR + Line Fill Buffer. Once all 12 MSHRs are active, non-blocking execution hits a structural hazard and must stall/replay new miss allocations.",
    schematic: "mshr_exhaust",
  },
  {
    id: "q2-m4-prefetch",
    moduleNum: 4,
    moduleName: "Cache Microarchitecture",
    topicNum: 39,
    topicAnchor: "t39",
    difficulty: "Staff",
    title: "Why Hardware Stride Prefetchers Clip at 4 KB Page Boundaries",
    scenario:
      "A sequential L1D stride prefetcher (+64 B) tracks accesses up to VA 0x7FFF_0000_0FC0 and calculates the next address 0x7FFF_0000_1000. Why does the prefetcher suppress issuing this prefetch across the 4 KB boundary?",
    options: [
      "Cache sets cannot wrap past offset 0xFC0",
      "Crossing a 4 KB page boundary enters a new Virtual Page whose PFN is unknown without a dTLB lookup; physical contiguity is NOT guaranteed and the next page may be unmapped or MMIO",
      "Stride +64 B only works for odd cache lines",
      "L2 cache refuses addresses ending in 0x000",
    ],
    correctIdx: 1,
    equation: "PFN(VA + 4 KB) != PFN(VA) + 1 in general => Physical/L2 prefetchers MUST stop at [11:0] == 0xFC0",
    rootCause:
      "Inside a single 4 KB page, physical addresses are guaranteed contiguous. Across a page boundary, virtual-to-physical mapping can jump to an unrelated DRAM frame, a swapped-out page, or non-cacheable MMIO—so physical prefetchers stop at the page edge while VA-domain L1 prefetchers must query dTLB first.",
    schematic: "prefetch_page_clip",
  },
  {
    id: "q2-m5-deadlock",
    moduleNum: 5,
    moduleName: "Advanced Cache Architecture",
    topicNum: 48,
    topicAnchor: "t48",
    difficulty: "Fellow",
    title: "Breaking Coherence Protocol Deadlock via Virtual Channels",
    scenario:
      "On a shared single-FIFO ring network carrying Requests, Snoops, and Responses together, 16 cores simultaneously issue ReadUnique requests. The ring freezes permanently even though buffer space exists at every router's output—why does AMBA CHI mandate 4 separate Virtual Channels?",
    options: [
      "Virtual channels compress 64 B cache lines into 16 B",
      "Stalled REQ flits block younger DAT/RSP completion flits behind them in a shared queue (cyclic dependency); separate REQ < SNP < DAT < RSP VCs guarantee sink-draining responses never wait on blocked requests",
      "Virtual channels allow cores to skip SnpUnique checks",
      "Each VC runs at 4x higher clock frequency",
    ],
    correctIdx: 1,
    equation: "Deadlock Cycle: REQ blocks -> awaits SNP -> awaits DAT/RSP -> blocked behind REQ!  VCs enforce DAG: REQ -> SNP -> DAT/RSP",
    rootCause:
      "Protocol deadlock occurs when message classes depend on each other to make progress while sharing head-of-line blocking buffers. Separating `REQ`, `SNP`, `DAT`, and `RSP` onto independent Virtual Channels ensures completion flits (`DAT`/`RSP`) always have a guaranteed escape path to drain the Home Node POCQ.",
    schematic: "chi_vc_deadlock",
  },
  {
    id: "q2-m5-sfevict",
    moduleNum: 5,
    moduleName: "Advanced Cache Architecture",
    topicNum: 49,
    topicAnchor: "t49",
    difficulty: "Principal",
    title: "Snoop Filter Capacity Eviction Back-Invalidation",
    scenario:
      "A 64-core server uses a Non-Inclusive L3 paired with a dedicated 4-way Snoop Filter (directory) tracking private L1/L2 ownership. Suppose the Snoop Filter set fills up and evicts the tracking entry for clean Shared line Y still cached in Core 3 and Core 9's L1Ds. What MUST happen?",
    options: [
      "Drop Y silently from the Snoop Filter; Core 3 and Core 9 keep reading Y",
      "The HN-F MUST send SnpUnique back-invalidations to Core 3 and Core 9 (clearing their private L1/L2 copies) BEFORE reusing the Snoop Filter slot",
      "Migrate Y's tracking bits into DRAM ECC bits",
      "Promote Y to Modified in all 64 cores",
    ],
    correctIdx: 1,
    equation: "SF Track Invariant: No line may exist in private L1/L2 without an SF entry => SF Evict(Y) forces SnpUnique(Sharers)",
    rootCause:
      "If the Snoop Filter forgot that Core 3 cached Y, a future writer on Core 12 would receive a false SF Miss and write Y without invalidating Core 3—violating SWMR coherence! Therefore, Snoop Filter eviction triggers back-invalidations just like strict inclusion, which is why modern servers over-provision Snoop Filter entries (2x–4x aggregate L1+L2 tags).",
    schematic: "sf_evict_backinv",
  },
  {
    id: "q2-m5-victim",
    moduleNum: 5,
    moduleName: "Advanced Cache Architecture",
    topicNum: 44,
    topicAnchor: "t44",
    difficulty: "Staff",
    title: "Victim Cache Rescue of Hot-Set Conflict Misses",
    scenario:
      "A 4-way L1D experiences severe conflict thrash across 6 hot lines mapping to Set #12, while the rest of the L1D sits underutilized. Adding a small 8-entry fully-associative Victim Buffer between L1D and L2 eliminates 95% of those L2 refills—how?",
    options: [
      "The Victim Buffer pre-zeroes evicted dirty lines",
      "Conflicting lines evicted from Set #12 drop into the 8-entry CAM Victim Buffer; on the next miss, L1D swaps the hit victim line back into Set #12 in ~1–2 cycles without going to L2",
      "The Victim Buffer expands L1D line size to 512 bytes",
      "It turns L1D into a 1-way direct cache",
    ],
    correctIdx: 1,
    equation: "Effective Hot-Set Associativity = W_main (4) + N_victim (8) = 12 ways for thrashing sets at tiny CAM area",
    rootCause:
      "Jouppi's Victim Cache exploits the fact that conflict misses typically affect only a few hot sets at once. Instead of paying huge area/power to make the entire 32 KB L1D 12-way associative, an 8-entry fully-associative Victim Buffer absorbs recently evicted lines and swaps them back on hit.",
    schematic: "victim_cache_swap",
  },
  {
    id: "q2-m6-ldar",
    moduleNum: 6,
    moduleName: "Virtual Memory & Cache Interaction",
    topicNum: 62,
    topicAnchor: "t62",
    difficulty: "Fellow",
    title: "ARMv8 Weak Ordering: One-Way LDAR/STLR vs. Full DMB SY",
    scenario:
      "Under ARMv8 weakly-ordered hardware, Thread 0 writes `data = 42` then publishes `STLR [flag] = 1` (Store-Release), while Thread 1 spins on `LDAR [flag]` (Load-Acquire) until `1` and then reads `data`. Why is `data == 42` guaranteed even without a full `DMB SY`?",
    options: [
      "ARMv8 is sequentially consistent like x86-TSO",
      "STLR forbids older memory ops from draining after it, and LDAR forbids younger loads/stores from speculating before it—creating a one-way Release-Acquire causal edge without draining unrelated older reads or future stores",
      "LDAR flushes the entire L1D across all cores",
      "STLR locks the DRAM bus for 100 cycles",
    ],
    correctIdx: 1,
    equation: "ST/LD(data) --[hb]--> STLR(flag=1) ==[sync]==> LDAR(flag==1) --[hb]--> LD(data) => data == 42",
    rootCause:
      "Unlike a heavy full barrier (`DMB SY`) that stalls the pipeline in both directions, C++11/ARMv8 Release-Acquire pairs enforce one-way half-barriers: writes before `STLR` must become globally visible before `flag=1`, and reads after `LDAR` cannot execute ahead of observing `flag=1`.",
    schematic: "arm_ldar_stlr",
  },
  {
    id: "q2-m6-pwc",
    moduleNum: 6,
    moduleName: "Virtual Memory & Cache Interaction",
    topicNum: 56,
    topicAnchor: "t56",
    difficulty: "Principal",
    title: "Page Walk Cache (PWC) Compressing 4-Level Translation Walks",
    scenario:
      "On a cold dTLB + sTLB miss under 4-level x86-64 paging (PML4 -> PDPT -> PD -> PT), a naive hardware page walker must perform 4 serialized ~200-cycle DRAM reads (~800 cycles!). How does a split Page Walk Cache compress typical page-walk latency to ~1 lookup?",
    options: [
      "It turns 4-level paging into flat 1-level physical memory",
      "Tiny dedicated caches store intermediate upper-level PDE/PDPTE/PML4E pointers (covering 2 MB / 1 GB / 512 GB spans), letting the walker skip directly to the leaf PTE fetch",
      "It stores full page tables inside L1 instruction cache",
      "It predicts physical frame numbers using branch predictors",
    ],
    correctIdx: 1,
    equation: "Walk_Latency = 4 * T_mem (Cold: ~800 cyc)  vs.  PWC Hit(PML4+PDPT+PD) + 1 * T_L2/DRAM (~20–200 cyc)",
    rootCause:
      "Each PD entry maps 2 MB (512 leaf 4 KB pages), and each PDPT entry maps 1 GB. Consequently, a tiny 32–64 entry Page Walk Cache captures upper tree levels with >99% hit rate, collapsing a 4-hop pointer chase into a single leaf PTE lookup.",
    schematic: "page_walk_cache",
  },
  {
    id: "q2-m6-thp",
    moduleNum: 6,
    moduleName: "Virtual Memory & Cache Interaction",
    topicNum: 58,
    topicAnchor: "t58",
    difficulty: "Staff",
    title: "2 MB Huge Pages (THP) Expanding dTLB Reach 512x",
    scenario:
      "A random-access 1 GB hash-table workload on 4 KB pages thrashes a 64-entry L1 dTLB (256 KB reach) + 1,536-entry L2 sTLB (6 MB reach), burning 22% of cycles in hardware page walks. Switching to 2 MB Huge Pages cuts TLB misses to ~0%—what is the new L1 + L2 TLB reach?",
    options: [
      "L1 = 2 MB, L2 = 32 MB",
      "L1 = 128 MB (64 * 2 MB) and L2 sTLB = 3,072 MB = 3 GB (1,536 * 2 MB), covering the entire 1 GB hash table inside L2 sTLB",
      "L1 = 1 GB, L2 = 512 GB",
      "TLB reach stays 6 MB because SRAM entry count is fixed",
    ],
    correctIdx: 1,
    equation: "Reach_L1 = 64 * 2 MB = 128 MB;  Reach_L2 = 1536 * 2 MB = 3.0 GB > 1.0 GB Working Set (512x gain!)",
    rootCause:
      "Multiplying page size from 4 KB to 2 MB expands every TLB entry's coverage by 512x while also chopping page-table depth from 4 levels to 3. A 1 GB random dataset that spilled 166x past a 6 MB sTLB now fits with 3x headroom inside the 3 GB huge-page sTLB reach.",
    schematic: "thp_tlb_reach",
  },
];

export const ADVANCED_M7_M9_QUESTIONS: QuizQuestion[] = [
  {
    id: "q-m7-hbm4",
    moduleNum: 7,
    moduleName: "Modern Memory Fabrics & Accelerator Memory",
    topicNum: 63,
    topicAnchor: "t63",
    difficulty: "Fellow",
    title: "HBM4 2048-Bit Interface vs. Pin-Speed Scaling on 2.5D Interposer",
    scenario:
      "HBM4 doubles per-stack bus width from 1024 bits (HBM3e) to 2048 bits while keeping per-pin DQ data rates modest (~6.4–8.0 Gbps). Why do accelerator architects double silicon interposer micro-bumps to 2048 bits instead of pushing SerDes-like 32 Gbps DRAM pins?",
    options: [
      "HBM4 eliminates Through-Silicon Vias (TSVs) completely",
      "Dynamic pin power scales quadratically with voltage and linearly with frequency (CV²f); wide, slow, ultra-short 2.5D interposer traces deliver >1.6–2.0 TB/s per stack at ~3–4 pJ/bit without blowing the base-die thermal envelope",
      "2048-bit HBM4 buses remove the need for DRAM row activation or refresh",
      "Wide buses eliminate L1 and L2 caches on GPUs",
    ],
    correctIdx: 1,
    equation: "BW_stack = (2048 bits / 8) × 6.4 Gbps = 1,638 GB/s   at   E_bit ≈ 3–4 pJ/bit (short 2.5D interposer)",
    rootCause:
      "At stacked DRAM densities, cooling high-frequency I/O PHY drivers under an interposer is thermally prohibitive. Doubling bus width across dense 2.5D hybrid-bonded / micro-bump channels multiplies bandwidth linearly while keeping signaling voltage and clock frequency in the flat efficiency sweet spot.",
    schematic: "hbm4_2048b",
  },
  {
    id: "q-m7-cxl3",
    moduleNum: 7,
    moduleName: "Modern Memory Fabrics & Accelerator Memory",
    topicNum: 64,
    topicAnchor: "t64",
    difficulty: "Fellow",
    title: "CXL 3.x Coherent Memory Pooling & Back-Invalidation (BI-SNP) Deadlock",
    scenario:
      "In CXL 3.0 shared multi-host memory pooling, Host A caches pooled line X in Modified state inside Host A's private L1D/L3 while Host B requests ReadShared(X) via a CXL Switch. Why does CXL 3.x introduce mandatory Back-Invalidation (BI-SNP / BI-DATA) channels?",
    options: [
      "CXL 1.1 already allowed multi-host hardware coherence over CXL.mem",
      "A CXL 3.0 pooled Type-3 memory controller must issue unsolicited Back-Invalidation snoops to Host A's Home Node to recall/downgrade Host A's cached copy before returning fresh data to Host B—requiring an isolated BI channel so BI requests never deadlock behind blocked CXL.mem responses",
      "BI-SNP compresses 64 B PCIe TLPs into 8 B flits",
      "BI channels bypass host IOMMU page tables completely",
    ],
    correctIdx: 1,
    equation: "CXL 3.x Shared Pool SWMR: Host B Req(M2S) -> Pool Dir -> BI-SNP(Host A) -> BI-RSP(Dirty WB) -> DRS(Host B)",
    rootCause:
      "CXL 1.x/2.0 Type-3 memory had no Host-directed invalidation path from device back to Host caches. CXL 3.0 adds device-initiated Back-Invalidation (`BI-ID` / `BI-SNP`) on decoupled virtual credits so coherent multi-host memory pooling preserves SWMR without fabric cycles.",
    schematic: "cxl3_bi_snp",
  },
  {
    id: "q-m7-ucie",
    moduleNum: 7,
    moduleName: "Modern Memory Fabrics & Accelerator Memory",
    topicNum: 65,
    topicAnchor: "t65",
    difficulty: "Principal",
    title: "UCIe Advanced vs. Standard Package Shoreline Density & CHI Flit Channels",
    scenario:
      "A 128-core disaggregated server partitions Compute CCDs and an I/O+Memory Die across UCIe-Advanced 2.5D links carrying AMBA CHI coherence flits. Why does chiplet-based false sharing degrade IPC ~3x worse than intra-die false sharing?",
    options: [
      "UCIe links cannot carry Modified cache lines",
      "Every cross-chiplet ownership ping-pong traverses UCIe PHY serialization + Home Node serialization + remote CCD snoop round-trip (~90–130 ns vs ~30 ns intra-die L3), turning contended cachelines into multi-die latency cliffs",
      "UCIe reverses endianness on every 64 B transfer",
      "Advanced packaging doubles L1D cacheline size to 128 B",
    ],
    correctIdx: 1,
    equation: "T_pingpong_chiplet = 2·T_UCIe_D2D + T_HN_serialize + 2·T_remote_snoop ≈ 90–130 ns (~350+ cyc)",
    rootCause:
      "Die-to-die UCIe links achieve staggering >1 TB/s/mm bandwidth yet still pay physical-layer serdes/FDI latency (~10–20 ns per crossing). Unpadded contended locks or false-shared lines bouncing between CCDs serialize at chiplet round-trip time.",
    schematic: "ucie_vc_flow",
  },
  {
    id: "q-m7-smem",
    moduleNum: 7,
    moduleName: "Modern Memory Fabrics & Accelerator Memory",
    topicNum: 66,
    topicAnchor: "t66",
    difficulty: "Principal",
    title: "GPU Shared Memory (SMEM) 32-Way Bank Conflict Elimination via +1 Padding",
    scenario:
      "A CUDA warp of 32 threads loads column `tile[threadIdx.x][col]` from a `32 × 32` float array in 32-bank Shared Memory (SMEM, 4 B per bank). Despite zero DRAM misses, throughput drops 32×—how does declaring `float tile[32][33]` cure the stall completely?",
    options: [
      "33-column padding forces the GPU to cache SMEM inside HBM4",
      "With stride 32 floats, every thread's word hashes modulo 32 to Bank `col` (32-way bank conflict serialization!); padding row width to 33 floats shifts thread `k` to Bank `(k*33 + col) mod 32 = (k + col) mod 32`, hitting 32 distinct banks in 1 cycle",
      "SMEM automatically enables hardware SECDED ECC at 33 columns",
      "33 columns turns SMEM into a coherent MOESI cache",
    ],
    correctIdx: 1,
    equation: "Bank(tid) = (tid · Stride + col) mod 32   |   Stride=32 => Bank=col (32x stall) vs Stride=33 => 32 unique banks!",
    rootCause:
      "Software-managed scratchpads lack tag RAMs and hit deterministic SRAM banks in 1–2 cycles—unless thread strides align modulo N_banks (32). Adding a single 4-byte skew element per row decorrelates column indices across all 32 SRAM banks simultaneously.",
    schematic: "smem_bank_pad",
  },
  {
    id: "q-m8-spectre",
    moduleNum: 8,
    moduleName: "Microarchitectural Security & Reliability",
    topicNum: 68,
    topicAnchor: "t68",
    difficulty: "Fellow",
    title: "Spectre v1 ROB Squash Leaving Persistent L1D / LFB Side Effects",
    scenario:
      "An attacker passes out-of-bounds `x` into `if (x < array1_size) y = array2[array1[x] * 4096];` while `array1_size` misses L3. After the CPU detects the mispredicted branch and squashes the Reorder Buffer (ROB), architectural register `y` stays untouched—yet the attacker recovers `array1[x]` at 300 KB/s. Why?",
    options: [
      "ROB squash wipes all registers, L1D, L2, and L3 cache lines",
      "Speculative Load #1 forwards secret `s = array1[x]` inside the ROB window so Load #2 allocates `array2[s * 4096]` into L1D/LFB; ROB squashes rollback architectural registers only—leaving the L1D cache line warm for Flush+Reload RDTSCP recovery",
      "array1_size miss raises a page fault caught by user mode",
      "Using 4096 B stride causes an intentional DRAM refresh",
    ],
    correctIdx: 1,
    equation: "Architectural Rollback(ROB Squash) != Microarchitectural Rollback(L1D + LFB + Predictor)",
    rootCause:
      "Out-of-order CPUs commit/squash architectural register renaming maps, never undoing cache fills or fill-buffer allocations triggered transiently. Inserting `LFENCE` / `CSDB` or branchless index masking prevents Load #2 from dispatching speculatively.",
    schematic: "spectre_rob_lfb",
  },
  {
    id: "q-m8-cat-mte",
    moduleNum: 8,
    moduleName: "Microarchitectural Security & Reliability",
    topicNum: 69,
    topicAnchor: "t69",
    difficulty: "Principal",
    title: "Intel CAT / ARM MPAM Way Bitmasks Blocking Cross-VM Prime+Probe",
    scenario:
      "On a multi-tenant cloud server with a 64 MB 16-way L3, Tenant B discovers congruent L3 eviction sets to mount a cross-VM Prime+Probe attack against Tenant A's TLS keys (zero shared memory). Configuring Intel CAT assigns `CLOS0=0x00FF` (A) and `CLOS1=0xFF00` (B)—why does Prime+Probe immediately collapse?",
    options: [
      "Intel CAT encrypts Tenant A's pointers with QARMA",
      "CAT restricts LLC refill victim selection strictly to the requester's CLOS way bitmask; Tenant B can never allocate into or evict Tenant A's Ways 0–7, dropping cross-VM set contention leakage to zero",
      "Intel CAT disables L1D caches on all cores",
      "CAT converts all 16-way caches into direct-mapped DRAM",
    ],
    correctIdx: 1,
    equation: "Victim_Mask(Tenant B) & Owned_Ways(Tenant A) == 0xFF00 & 0x00FF == 0  =>  Zero Eviction Channel!",
    rootCause:
      "Prime+Probe fundamentally requires evicting a victim's lines from a shared set (or observing one's own lines evicted). Disjoint Cache Allocation Technology (CAT) bitmasks physically partition replacement candidates per Class of Service, eliminating eviction visibility at the cost of reduced peak ways per tenant.",
    schematic: "cat_mte_isolation",
  },
  {
    id: "q-m8-ras",
    moduleNum: 8,
    moduleName: "Microarchitectural Security & Reliability",
    topicNum: 70,
    topicAnchor: "t70",
    difficulty: "Principal",
    title: "Cache RAS Poison Bit Propagation Preventing Cluster-Wide Panic & SDC",
    scenario:
      "During a background L3 patrol scrub or eviction writeback, hardware detects an uncorrectable 2-bit double flip (DUE) on a dirty cacheline belonging to an idle batch container. Why does hyperscale silicon stamp `POISON=1` instead of raising an immediate Machine Check Exception (MCE) crash?",
    options: [
      "POISON=1 automatically reconstructs 2-bit flipped data using 1-bit parity",
      "Immediate panic destroys availability if the corrupted line belongs to an evicted/speculative path or one isolatable task; propagating `POISON=1` defers the trap (SRAR) until a retired instruction actually consumes the corrupted byte—saving the host OS and stopping Silent Data Corruption (SDC)",
      "POISON=1 suppresses all SECDED single-bit error repairs",
      "Poisoned lines bypass DRAM and get written to NVMe automatically",
    ],
    correctIdx: 1,
    equation: "Patrol/Evict 2b DUE -> Tag POISON=1 -> Only Retired Load Consumption raises Surgical Process SRAR Trap (0 SDC!)",
    rootCause:
      "Without Poison Containment, either corrupted bytes escape silently (SDC) or a transient/idle SRAM flip brings down an entire multi-tenant host. End-to-end poison bits contain corruption across MSHRs, NoC flits, and DRAM until genuine architectural consumption.",
    schematic: "ras_poison_srar",
  },
  {
    id: "q-m9-roofline",
    moduleNum: 9,
    moduleName: "Performance Modeling, Profiling & Compiler/OS Co-Design",
    topicNum: 71,
    topicAnchor: "t71",
    difficulty: "Fellow",
    title: "High Ridge Point Roofline Trap: Vectorizing a 0.5 FLOP/B Memory-Bound Kernel",
    scenario:
      "An accelerator delivers 1,000 TFLOP/s BF16 peak compute and 4 TB/s HBM3e bandwidth. An engineer spends three weeks hand-unrolling Tensor/SIMD intrinsics on an attention normalization kernel with measured DRAM Arithmetic Intensity `AI = 0.5 FLOP/B`, yet runtime improves by 0.0%. Why?",
    options: [
      "The HBM3e ridge point is 0.25 FLOP/B so the kernel is compute-bound",
      "The hardware Ridge Point is `1,000 / 4 = 250 FLOP/B`; at `AI = 0.5`, the kernel sits 500× left of the ridge deep on the memory slope (`max 2.0 TFLOP/s`), so only reducing DRAM bytes (operator fusion / SRAM tiling) can raise performance",
      "Tensor intrinsics reduce peak memory bandwidth to 40 GB/s",
      "Arithmetic intensity increases automatically when loops are unrolled",
    ],
    correctIdx: 1,
    equation: "AI_ridge = 1,000 TF/s / 4 TB/s = 250 FLOP/B  >>  AI=0.5  =>  P_max = 4 TB/s × 0.5 = 2.0 TFLOP/s (0.2% peak!)",
    rootCause:
      "Left of the Roofline Ridge Point (`π / β`), ALUs sit idle >99% of cycles waiting on HBM bytes. Vectorization only raises the unused compute ceiling; fusing operations into SRAM/registers or tiling to eliminate DRAM roundtrips shifts the kernel rightward into higher throughput.",
    schematic: "roofline_ridge_shift",
  },
  {
    id: "q-m9-padding",
    moduleNum: 9,
    moduleName: "Performance Modeling, Profiling & Compiler/OS Co-Design",
    topicNum: 73,
    topicAnchor: "t73",
    difficulty: "Staff",
    title: "Power-of-2 Stride Set-Conflict Collapse & NUMA First-Touch Placement",
    scenario:
      "A multi-socket kernel processes column slices of a `16 × 4096 B` matrix (`32 KB, 8-way, 64 B line L1D = 64 sets`) after Thread 0 zero-initializes the entire buffer serially. Performance collapses both at L1D and cross-socket UPI—which two co-design fixes cure both cliffs simultaneously?",
    options: [
      "Shrink L1D line size to 8 B and disable virtual memory",
      "Add `+64 B` row padding (`stride = 4160 B`) so consecutive rows spread across Sets 0..15 instead of thrashing Set 0, AND parallelize first-touch initialization across sockets so physical pages land in local DDR5 controllers",
      "Enable write-through mode in L1D and allocate 4 KB pages via Thread 0",
      "Force all worker threads onto Socket 0 SMT siblings",
    ],
    correctIdx: 1,
    equation: "Set_wrap = 64 sets × 64 B = 4096 B (Set 0 thrash!)  |  +64 B Skew -> Unique Sets + Parallel First-Touch NUMA",
    rootCause:
      "Power-of-2 strides matching `Ways_set_wrap = Capacity / Ways = 4096 B` collapse an 8-way cache into 1-way thrash (~768 B triggering 100% conflict misses!). Meanwhile serial `memset()` on Thread 0 pins 100% of Linux physical frames onto Socket 0's memory controller via First-Touch.",
    schematic: "numa_stride_pad",
  },
];

const ALL_FOUNDATION_QUESTIONS: QuizQuestion[] = [...ROUND_1_QUESTIONS, ...ROUND_2_QUESTIONS];

function seededShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = seed * 2654435761 + 1013904223;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function permuteOptions(q: QuizQuestion, seed: number): QuizQuestion {
  const tagged = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctIdx }));
  const shuffled = seededShuffle(tagged, seed);
  return {
    ...q,
    options: [shuffled[0].text, shuffled[1].text, shuffled[2].text, shuffled[3].text],
    correctIdx: shuffled.findIndex((o) => o.isCorrect),
  };
}

export function getQuestionsForRound(round: number, advancedUnlocked = false): QuizQuestion[] {
  const extra = advancedUnlocked ? ADVANCED_M7_M9_QUESTIONS : [];
  if (round <= 1) return [...ROUND_1_QUESTIONS, ...extra];
  if (round === 2) return [...ROUND_2_QUESTIONS, ...extra];

  // Round 3+: mix 3 scenarios per foundation module (+ M7-M9 when unlocked) + shuffle options
  const picked: QuizQuestion[] = [];
  for (let mod = 1; mod <= 6; mod++) {
    const modPool = ALL_FOUNDATION_QUESTIONS.filter((q) => q.moduleNum === mod);
    const shuffledMod = seededShuffle(modPool, round * 31 + mod * 7);
    picked.push(...shuffledMod.slice(0, 3));
  }
  if (advancedUnlocked) {
    picked.push(...seededShuffle(ADVANCED_M7_M9_QUESTIONS, round * 53));
  }
  const ordered = seededShuffle(picked, round * 97);
  return ordered.map((q, idx) => permuteOptions(q, round * 131 + idx * 17));
}

