export type StudentTerm = {
  term: string;
  plain: string;
};

export type StudentGuide = {
  n: number;
  plainEnglish: string;
  analogy: string;
  whyItMatters: string;
  terms: StudentTerm[];
};

export const STUDENT_GUIDES: Record<number, StudentGuide> = {
  1: {
    n: 1,
    plainEnglish:
      "No single type of computer memory can be super fast, huge, and inexpensive all at once. Because of basic physics, fast memory has to stay small and close to the processor, while large memory sits farther away and takes longer to reach. Computers stack several layers of memory—from tiny CPU registers to caches, main RAM, and SSD storage—so frequently used data stays within arm's reach.",
    analogy:
      "Think of cooking dinner: ingredients on your cutting board are like CPU registers (instant reach), your kitchen counter is L1/L2 cache, the refrigerator is main RAM, and the grocery store down the street is your SSD.",
    whyItMatters:
      "Waiting for main RAM takes roughly 150–300 clock cycles—an eternity for a 3+ GHz processor. The entire memory hierarchy exists to hide that waiting time.",
    terms: [
      { term: "Latency", plain: "How long it takes from asking for data until the first piece arrives." },
      { term: "Bandwidth", plain: "How much data can move per second—like the width of a highway." },
      { term: "SRAM vs. DRAM", plain: "SRAM is fast, expensive memory used for CPU caches; DRAM is denser, slower memory used for main RAM." },
    ],
  },
  2: {
    n: 2,
    plainEnglish:
      "Inside a chip, there are two main ways to store a 1 or 0. SRAM uses six tiny switches (transistors) locked in a loop so the bit stays remembered automatically as long as power is on. DRAM uses just one switch and a tiny bucket of electric charge (a capacitor), which slowly leaks and has to be topped up ('refreshed') thousands of times per second.",
    analogy:
      "SRAM is like a light switch that clicks into ON or OFF and stays there. DRAM is like a leaky cup of water that you have to keep refilling before it dries out.",
    whyItMatters:
      "SRAM takes much more chip space per bit, so we only use it for small, fast caches (kilobytes to megabytes). DRAM is tiny and cheap, giving you gigabytes of main memory.",
    terms: [
      { term: "6T SRAM Cell", plain: "A memory bit built from 6 transistors that holds its value without needing refresh." },
      { term: "1T1C DRAM Cell", plain: "A memory bit built from 1 transistor and 1 tiny capacitor that leaks charge over time." },
      { term: "Refresh (tREFI)", plain: "Periodic recharging of DRAM cells every few milliseconds so data is not lost." },
    ],
  },
  3: {
    n: 3,
    plainEnglish:
      "Reading an SRAM cell is delicate: you pre-charge two wires (bitlines), open the cell's door (wordline), and let the cell nudge one wire slightly lower so an amplifier can detect whether it holds a 0 or 1. Writing means overpowering the cell from the outside wires to flip its stored value.",
    analogy:
      "Reading is like gently listening to see which way a seesaw is tilted without tipping it over. Writing is firmly pushing the seesaw down on the side you want.",
    whyItMatters:
      "If the transistors inside an SRAM cell aren't sized carefully, simply reading a cell can accidentally overwrite it—especially at low battery voltages.",
    terms: [
      { term: "Wordline & Bitline", plain: "The row wire that selects a memory row (wordline) and the column wires that carry data in and out (bitlines)." },
      { term: "Sense Amplifier", plain: "A sensitive circuit that turns a tiny voltage dip on the bitline into a clean digital 0 or 1." },
      { term: "Precharge", plain: "Charging both bitlines to the same starting voltage before every read so small changes are easy to detect." },
    ],
  },
  4: {
    n: 4,
    plainEnglish:
      "A big memory isn't built as one giant square grid—that would make wires too long and slow. Instead, memory is split into smaller tiles ('mats') and independent sections ('banks') with row and column decoders, so multiple requests can work at the same time without waiting behind a single long wire.",
    analogy:
      "Instead of having one giant supermarket with one long checkout line, you divide it into smaller aisles and multiple cash registers so shoppers don't block each other.",
    whyItMatters:
      "Splitting a cache into banks lets a CPU read two or more addresses in the same cycle without paying the area cost of adding extra physical ports to every memory cell.",
    terms: [
      { term: "Bank", plain: "An independent sub-array of memory that can handle a read or write on its own." },
      { term: "Decoder", plain: "A circuit that turns a binary address into an electrical signal on the exact row or column needed." },
      { term: "Port Conflict", plain: "A stall that happens when two instructions try to use the same memory bank at the exact same cycle." },
    ],
  },
  5: {
    n: 5,
    plainEnglish:
      "Wait time (latency) and total data flow (bandwidth) are different measurements. A single slow request might wait 60 nanoseconds for main RAM, giving poor speed on its own. To reach the high gigabytes-per-second numbers printed on RAM boxes, the processor must have many independent memory requests running in parallel.",
    analogy:
      "One delivery truck taking 1 hour to carry 1 box moves 1 box/hour. Sending 20 trucks at once—even though each still takes 1 hour—delivers 20 boxes/hour.",
    whyItMatters:
      "Knowing Little's Law (In-flight requests = Bandwidth × Latency) tells you why single-threaded pointer chasing feels slow even on a machine with huge memory bandwidth.",
    terms: [
      { term: "Little's Law", plain: "The rule that total active requests needed to keep a pipe full equals target throughput multiplied by wait time." },
      { term: "Row Buffer Hit", plain: "A fast DRAM read when the requested data is already open in the DRAM bank's temporary row buffer." },
      { term: "Memory-Level Parallelism (MLP)", plain: "Having multiple memory misses happening at the same time to hide individual wait times." },
    ],
  },
  6: {
    n: 6,
    plainEnglish:
      "Programs don't jump around memory completely at random—they follow two predictable habits. 'Temporal locality' means if you used an item just now, you'll probably use it again soon. 'Spatial locality' means if you touched one item, you'll probably touch its neighbors next (like looping through an array).",
    analogy:
      "When studying for an exam, you keep today's textbook on your desk because you keep reopening it (temporal), and when you open Chapter 3 you usually read the next page too (spatial).",
    whyItMatters:
      "Caches only work because real programs show locality. Reordering loops ('loop tiling') can make a program 10× faster purely by improving locality.",
    terms: [
      { term: "Temporal Locality", plain: "Reusing the same memory address multiple times within a short window." },
      { term: "Spatial Locality", plain: "Accessing nearby memory addresses right after one another." },
      { term: "Loop Tiling / Blocking", plain: "Breaking a big loop into small chunks that fit comfortably inside L1 or L2 cache." },
    ],
  },
  7: {
    n: 7,
    plainEnglish:
      "Over the last few decades, CPU clock speeds grew much faster than DRAM speeds—a widening gap known as the 'Memory Wall.' Even worse, sending signals off the CPU chip across motherboard wires wastes huge amounts of electrical power. Caches solve both problems by keeping small, fast copies right on the processor chip.",
    analogy:
      "A chef who can chop 100 vegetables a minute is useless if every carrot takes 10 minutes to fetch from a warehouse across town. A small fridge under the counter fixes both the speed and the wasted trips.",
    whyItMatters:
      "Without caches, modern CPUs would spend over 95% of their time stalled waiting for RAM and burn massive battery power driving off-chip pins.",
    terms: [
      { term: "The Memory Wall", plain: "The growing speed gap between fast CPU cores and much slower main DRAM memory." },
      { term: "AMAT", plain: "Average Memory Access Time—the true average wait time combining fast hits and slow misses." },
    ],
  },
  8: {
    n: 8,
    plainEnglish:
      "Every cache is really two paired tables: a 'Data' table that holds the actual bytes, and a 'Tag' table that acts like a label saying which memory address is currently stored in each slot. Status bits tell the cache whether a slot is empty, valid, or modified.",
    analogy:
      "Think of a row of gym lockers: the locker interior is the Data array, and the name label taped on the outside door is the Tag array.",
    whyItMatters:
      "Whenever the CPU asks for an address, the cache checks the labels (tags) first; if one matches, it opens that locker and hands back the data.",
    terms: [
      { term: "Tag Array", plain: "The small memory table that stores address labels so the cache knows what data is inside each slot." },
      { term: "Data Array", plain: "The larger memory table holding the actual cached bytes." },
      { term: "Way-Select Mux", plain: "The switch that picks the winning slot once a tag comparison finds a match." },
    ],
  },
  9: {
    n: 9,
    plainEnglish:
      "Caches don't fetch single bytes one at a time—they move fixed chunks called 'cache lines' (usually 64 bytes at a time). Whenever you ask for 4 bytes, the cache brings along the whole 64-byte neighborhood for free, expecting spatial locality.",
    analogy:
      "If you ask a librarian for page 42, they bring you the whole book rather than tearing out one sheet. Next time you need page 43, it's already in your hands.",
    whyItMatters:
      "64-byte cache lines dramatically speed up sequential reads, though jumping around randomly wastes the extra 60 bytes you didn't read.",
    terms: [
      { term: "Cache Line / Block", plain: "The standard 64-byte chunk of memory moved between cache levels and RAM." },
      { term: "Byte / Word", plain: "Smaller pieces inside a cache line (1 byte = 8 bits; a word is typically 4 or 8 bytes)." },
      { term: "Critical Word", plain: "The exact piece inside a 64-byte line that the CPU asked for right now." },
    ],
  },
  10: {
    n: 10,
    plainEnglish:
      "In a fast L1 cache, the hardware reads both the Tag array and all possible Data slots at the exact same moment, then throws away the ones that didn't match—trading extra power for maximum speed. In larger L2/L3 caches, it checks the Tags first ('phased lookup') and only reads the matching Data slot to save energy.",
    analogy:
      "Parallel lookup is grabbing all 8 candidate folders off the shelf at once and checking labels at your desk. Phased lookup is reading the labels on the shelf first and only pulling out the 1 matching folder.",
    whyItMatters:
      "This explains why L1 is built for speed (1–4 cycles) while L2 and L3 prioritize energy efficiency and capacity.",
    terms: [
      { term: "Parallel Lookup", plain: "Reading tags and all data ways together to save 1–2 clock cycles at L1." },
      { term: "Phased (Serial) Lookup", plain: "Checking tags first and reading only the single matching data way to save power in L2/L3." },
    ],
  },
  11: {
    n: 11,
    plainEnglish:
      "Two tiny flag bits live beside every cache line: the 'Valid' bit and the 'Dirty' bit. The Valid bit says whether the slot holds real program data or random power-on garbage. The Dirty bit says whether the CPU has edited this copy so it no longer matches main RAM.",
    analogy:
      "A sticky note saying 'ACTIVE' is the Valid bit. A second note saying 'EDITED — SAVE BEFORE THROWING AWAY' is the Dirty bit.",
    whyItMatters:
      "Forgetting to clear Valid bits at startup causes garbage reads; forgetting a Dirty bit when evicting a line silently loses your program's updates.",
    terms: [
      { term: "Valid Bit", plain: "1 if the cache slot currently holds real data; 0 if it is empty or stale." },
      { term: "Dirty Bit", plain: "1 if this cached copy has been modified and must be written back to RAM before eviction." },
      { term: "Flash Clear", plain: "A circuit trick that resets every Valid bit in the cache to 0 in a single clock cycle." },
    ],
  },
  12: {
    n: 12,
    plainEnglish:
      "A cache splits every binary memory address into three slices from right to left: the 'Offset' picks which byte inside a 64-byte line you want, the 'Index' picks which row (set) of the cache to look in, and the remaining upper bits become the 'Tag' that proves it's the exact address.",
    analogy:
      "Think of a street address: the apartment number is the Offset, the building number is the Index, and the city/ZIP code is the Tag.",
    whyItMatters:
      "Knowing how bits are sliced lets you immediately tell which memory addresses will land in the same cache set and compete for space.",
    terms: [
      { term: "Block Offset", plain: "The lowest bits (typically 6 bits for 64 B lines) selecting a specific byte within a cache line." },
      { term: "Set Index", plain: "The middle bits selecting which row ('set') of the cache to search." },
      { term: "Tag", plain: "The upper address bits stored inside the cache to identify which memory block lives in that slot." },
    ],
  },
  13: {
    n: 13,
    plainEnglish:
      "When a spec sheet says '32 KB L1 cache,' 32 KB counts only the usable data bytes. The real chip also needs extra SRAM memory for Tags, Valid bits, Dirty bits, replacement tracking, and error-checking (ECC) bits—adding roughly 15–20% extra silicon storage.",
    analogy:
      "A 100-seat movie theater still needs hallways, doors, and ticket booths—the seats alone don't tell you the whole building size.",
    whyItMatters:
      "Hardware engineers calculate exact total SRAM bits early so the cache actually fits inside the chip floorplan.",
    terms: [
      { term: "Tag Overhead", plain: "The extra SRAM bits needed to store tags and status flags alongside the user data." },
      { term: "ECC (Error-Correcting Code)", plain: "Extra check bits that automatically detect and fix rare bit-flips caused by cosmic rays or noise." },
    ],
  },
  14: {
    n: 14,
    plainEnglish:
      "In a 'direct-mapped' cache, each memory address is allowed to live in only ONE exact slot determined by its Index bits. It is super simple, fast, and cheap—but if two active variables happen to map to that same slot, they keep kicking each other out ('thrashing') even when the rest of the cache is completely empty!",
    analogy:
      "Assigned parking where every car has only one permitted spot: if two roommates share the same assigned spot number, they constantly swap cars while 99 other spots sit empty.",
    whyItMatters:
      "Direct-mapped caches explain 'conflict misses' and show why modern CPUs rarely use 1-way caches except in specialized buffers.",
    terms: [
      { term: "Direct-Mapped (1-Way)", plain: "A cache design where each memory block has exactly one possible home slot." },
      { term: "Conflict Miss (Thrashing)", plain: "A miss caused because two addresses map to the same slot and repeatedly evict each other." },
    ],
  },
  15: {
    n: 15,
    plainEnglish:
      "In a 'fully associative' cache, a memory block can be placed in ANY free slot. There are zero conflict misses because no slot is reserved—but checking every single slot at once requires special search hardware (CAM) that burns too much power to use for big caches.",
    analogy:
      "Open parking with no assigned numbers: you can park in any open space, which avoids collisions, but finding your car later requires checking every space in the lot.",
    whyItMatters:
      "Because it wastes zero space to conflicts but burns high search power, fully associative design is used for tiny, crucial tables like TLBs (32–64 entries).",
    terms: [
      { term: "Fully Associative", plain: "A cache where any block can go into any slot, eliminating Index bits entirely." },
      { term: "CAM (Content-Addressable Memory)", plain: "Hardware that compares an input tag against every stored entry simultaneously in one cycle." },
    ],
  },
  16: {
    n: 16,
    plainEnglish:
      "An N-way 'set-associative' cache is the sweet spot between direct-mapped and fully associative. The Index sends an address to one row ('set'), and inside that row there are N slots ('ways'—usually 4, 8, or 16) where the block can live peacefully alongside neighbors.",
    analogy:
      "Instead of 1 assigned parking space per number, each street block ('set') has an 8-car garage ('8 ways'). Several cars sharing the same street number fit easily.",
    whyItMatters:
      "Almost every L1, L2, and L3 cache in modern laptops, phones, and servers uses 4-to-16-way set associativity.",
    terms: [
      { term: "Set", plain: "One row of the cache selected by the address Index bits." },
      { term: "Way", plain: "One column/slot within a set; an 8-way cache can store 8 different blocks per set." },
    ],
  },
  17: {
    n: 17,
    plainEnglish:
      "Adding more ways reduces conflict misses, but going from 8 ways to 64 ways rarely improves hit rate enough to pay for checking 64 tags every cycle. Engineers use clever tricks—like 'way prediction' (guessing which way holds the hit first)—to get 8-way hit rates with near-1-way speed and power.",
    analogy:
      "If you always check the first coat hook where you usually hang your jacket before scanning all 8 hooks, you save effort 90% of the time.",
    whyItMatters:
      "Way prediction and way halting let mobile and desktop CPUs keep L1 caches fast and low-power.",
    terms: [
      { term: "Way Prediction", plain: "Guessing which way will hit before full tag comparison finishes so only one way wakes up." },
      { term: "Skewed Associativity", plain: "Using different hash functions for each way so two colliding addresses don't collide in every way." },
    ],
  },
  18: {
    n: 18,
    plainEnglish:
      "To know if a memory read is a hit, the cache takes the address Index to open the right row, reads all tags in that row, compares every tag bit against the requested Tag, checks that the Valid bit is 1, and triggers a single 'one-hot' signal to select the matching Data way.",
    analogy:
      "Checking 8 locker labels at once: only the locker whose label matches AND whose 'Occupied' light is on opens its door.",
    whyItMatters:
      "Only one comparator may ever win ('one-hot'); if two ways match the same tag by bug, electrical contention or corrupted data occurs.",
    terms: [
      { term: "Tag Comparator", plain: "Logic gates (XOR + AND/NOR) that check if two binary tags match bit for bit." },
      { term: "One-Hot Signal", plain: "A group of control wires where at most one wire is 1 at any time." },
    ],
  },
  19: {
    n: 19,
    plainEnglish:
      "On a 'cache hit,' data returns in just a few clock cycles and the CPU keeps rolling. On a 'cache miss,' the cache must pause or notify the CPU's instruction scheduler so instructions waiting for that value don't compute using garbage, then forward the request down to L2, L3, or RAM.",
    analogy:
      "A hit is finding the ingredient in your kitchen drawer immediately. A miss is pausing that dish and sending someone out to the store while you prep other steps.",
    whyItMatters:
      "Modern out-of-order CPUs optimistically guess a load will hit in L1 so dependent instructions wake up right away—meaning they need a quick 'replay' mechanism when a miss happens.",
    terms: [
      { term: "Cache Hit", plain: "Requested data is already in the cache (valid and tag matches)." },
      { term: "Cache Miss", plain: "Requested data is absent and must be fetched from a lower cache level or RAM." },
      { term: "Speculative Wakeup & Replay", plain: "Assuming a load hits so waiting instructions start early, and re-running them if it turns out to be a miss." },
    ],
  },
  20: {
    n: 20,
    plainEnglish:
      "When a miss finishes fetching a 64-byte line from L2 or RAM, the bytes trickle into a temporary 'Line-Fill Buffer' over several beats, then get written safely into a chosen slot in the cache—making sure not to lose any new writes the CPU made while waiting.",
    analogy:
      "Receiving a multi-box furniture delivery in the hallway (fill buffer) and assembling it before moving it into your bedroom closet (the cache array).",
    whyItMatters:
      "Allocation must handle races carefully: what if the CPU reads or writes to that same address while the refill is still mid-flight?",
    terms: [
      { term: "Line-Fill Buffer (LFB)", plain: "A small staging buffer that collects incoming chunks of a cache line until the full line is ready to write into the cache." },
      { term: "Burst Transfer", plain: "Sending a 64-byte cache line across a narrower data bus in several back-to-back beats." },
    ],
  },
  21: {
    n: 21,
    plainEnglish:
      "When a cache set is already full and a new line arrives, an old line—called the 'victim'—must leave to make room. If the victim is Clean (unmodified), the cache simply drops it because main memory already has an identical copy. If it is Dirty (modified), the cache must write it down to L2 or RAM first.",
    analogy:
      "Deleting a printed copy of a PDF you never edited is instant (clean eviction). If you scribbled edits on the margins, you must scan and save it before throwing the paper out (dirty write-back).",
    whyItMatters:
      "Dirty evictions create extra memory traffic and need a 'victim buffer' so the incoming new line isn't stuck waiting behind the outgoing write.",
    terms: [
      { term: "Victim Line", plain: "The existing cache line selected for removal to free a slot for a newly arrived line." },
      { term: "Dirty Write-Back", plain: "Sending modified data from a cache down to a lower cache level or RAM upon eviction." },
    ],
  },
  22: {
    n: 22,
    plainEnglish:
      "Cache misses fall into three classic causes (plus a fourth in multi-core chips): 'Compulsory' misses happen the very first time you touch an address; 'Capacity' misses happen because your working data is simply bigger than the whole cache; and 'Conflict' misses happen when too many addresses land in the same set.",
    analogy:
      "Compulsory = first time meeting someone; Capacity = your tiny backpack can't hold 50 textbooks; Conflict = two folders forced into the same drawer kick each other out even though other drawers are empty.",
    whyItMatters:
      "Each type of miss has a different fix: prefetching fixes Compulsory misses, bigger caches or tiling fix Capacity misses, and higher associativity fixes Conflict misses.",
    terms: [
      { term: "Hill's 3Cs", plain: "The classic classification of misses into Compulsory (cold), Capacity, and Conflict misses." },
      { term: "Coherence Miss (4th C)", plain: "A miss caused when another CPU core writes to a shared cache line and invalidates your copy." },
    ],
  },
  23: {
    n: 23,
    plainEnglish:
      "When a set is full, a 'replacement policy' picks which way gets kicked out. Ideal 'LRU' evicts whichever slot hasn't been touched for the longest time, while practical hardware uses lightweight approximations like 'Tree-PLRU' or 'SRRIP' to avoid scanning-heavy tracking bits and protect against streaming scans wiping out useful data.",
    analogy:
      "Cleaning out your desk: throw away the tool you haven't touched in months (LRU)—unless you just dumped a 100-page catalog on your desk once and don't want it to push out your favorite calculator (scan-resistant SRRIP).",
    whyItMatters:
      "Good replacement policies squeeze substantially higher hit rates out of the exact same cache size, especially in shared L3 caches.",
    terms: [
      { term: "LRU (Least Recently Used)", plain: "Evicting the line in a set that has gone untouched for the longest time." },
      { term: "Tree-PLRU / SRRIP", plain: "Hardware-friendly approximations of LRU that use very few bits per set and resist streaming pollution." },
    ],
  },
  24: {
    n: 24,
    plainEnglish:
      "When the CPU writes to a cached address, there are two strategies. 'Write-through' updates the cache AND immediately sends the update to lower memory—simple and resilient, but heavy on bus traffic. 'Write-back' updates only the cache and sets the Dirty bit, saving bus traffic by absorbing many edits before writing once on eviction.",
    analogy:
      "Write-through is emailing your boss after every single sentence you edit. Write-back is saving locally while you revise 20 times, then sending the final draft once.",
    whyItMatters:
      "Modern CPUs typically use write-back for L1/L2/L3 caches because software writes the same stack variables thousands of times per second.",
    terms: [
      { term: "Write-Through", plain: "Every store updates both the cache and the next memory level immediately." },
      { term: "Write-Back", plain: "Stores update only the cache (marking it Dirty); lower memory is updated only when the line is evicted." },
    ],
  },
  25: {
    n: 25,
    plainEnglish:
      "What happens when you write to an address that is NOT currently in the cache (a write miss)? 'Write-allocate' fetches the whole 64-byte line into the cache first so you can modify it there (great if you'll read or write nearby bytes soon). 'No-write-allocate' skips the cache and sends the write straight toward memory (great for giant one-time copies like memset).",
    analogy:
      "Write-allocate is bringing a whole file folder onto your desk to update one number inside it. No-write-allocate is mailing a sticky-note update straight to the archive without cluttering your desk.",
    whyItMatters:
      "Pairing Write-Back with Write-Allocate is standard for normal programs; streaming/non-temporal stores use Write-Around so huge video or array copies don't wipe out your hot cache.",
    terms: [
      { term: "Write-Allocate", plain: "On a write miss, fetch the cache line into the cache before writing to it." },
      { term: "No-Write-Allocate (Write-Around)", plain: "On a write miss, send the write directly to lower memory without placing the line in the cache." },
    ],
  },
  26: {
    n: 26,
    plainEnglish:
      "Software sometimes needs explicit control over cached data—for example, before handing a buffer to a network card or saving to persistent memory. 'Invalidate' discards a cached copy without saving; 'Clean' writes any dirty changes down to RAM while keeping the copy; 'Flush' does both (clean then invalidate).",
    analogy:
      "Clean = hit Save. Invalidate = close without saving so you reload from disk next time. Flush = Save and Close.",
    whyItMatters:
      "Using the wrong cache maintenance instruction in OS drivers or DMA code causes silent stale-data bugs or even lost writes.",
    terms: [
      { term: "Clean (CLWB)", plain: "Write a dirty cache line back to lower memory while keeping a valid clean copy in cache." },
      { term: "Invalidate", plain: "Mark a cache line invalid (Valid=0) so future reads must refetch it." },
      { term: "Flush (CLFLUSH / WBINVD)", plain: "Clean dirty data back to memory and invalidate the cache line afterward." },
    ],
  },
  27: {
    n: 27,
    plainEnglish:
      "Hit rate is the fraction of requests found in the cache, and miss rate is 1 minus hit rate. Because an L1 cache hides 95% of accesses from L2, raw 'local miss rate' at L2 can look artificially scary (e.g., 40%) even when L2 rarely runs. Engineers therefore prefer 'MPKI'—misses per 1,000 instructions—to measure true performance impact.",
    analogy:
      "If 95% of customers are helped at the front desk and only 5 tough cases go to the manager, the manager failing 2 of those 5 looks like a '40% fail rate'—even though only 2 out of 100 total customers waited!",
    whyItMatters:
      "Always use MPKI (Misses Per Kilo-Instructions) or Global Miss Rate when comparing how much L2/L3 misses actually slow down your program.",
    terms: [
      { term: "Local vs. Global Miss Rate", plain: "Local counts misses relative to accesses reaching that cache; Global counts misses out of all CPU memory accesses." },
      { term: "MPKI", plain: "Misses Per 1,000 Instructions—the industry-standard metric for how heavily misses drag down CPU speed." },
    ],
  },
  28: {
    n: 28,
    plainEnglish:
      "AMAT (Average Memory Access Time) combines hit speed and miss cost into one formula: Hit Time + (Miss Rate × Miss Penalty). In a multi-level cache, L1's miss penalty is simply L2's own AMAT—so the formula nests recursively down to main RAM.",
    analogy:
      "If walking to your shelf takes 1 second (90% of the time) and walking to the basement takes 30 seconds (10% of the time), your average retrieval time is 1 + 0.10 × 30 = 4 seconds.",
    whyItMatters:
      "AMAT shows clearly why making L1 bigger can actually hurt performance if the extra size slows down L1's Hit Time on every single fast access.",
    terms: [
      { term: "AMAT", plain: "Average Memory Access Time = Hit Time + Miss Rate × Miss Penalty." },
      { term: "Miss Penalty", plain: "The extra clock cycles lost waiting when data is missing from the current cache level." },
    ],
  },
  29: {
    n: 29,
    plainEnglish:
      "At L1, CPUs split memory into two separate caches: an Instruction Cache (I-cache) for program code and a Data Cache (D-cache) for variables. Every clock cycle, the CPU fetches new instructions from the I-cache while simultaneously reading/writing variables in the D-cache without the two fighting over one port.",
    analogy:
      "Having the recipe book taped on the wall (I-cache) while your ingredients sit on the counter (D-cache) so you can read step 4 and chop onions at the exact same moment.",
    whyItMatters:
      "Splitting L1 doubles effective bandwidth at the core; the hardware only needs special care if a program writes new machine code on the fly (JIT compilers).",
    terms: [
      { term: "Split L1 (Harvard L1)", plain: "Separate L1 Instruction and L1 Data caches serving the front-end and execution units simultaneously." },
      { term: "Self-Modifying Code (SMC)", plain: "Programs like JIT compilers that write machine instructions as data and then immediately execute them." },
    ],
  },
  30: {
    n: 30,
    plainEnglish:
      "While L1 is split into separate I-cache and D-cache for pure bandwidth, L2 and L3 are 'unified'—holding both code and data together. A unified cache naturally shares its total capacity: if a workload has huge data and tiny code (like matrix math), data gets almost the whole L2 automatically.",
    analogy:
      "L1 has separate toolboxes for electrical and plumbing so two workers don't collide; L2 is one shared garage shed whose shelf space automatically adapts to whichever job has more stuff.",
    whyItMatters:
      "Combining split L1 with unified L2/L3 balances peak per-cycle fetch/load speed with maximum capacity efficiency.",
    terms: [
      { term: "Unified Cache", plain: "A single cache that stores both instructions and data together." },
      { term: "Dynamic Capacity Sharing", plain: "Allowing code and data to grow or shrink inside a unified cache based on what a program actually uses." },
    ],
  },
  31: {
    n: 31,
    plainEnglish:
      "A cache isn't just passive storage—it has a smart traffic-cop brain called the cache controller. The controller coordinates lookups, tracks pending misses, prevents same-address collisions, answers snoops from other CPU cores, and schedules write-backs without losing data.",
    analogy:
      "An air-traffic control tower making sure incoming deliveries, outgoing planes, and emergency checks never collide on the same runway.",
    whyItMatters:
      "Most subtle hardware bugs happen inside the cache controller's state machines when two events arrive for the same address in the same cycle.",
    terms: [
      { term: "Cache Controller", plain: "The finite-state machine and control logic managing hits, misses, refills, evictions, and snoops." },
      { term: "Hazard CAM", plain: "A small comparison table that stops new requests from passing an already in-flight request to the same address." },
    ],
  },
  32: {
    n: 32,
    plainEnglish:
      "Even a 'fast' 4-cycle L1 load doesn't happen in one giant step. Like an assembly line, the cache breaks each lookup into pipeline stages—address generation, tag/data read, tag compare, way selection, and data alignment—so a new request can start every single clock cycle.",
    analogy:
      "A 4-stage car wash takes 4 minutes per car, yet one finished car exits every minute because four cars are inside at different stages at once.",
    whyItMatters:
      "Pipelining gives high throughput (1–2 loads every cycle) without lowering the CPU's maximum clock frequency.",
    terms: [
      { term: "Cache Pipeline", plain: "Breaking a multi-cycle cache lookup into sequential clock-cycle stages so requests overlap." },
      { term: "Alignment / Rotate", plain: "Shifting the exact 1, 2, 4, or 8 bytes requested out of a wider cache word into the CPU register." },
    ],
  },
  33: {
    n: 33,
    plainEnglish:
      "The CPU's execution pipeline and the L1 data cache are tightly choreographed. An instruction scheduler wakes up math instructions hoping a load will hit in 4 cycles; if it misses or finds a match in the store queue instead, the Load-Store Queue (LSQ) quickly replays or forwards the right value.",
    analogy:
      "A relay runner starting to sprint right before the baton arrives—if the teammate drops the baton (cache miss), the runner stops and restarts smoothly.",
    whyItMatters:
      "That tight coupling between scheduler and L1D is what lets out-of-order CPUs execute hundreds of instructions smoothly every nanosecond.",
    terms: [
      { term: "Load-Store Queue (LSQ)", plain: "CPU hardware tracking in-flight memory loads and stores to keep program order intact." },
      { term: "Load-Use Latency", plain: "The number of cycles from computing a load address until a dependent instruction can use the loaded value." },
    ],
  },
  34: {
    n: 34,
    plainEnglish:
      "Even when data is in the cache, lookups can stall due to structural traffic jams: two loads hitting the same memory bank ('bank conflict'), too many loads/stores arriving in one cycle ('port conflict'), or a load being unsure if an older store is about to overwrite the exact same address ('memory disambiguation').",
    analogy:
      "Even if the item is right in the store, you still wait if both customers need the exact same aisle cashier or are waiting to see if the shelf is being restocked.",
    whyItMatters:
      "Modern CPUs guess ('predict') whether a load depends on an older store with unknown address, catching rare mispredictions with a clean pipeline flush.",
    terms: [
      { term: "Bank Conflict", plain: "Two same-cycle accesses hitting the same cache sub-bank, forcing one to wait a cycle." },
      { term: "Memory Disambiguation", plain: "Checking or predicting whether a newer load depends on an older store whose address isn't known yet." },
    ],
  },
  35: {
    n: 35,
    plainEnglish:
      "Fill buffers hold incoming cache lines arriving from lower memory, while write buffers hold outgoing stores waiting for the cache or memory bus. Together they decouple the fast CPU core from slower memory buses—and even let a subsequent load grab freshly written data directly from the write buffer ('store-to-load forwarding').",
    analogy:
      "An inbox tray (fill buffer) for incoming packages and an outbox tray (write buffer) for letters waiting to be mailed—if you need a letter you just put in the outbox, you grab it straight from the tray.",
    whyItMatters:
      "Store-to-load forwarding cuts latency dramatically on tight loops and function calls that repeatedly write and read local stack variables.",
    terms: [
      { term: "Store-to-Load Forwarding", plain: "Giving a newer load its data straight from an older uncommitted store sitting in the store buffer." },
      { term: "Write Combining", plain: "Merging multiple small writes to the same cache line inside a buffer into one single bus transaction." },
    ],
  },
  36: {
    n: 36,
    plainEnglish:
      "A modern CPU needs 2 or 3 cache reads plus a write in every single cycle. Making every memory cell genuinely multi-ported makes the SRAM massive and power-hungry. Instead, architects divide the cache into independent 'banks' (interleaved by low address bits) or clock the array twice per CPU cycle ('double-pumping').",
    analogy:
      "Instead of widening one cash register so three cashiers share one drawer, put 8 separate checkout lanes side by side.",
    whyItMatters:
      "Banking gives near-multiport bandwidth at 1-port SRAM density, failing only when your code hits the exact same bank repeatedly.",
    terms: [
      { term: "Bank Interleaving", plain: "Spreading consecutive addresses across different banks so adjacent accesses rarely collide." },
      { term: "Double-Pumping", plain: "Running an SRAM array at 2× the core clock edge to serve two accesses in one CPU cycle." },
    ],
  },
  37: {
    n: 37,
    plainEnglish:
      "Multiple requests compete for the cache array on the same cycle: urgent CPU demand reads, snoops from other cores, refilling lines from RAM, dirty write-backs, and background prefetches. The cache arbiter sets strict priorities so critical paths never deadlock behind low-priority background work.",
    analogy:
      "A hospital triage desk: emergency trauma (snoops & demand loads) goes straight through ahead of routine paperwork (background prefetches).",
    whyItMatters:
      "Giving snoops and refill drains priority over new CPU requests prevents circular deadlocks across the chip's memory fabric.",
    terms: [
      { term: "Arbiter", plain: "Priority logic that picks which waiting request gets to access a cache array in the current clock cycle." },
      { term: "Starvation", plain: "A bug where a low-priority request (like a prefetch or drain) waits forever because higher-priority requests keep arriving." },
    ],
  },
  38: {
    n: 38,
    plainEnglish:
      "A 'hardware prefetcher' watches your memory access patterns—like reading arrays sequentially or at fixed strides—and fetches upcoming cache lines BEFORE your program even asks for them. Software prefetch instructions let programmers give explicit hints for trickier patterns.",
    analogy:
      "A sharp assistant noticing you're reading Volume 1, Volume 2, Volume 3 and quietly setting Volume 4 on your desk before you finish Volume 3.",
    whyItMatters:
      "Good prefetching can turn a 150-cycle DRAM miss into a 4-cycle L1 hit, though overly aggressive prefetching wastes memory bandwidth.",
    terms: [
      { term: "Stride Prefetcher", plain: "Hardware that detects constant spacing (e.g., +64 or +256 bytes) between misses and fetches ahead." },
      { term: "Timeliness & Accuracy", plain: "Whether prefetched data arrives right before it's needed (timely) and actually gets used (accurate)." },
    ],
  },
  39: {
    n: 39,
    plainEnglish:
      "Not all addresses behave like normal RAM. Memory-mapped hardware devices (like a network card or GPU control register) MUST NOT be cached—reading them triggers live hardware actions! Operating systems mark each memory region with attributes like Write-Back (normal cached), Write-Combining (fast GPU/screen writes), or Uncacheable (hardware registers).",
    analogy:
      "You photocopy a reference book (cached WB), batch up shipping boxes (WC), or call a live phone number directly every time (Uncacheable MMIO—never rely on yesterday's answer!).",
    whyItMatters:
      "Accidentally marking device registers as cacheable breaks drivers instantly because the CPU reads stale cached status instead of talking to the hardware.",
    terms: [
      { term: "MMIO (Memory-Mapped I/O)", plain: "Hardware device control registers mapped into physical memory addresses that must bypass normal caching." },
      { term: "Write-Combining (WC)", plain: "An uncached mode that groups multiple burst writes together for high-speed streaming to devices like GPUs." },
    ],
  },
  40: {
    n: 40,
    plainEnglish:
      "Tiny electrical noise or high-energy particles can occasionally flip a 0 into a 1 inside a cache cell. To protect data integrity, caches store extra Parity bits (detects a 1-bit flip so a clean line can simply be invalidated and refetched) or SECDED ECC bits (automatically corrects any 1-bit error and detects 2-bit errors).",
    analogy:
      "Parity is a checksum that yells 'typo on this line—fetch a fresh copy!' ECC is spell-check that fixes single-letter typos automatically on the fly.",
    whyItMatters:
      "Server and automotive chips rely on parity and ECC everywhere to prevent silent data corruption over years of continuous uptime.",
    terms: [
      { term: "Parity", plain: "1 extra bit per word/tag that detects any odd number of flipped bits." },
      { term: "SECDED ECC", plain: "Single-Error Correct, Double-Error Detect code—fixes 1 bit-flip silently and flags 2 bit-flips." },
    ],
  },
  41: {
    n: 41,
    plainEnglish:
      "Because caches are shared hardware, how fast a cache responds can accidentally reveal secrets! An attacker on the same chip can time whether their own data got kicked out to figure out which cache sets your program touched—or trick speculative execution into touching secret memory. Modern chips harden caches with scrambling, partitioning, and controlled flushes.",
    analogy:
      "Checking whether a library book is warm or moved from its shelf to guess what page the previous visitor just read.",
    whyItMatters:
      "Cloud servers run different customers on the same CPU silicon, making cache isolation essential to protect encryption keys and passwords.",
    terms: [
      { term: "Timing Side Channel", plain: "Leaking secret information by measuring cache hit vs. miss timing differences." },
      { term: "Cache Partitioning / Scrambling", plain: "Isolating cache ways between programs or randomizing set indexing so attackers cannot deduce addresses." },
    ],
  },
  42: {
    n: 42,
    plainEnglish:
      "Modern processors layer three cache tiers: tiny, ultra-fast private L1 per core; medium private L2 per core; and a huge shared L3 ('Last-Level Cache') stitched across the chip via slices on a ring or mesh network. Because L3 spans the whole die, reaching a far L3 slice takes more cycles than a nearby one (NUCA).",
    analogy:
      "Private L1 is your pocket notebook, L2 is your personal desk drawer, and L3 is the floor-wide shared library distributed across several wings of the building.",
    whyItMatters:
      "Hashing addresses across all L3 slices prevents hotspots and gives every core high aggregate bandwidth to the shared cache.",
    terms: [
      { term: "Last-Level Cache (LLC)", plain: "The largest on-die cache (typically L3) before requests go out to main DRAM." },
      { term: "NUCA (Non-Uniform Cache Architecture)", plain: "A large shared cache where closer slices respond faster than physically distant slices." },
    ],
  },
  43: {
    n: 43,
    plainEnglish:
      "How do L1, L2, and L3 share space? An 'inclusive' L3 forces every line in L1/L2 to also sit in L3 (making coherence checks easy, though evicting from L3 forces 'back-invalidation' out of L1). An 'exclusive' cache never duplicates lines across levels to maximize total storage. 'Non-inclusive' mixes both without strict rules.",
    analogy:
      "Inclusive = the main catalog must hold a copy of every book on everyone's desk. Exclusive = if a book is on your desk, its shelf slot in the main library stays free for a different book.",
    whyItMatters:
      "Intel servers moved from inclusive toward non-inclusive L3s as per-core L2 sizes grew large enough to rival L3 slices.",
    terms: [
      { term: "Inclusive Cache", plain: "Every line in upper caches (L1/L2) is guaranteed to also exist in the lower cache (L3)." },
      { term: "Exclusive Cache", plain: "A line exists in only one cache level at a time, maximizing total unique cached bytes." },
      { term: "Back-Invalidation", plain: "Removing a line from L1/L2 when an inclusive L3 evicts that line." },
    ],
  },
  44: {
    n: 44,
    plainEnglish:
      "A simple 'blocking' cache freezes and refuses all new requests the moment a single miss occurs until RAM replies 150 cycles later. A 'non-blocking' (lockup-free) cache records the miss in a side table and immediately keeps serving hits and even accepting more misses in parallel.",
    analogy:
      "Blocking is a waiter standing frozen at the kitchen window for 20 minutes waiting for table 1's steak before even taking table 2's drink order. Non-blocking is clipping the ticket to the wheel and serving other tables.",
    whyItMatters:
      "Every modern out-of-order CPU and GPU relies on non-blocking caches so one slow DRAM miss doesn't freeze the entire processor.",
    terms: [
      { term: "Blocking Cache", plain: "A cache that stalls all incoming lookups while a miss is being resolved." },
      { term: "Non-Blocking (Lockup-Free) Cache", plain: "A cache that keeps serving hits and overlapping misses while earlier misses are still waiting." },
    ],
  },
  45: {
    n: 45,
    plainEnglish:
      "MSHRs (Miss Status Holding Registers) are the 'clipboard' inside a non-blocking cache that tracks every miss currently waiting on lower memory. If two instructions miss on the SAME 64-byte line, the MSHR merges them ('secondary miss') so only one DRAM request is sent. If all MSHRs fill up, the cache has to stall.",
    analogy:
      "An order-tracking board at a cafe: if two coworkers ask for the same pot of coffee already brewing, you attach both cups to the same ticket instead of starting a second pot.",
    whyItMatters:
      "The number of MSHR entries directly caps how much Memory-Level Parallelism (MLP) a core can sustain.",
    terms: [
      { term: "MSHR", plain: "Miss Status Holding Register—hardware table tracking outstanding cache misses and who is waiting for them." },
      { term: "Primary vs. Secondary Miss", plain: "The first miss allocates an MSHR and sends a bus request; later misses to the same line attach to that existing MSHR." },
    ],
  },
  46: {
    n: 46,
    plainEnglish:
      "'Hit-under-miss' means the cache can still answer fast hits while waiting on one slow miss. 'Miss-under-miss' means the cache can also launch a 2nd, 3rd, or 10th independent miss at the same time—multiplying effective memory bandwidth dramatically inside an out-of-order core.",
    analogy:
      "While waiting 10 minutes for water to boil (miss #1), you still slice onions (hit-under-miss) AND put another pot in the oven (miss-under-miss).",
    whyItMatters:
      "Hit-under-miss helps a little; miss-under-miss combined with a deep Reorder Buffer (ROB) is what lets CPUs saturate DDR5 and HBM memory buses.",
    terms: [
      { term: "Hit-Under-Miss", plain: "Serving cache hits cleanly while an earlier cache miss is still waiting on memory." },
      { term: "Miss-Under-Miss", plain: "Issuing and overlapping multiple simultaneous cache misses via multiple MSHRs." },
    ],
  },
  47: {
    n: 47,
    plainEnglish:
      "When a 64-byte cache line arrives from RAM in several 8- or 16-byte chunks, the CPU might only be waiting on byte #48. With 'Critical-Word-First,' memory sends that exact needed chunk first; with 'Early Restart,' the cache forwards that chunk straight to the CPU right away instead of waiting for the rest of the 64 bytes.",
    analogy:
      "Opening the exact page you need out of a box of delivered textbooks the second it lands on the porch, before unpacking the rest of the box.",
    whyItMatters:
      "Shaves precious clock cycles off the true load-use penalty on cache misses without shrinking the 64-byte line size.",
    terms: [
      { term: "Critical-Word-First", plain: "Asking lower memory to transmit the requested word of a cache line first, before the remaining words." },
      { term: "Early Restart", plain: "Unblocking the waiting CPU instruction the instant the critical word arrives, while the rest of the line finishes filling." },
    ],
  },
  48: {
    n: 48,
    plainEnglish:
      "Out-of-order CPUs execute instructions speculatively, so they CANNOT write directly into the cache until an instruction is 100% confirmed ('committed'). Instead, pending writes sit safely in a 'Store Buffer' until commit—and adjacent stores to the same line can even merge via Write Combining.",
    analogy:
      "Drafting edits on sticky notes in a 'Pending Tray' (Store Buffer) so if you realize you took the wrong branch in the code, you just shred the sticky notes without corrupting the official cache.",
    whyItMatters:
      "Because each core hides its uncommitted writes in its own private Store Buffer, other cores don't see them immediately—which is why memory ordering bugs happen!",
    terms: [
      { term: "Store Buffer", plain: "A per-core queue holding speculative and committed stores until they safely drain into the L1 cache." },
      { term: "Architectural Commit", plain: "The point where an instruction is guaranteed not to be canceled by a mispredicted branch or exception." },
    ],
  },
  49: {
    n: 49,
    plainEnglish:
      "Students often confuse these two terms: 'Cache Coherence' is about ONE memory address (making sure all cores agree on its latest value and never have two different writers at once). 'Memory Consistency' is about the ORDER across MULTIPLE different addresses (if Core 0 writes Data then sets Ready=1, does Core 1 see Data before Ready=1?).",
    analogy:
      "Coherence = everyone agrees on the current score of Game A. Consistency = if Team A posts 'We won!' before 'Trophy delivered,' observers see those two announcements in a legal order.",
    whyItMatters:
      "A system can have 100% bug-free cache coherence and still fail multi-threaded code unless memory consistency rules and barriers are respected.",
    terms: [
      { term: "Cache Coherence (SWMR)", plain: "Single-Writer Multiple-Reader rule for any single memory address across all cores." },
      { term: "Memory Consistency", plain: "Rules defining the legal order in which reads and writes to different addresses become visible across cores." },
    ],
  },
  50: {
    n: 50,
    plainEnglish:
      "To enforce the rule 'either one core can write, or many cores can read,' every cache line carries a state tag—most famously MESI or MOESI: Modified (mine & edited), Owned (edited & shared cleanly with readers), Exclusive (mine & unedited, free to edit silently), Shared (read-only copy), or Invalid (empty/stale).",
    analogy:
      "Shared = reading a shared Google Doc in View-Only mode. Exclusive = you checked out the only copy; Modified = you started typing edits; Owned = you're holding the master edited copy while letting others peek.",
    whyItMatters:
      "Exclusive (E) avoids extra bus traffic on private variables; Owned (O) lets cores pass dirty data directly core-to-core without a slow trip to DRAM.",
    terms: [
      { term: "MSI / MESI / MOESI", plain: "Standard coherence state machines tracking whether a cache line is Modified, Owned, Exclusive, Shared, or Invalid." },
      { term: "RFO (Read-For-Ownership)", plain: "A request asking to get a cache line with exclusive write permission, invalidating all other cores' copies." },
    ],
  },
  51: {
    n: 51,
    plainEnglish:
      "How do cores find out who has a copy of a line? Small chips (4–8 cores) use 'Snooping'—every core broadcasts requests onto a shared wire and all caches listen in. Huge server chips (32–128+ cores) would choke on broadcasts, so they use a 'Directory'—a central ledger at L3/home that sends messages ONLY to cores actually holding that line.",
    analogy:
      "Snooping is shouting across a small room ('Does anyone have file #42?'). Directory coherence is checking a central library checkout ledger and texting only the two people who borrowed copies.",
    whyItMatters:
      "Understanding snoop broadcast limits explains why modern high-core-count CPUs use directory slices and snoop filters.",
    terms: [
      { term: "Snooping", plain: "Broadcasting coherence requests so all caches listen and check their tags in parallel." },
      { term: "Coherence Directory / Snoop Filter", plain: "A tracking table recording which cores currently cache each line so invalidations go only where needed." },
    ],
  },
  52: {
    n: 52,
    plainEnglish:
      "Cache coherence tracks ownership per 64-byte cache line—not per 4-byte integer. If Core 0 repeatedly updates counterA and Core 1 updates counterB, and those two unrelated variables happen to sit inside the SAME 64-byte line, the hardware treats them as fighting over the same line and bounces ownership back and forth ('ping-ponging')!",
    analogy:
      "Two students writing completely separate essays on opposite sides of the same sheet of paper—every time one writes a word, they have to yank the paper back from the other.",
    whyItMatters:
      "False sharing can silently make a 16-core parallel program slower than running on 1 core; padding hot per-thread variables to 64 bytes (`alignas(64)`) fixes it instantly.",
    terms: [
      { term: "False Sharing", plain: "Severe slowdown when different cores write to separate variables that accidentally share the same 64-byte cache line." },
      { term: "alignas(64)", plain: "C/C++ alignment directive placing variables on separate 64-byte cache lines to eliminate false sharing." },
    ],
  },
  53: {
    n: 53,
    plainEnglish:
      "Inside modern SoCs, cores, GPUs, and memory controllers speak structured packet languages—such as ARM AMBA ACE/CHI or RISC-V TileLink—split into separate request, response, snoop, and data channels so messages never block one another and deadlock.",
    analogy:
      "Instead of one single-lane bridge, an interconnect builds dedicated lanes for 'Questions,' 'Replies,' 'Urgent Recalls,' and 'Heavy Trucks' so traffic never freezes nose-to-nose.",
    whyItMatters:
      "CHI and TileLink power everything from smartphone chips and Apple Silicon-class SoCs to cloud ARM servers and open-source RISC-V processors.",
    terms: [
      { term: "AMBA ACE / CHI", plain: "ARM's industry-standard on-chip coherence bus and packetized mesh protocols (Request, Home, Subordinate nodes)." },
      { term: "TileLink", plain: "An open-source chiplet/SoC coherence protocol popular in RISC-V systems." },
    ],
  },
  54: {
    n: 54,
    plainEnglish:
      "Thread-safe operations like `count++` or acquiring a lock must read, add, and write back without another core sneaking in between. Hardware supports this either via 'LL/SC' (load, watch the line, store only if nobody touched it), 'Compare-And-Swap', or 'Near/Far Atomics' that send the math directly to the shared L3 cache when contention is high.",
    analogy:
      "If 32 people all want to add 1 to a shared tally on a distant whiteboard, instead of passing the whole board around 32 times, everyone just yells '+1!' to the person standing at the board (far atomic).",
    whyItMatters:
      "Modern ARMv8 LSE and x86 atomics use far/cache-home atomics to stop high-core-count locks from collapsing under cache-line ping-pong.",
    terms: [
      { term: "LL/SC (Load-Linked / Store-Conditional)", plain: "An atomic pair that reads a value and succeeds on the write only if no other core modified that line in between." },
      { term: "Far (Home) Atomic", plain: "Sending an atomic operation packet directly to the shared L3/Home node instead of pulling the cache line to the core." },
    ],
  },
  55: {
    n: 55,
    plainEnglish:
      "Every running program lives inside its own clean 'Virtual Address' space (so two programs can both use address `0x4000` without crashing into each other). The CPU and OS quietly translate those fake Virtual Addresses into real 'Physical Addresses' in RAM—while keeping the lowest 12 bits (inside a 4 KB page) identical.",
    analogy:
      "Hotel guests have private room numbers like 'My Bedroom' (virtual address), while the hotel master key maps each guest's request to an actual physical room number like 'Room 412' (physical address).",
    whyItMatters:
      "Virtual memory gives every app memory protection, isolation, and clean address layout—and the invariant 12-bit page offset is the secret behind fast L1 caches!",
    terms: [
      { term: "Virtual vs. Physical Address", plain: "Software uses private Virtual Addresses; hardware RAM uses actual Physical Addresses." },
      { term: "Page Offset (12 bits)", plain: "The bottom 12 bits of a 4 KB memory page, which stay unchanged during address translation." },
    ],
  },
  56: {
    n: 56,
    plainEnglish:
      "The MMU (Memory Management Unit) is the hardware translator that converts Virtual Addresses into Physical Addresses using multi-level lookup maps ('Page Tables') built by the operating system. Huge Pages (2 MB or 1 GB) collapse those map levels so big programs spend far less time walking tables in RAM.",
    analogy:
      "Looking up a street on a 4-level atlas (Country → State → City → Street) takes 4 steps unless you have a regional shortcut map (Huge Page).",
    whyItMatters:
      "A single page-table walk on a cache miss can require up to 4 extra memory lookups—turning one slow RAM fetch into five!",
    terms: [
      { term: "MMU (Memory Management Unit)", plain: "Hardware inside the core that translates virtual addresses and enforces read/write/execute permissions." },
      { term: "Page Table Walker", plain: "Hardware that traverses multi-level OS page tables in memory when a translation isn't cached." },
    ],
  },
  57: {
    n: 57,
    plainEnglish:
      "Because walking page tables in RAM on every instruction would be painfully slow, CPUs keep a tiny, ultra-fast shortcut cache called the TLB (Translation Lookaside Buffer) that remembers recent Virtual-to-Physical translations. Address tags called ASID/PCID let multiple apps share the TLB without wiping it on every context switch.",
    analogy:
      "A sticky note on your monitor with the phone numbers you dial all day so you don't have to flip through the 4-volume company directory every call.",
    whyItMatters:
      "Working on data scattered across thousands of pages overflows the TLB ('TLB thrashing'), causing hidden page-walk stalls even when data is small.",
    terms: [
      { term: "TLB (Translation Lookaside Buffer)", plain: "A fast small cache storing recent Virtual-to-Physical address translations." },
      { term: "TLB Shootdown", plain: "An OS message forcing other CPU cores to delete stale TLB entries when memory permissions or mappings change." },
    ],
  },
  58: {
    n: 58,
    plainEnglish:
      "In a PIPT (Physically Indexed, Physically Tagged) cache, the CPU translates Virtual → Physical via the TLB FIRST, and only then looks up the cache using the real physical address. It is completely bug-free against virtual aliasing, so L2 and L3 always use PIPT—though waiting for the TLB first is too slow for L1.",
    analogy:
      "Translating a nickname into a real employee ID at reception before walking into the mailroom—zero mix-ups, just one extra step upfront.",
    whyItMatters:
      "PIPT is the clean, rock-solid standard for L2 and L3 caches where one extra cycle for translation doesn't hurt.",
    terms: [
      { term: "PIPT", plain: "Physically Indexed, Physically Tagged—both the cache set index and tag match use physical address bits." },
    ],
  },
  59: {
    n: 59,
    plainEnglish:
      "VIPT (Virtually Indexed, Physically Tagged) is the clever trick behind nearly every modern L1 cache. It uses the un-translated bottom bits (page offset) to open the cache set AT THE SAME TIME the TLB translates the upper bits into a physical tag! As long as each 'way' is no bigger than one 4 KB page, it runs fast AND avoids virtual aliasing bugs.",
    analogy:
      "While reception looks up the building floor (TLB), you already walk to the right apartment letter (page offset) so both arrive at the door at the exact same second.",
    whyItMatters:
      "VIPT explains why a 32 KB L1 cache with 4 KB pages MUST have at least 8 ways (32 KB / 4 KB = 8) so index bits stay inside the safe 12-bit page offset!",
    terms: [
      { term: "VIPT", plain: "Virtually Indexed, Physically Tagged—runs TLB translation and cache set indexing in parallel." },
      { term: "VIPT Golden Rule", plain: "Keep (Cache Size ÷ Ways) ≤ Page Size so virtual index bits never cross into translated bits." },
    ],
  },
  60: {
    n: 60,
    plainEnglish:
      "A VIVT (Virtually Indexed, Virtually Tagged) cache skips the TLB completely on hits by using raw virtual addresses for both index and tag. While tempting for speed, it creates nasty bugs whenever two processes use the same virtual address for different RAM (homonyms) or two virtual addresses point to the same RAM (synonyms)—requiring costly flushes.",
    analogy:
      "Filing folders strictly by nicknames like 'Home': two roommates both calling different houses 'Home' immediately grab each other's mail unless you empty the mailbox every time someone switches.",
    whyItMatters:
      "Modern general-purpose data caches avoid VIVT because its flush and synonym headaches outweigh saving a single cycle.",
    terms: [
      { term: "VIVT", plain: "Virtually Indexed, Virtually Tagged—skipping physical translation during cache lookup." },
    ],
  },
  61: {
    n: 61,
    plainEnglish:
      "Cache aliasing comes in two flavors: 'Synonyms' happen when two different virtual addresses map to the same physical RAM (like shared memory) and accidentally end up in two separate cache sets—causing stale updates. 'Homonyms' happen when two apps use the same virtual address for different RAM.",
    analogy:
      "Synonym: 'Robert' and 'Bob' are the same person, so updating 'Bob's balance' leaves 'Robert's balance' stale. Homonym: two different students named 'Alex' getting each other's grades.",
    whyItMatters:
      "Keeping VIPT index bits within the 12-bit page offset (or using OS page coloring) eliminates synonym bugs completely in hardware.",
    terms: [
      { term: "Synonym", plain: "Two different virtual addresses mapped to the same physical byte." },
      { term: "Homonym", plain: "The same virtual address used by two different programs to mean different physical bytes." },
      { term: "Page Coloring", plain: "An OS allocator trick picking physical pages whose color bits match the virtual index so synonyms land in the same cache set." },
    ],
  },
  62: {
    n: 62,
    plainEnglish:
      "Because modern CPUs use Store Buffers and reorder instructions out of order, another core can see your writes happen in a surprising order! Different CPUs make different promises: x86 (TSO) keeps most orders intact except Store→Load; ARM and RISC-V use 'Weak Ordering' for extra speed and rely on explicit memory barriers (`DMB`, `MFENCE`, Acquire/Release) to enforce strict order when threads sync.",
    analogy:
      "Posting two letters: in a strict postal system (Sequential Consistency), Letter 2 never arrives before Letter 1. In a fast postal system (Weak Ordering), fast express envelopes can overtake slower ones unless you tie them together with a Memory Barrier.",
    whyItMatters:
      "Lock-free algorithms, spinlocks, and device drivers fail unpredictably unless programmers use proper Acquire/Release atomics or hardware fences.",
    terms: [
      { term: "TSO (Total Store Order)", plain: "x86's memory model: stores finish in order, though a local store buffer can delay them past newer loads." },
      { term: "Weak Ordering", plain: "ARM/RISC-V model allowing hardware to reorder independent loads/stores freely unless separated by barriers." },
      { term: "Memory Barrier / Fence", plain: "An instruction (`MFENCE`, `DMB`, `fence`) forcing earlier memory operations to become visible before later ones." },
    ],
  },
  63: {
    n: 63,
    plainEnglish:
      "Standard DDR memory sticks reach a bandwidth ceiling because signals travel across long motherboard wires over narrow 64-bit channels. HBM (High-Bandwidth Memory) stacks DRAM chips vertically like skyscrapers right beside the processor on a shared silicon bridge ('interposer'), connected by thousands of microscopic vertical copper pins (TSVs)—delivering terabytes per second of bandwidth.",
    analogy:
      "Instead of shipping cargo on a 2-lane highway miles across town (DDR), stack 12 warehouses vertically right next door and connect them with a 1,024-lane conveyor belt (HBM).",
    whyItMatters:
      "Modern AI accelerators, GPUs, and flagship server CPUs rely on HBM3/HBM3e/HBM4 because DDR simply cannot feed thousands of math cores fast enough.",
    terms: [
      { term: "HBM (High-Bandwidth Memory)", plain: "3D-stacked DRAM connected via an ultra-wide 1024-bit+ bus on-package for massive bandwidth." },
      { term: "TSV (Through-Silicon Via)", plain: "Microscopic vertical copper tunnels passing directly through stacked silicon dies." },
      { term: "2.5D Silicon Interposer", plain: "A tiny silicon baseplate holding high-density wiring that links a GPU/CPU die directly to adjacent HBM stacks." },
    ],
  },
  64: {
    n: 64,
    plainEnglish:
      "Each CPU socket only has room for so many DDR memory channels. CXL (Compute Express Link) runs memory-coherent commands over standard PCIe expansion lanes so servers can plug in extra memory pools, share memory cleanly with accelerators, and even pool spare RAM dynamically across multiple server blades (CXL 3.x).",
    analogy:
      "Adding a shared external warehouse connected by high-speed expressways so servers short on local RAM can borrow extra gigabytes from a shared memory pool.",
    whyItMatters:
      "Cloud data centers waste massive amounts of stranded RAM; CXL lets servers expand capacity flexibly without paying for unused CPU sockets.",
    terms: [
      { term: "CXL.io / CXL.cache / CXL.mem", plain: "The three sub-protocols of CXL handling discovery (io), device caching (cache), and CPU load/store memory access (mem)." },
      { term: "Memory Pooling", plain: "Dynamically assigning chunks of a shared CXL RAM appliance to whichever server needs extra capacity." },
    ],
  },
  65: {
    n: 65,
    plainEnglish:
      "Building one gigantic monolithic processor die has become absurdly expensive because a single tiny manufacturing flaw ruins the entire chip. Instead, modern chips break a processor into smaller 'chiplets' (compute tiles, I/O tiles, cache tiles) stitched together on-package using ultra-dense die-to-die links like UCIe that carry coherent cache traffic seamlessly.",
    analogy:
      "Building a giant ship out of pre-tested modular Lego blocks instead of carving it from one massive tree trunk—if one block has a defect, you only replace that small piece.",
    whyItMatters:
      "Chiplet interconnects like UCIe allow AMD, Intel, and AI chipmakers to scale past single-reticle die limits while mixing cutting-edge and cheaper process nodes.",
    terms: [
      { term: "Chiplet", plain: "A smaller specialized silicon die combined with other dies inside one package to act as a single chip." },
      { term: "UCIe", plain: "Universal Chiplet Interconnect Express—an open industry standard for high-speed, low-energy die-to-die links." },
    ],
  },
  66: {
    n: 66,
    plainEnglish:
      "Caches manage themselves automatically using tags, which costs power and can still surprise you with unexpected misses. 'Scratchpad' memory (like GPU Shared Memory or AI accelerator SRAM) drops the tags and puts software in direct control of what sits on chip. Even further, Near-Memory and In-Memory Compute put simple math units right inside DRAM banks to stop moving huge matrices across wires.",
    analogy:
      "A cache is a smart hotel valet who guesses which tools you want; a scratchpad is a blank toolbox you pack manually so nothing gets swapped out behind your back.",
    whyItMatters:
      "GPUs and AI chips get extreme efficiency by combining compiler/programmer-managed scratchpads with compute-near-memory.",
    terms: [
      { term: "Scratchpad Memory (SPM)", plain: "Software-managed on-chip SRAM with its own fixed address range and no hardware tags or automatic eviction." },
      { term: "PIM / CIM (Processing/Compute-in-Memory)", plain: "Placing arithmetic logic right next to or inside DRAM/SRAM arrays to minimize costly data movement." },
    ],
  },
  67: {
    n: 67,
    plainEnglish:
      "Even if two programs cannot read each other's RAM, they share caches—and caches respond much faster on a Hit (~4 cycles) than on a Miss (~150 cycles). In attacks like 'Flush+Reload' or 'Prime+Probe,' an attacker watches those tiny timing differences on shared cache lines or sets to deduce which secret branches or keys a victim program just used.",
    analogy:
      "Checking how long it takes a waiter to return from the pantry: if they're back in 2 seconds, the item was freshly placed on the front counter by the previous customer.",
    whyItMatters:
      "Timing side channels are the final step ('covert channel') used by Spectre-class vulnerabilities to leak secrets across process boundaries.",
    terms: [
      { term: "Flush+Reload", plain: "Flushing a shared read-only cache line, letting the victim run, and timing a reload to see if the victim touched it." },
      { term: "Prime+Probe", plain: "Filling an entire cache set with attacker data, letting the victim run, and timing which lines got evicted." },
    ],
  },
  68: {
    n: 68,
    plainEnglish:
      "To stay fast, CPUs guess which way an `if` branch will go and run instructions ahead of time ('speculative execution'). If the guess was wrong, the CPU cancels those instructions cleanly—EXCEPT any cache lines or buffer entries loaded during the wrong guess stay behind in the cache! Attackers abuse that hidden trace in Spectre and Meltdown attacks.",
    analogy:
      "Starting to pull books off a locked shelf before checking your ID badge: security catches you and cancels your checkout, yet your fingerprints remain on the dust of the book you pulled.",
    whyItMatters:
      "Hardware engineers had to redesign speculative permission checks and store/fill buffers so transient instructions cannot leave secret footprints.",
    terms: [
      { term: "Speculative / Transient Execution", plain: "Instructions executed ahead of a branch/permission check that are later squashed before architectural commit." },
      { term: "Spectre / Meltdown", plain: "Vulnerability classes that read secret data transiently and exfiltrate it through cache timing." },
    ],
  },
  69: {
    n: 69,
    plainEnglish:
      "How do chips stop cache side channels? Hardware defenses include 'Cache Partitioning' (like Intel CAT, giving each app its own dedicated cache ways so they can't evict each other), 'Set Randomization' (scrambling index bits per boot), selective 'LFENCE' barriers that halt risky speculation, and 'Memory Tagging (MTE)' to catch out-of-bounds bugs.",
    analogy:
      "Instead of sharing one open locker room where guests peek at each other's spaces, install locked private stalls (CAT way partitioning) and scramble locker numbers.",
    whyItMatters:
      "Security mitigations always trade off silicon complexity or cache capacity/performance—knowing which defense fits cloud vs. mobile workloads is essential.",
    terms: [
      { term: "Intel CAT (Cache Allocation Technology)", plain: "Hardware bitmasks restricting which L3 cache ways a specific VM or process is allowed to allocate into." },
      { term: "MTE (Memory Tagging Extension)", plain: "4-bit pointer/memory color tags checked on every access to catch buffer overflows and use-after-free bugs." },
    ],
  },
  70: {
    n: 70,
    plainEnglish:
      "At data-center scale (hundreds of thousands of servers), rare hardware bit-flips happen daily. RAS (Reliability, Availability, Serviceability) hardware runs background 'Patrol Scrubbing' to fix silent 1-bit errors before they pile up into 2-bit crashes, and stamps unfixable corrupted lines with a 'Poison Bit' so only the bad job stops instead of crashing the whole server.",
    analogy:
      "Patrol scrubbing is nightly maintenance checking smoke-detector batteries; a Poison Bit is quarantining one spoiled crate of food rather than shutting down the whole supermarket.",
    whyItMatters:
      "Without error containment and poison bits, a single uncorrectable SRAM or HBM flaw can trigger Silent Data Corruption (SDC)—corrupting databases or AI training runs invisibly.",
    terms: [
      { term: "Patrol Scrubbing", plain: "A slow background sweep reading memory and caches periodically to correct single-bit ECC errors before a second bit flips." },
      { term: "Poison Bit", plain: "A metadata flag marking a line with an uncorrectable error so it only faults if actually consumed." },
      { term: "SDC (Silent Data Corruption)", plain: "The worst hardware failure: computing or storing wrong data without raising any error or crash." },
    ],
  },
  71: {
    n: 71,
    plainEnglish:
      "The Roofline Model is a simple chart that tells you immediately whether your program is held back by memory bandwidth ('Memory-Bound') or by CPU/GPU math speed ('Compute-Bound'). You measure 'Arithmetic Intensity' (how many math operations you do per byte moved from RAM): low-intensity code hits the sloped memory ceiling; high-intensity code hits the flat peak-FLOPs roof.",
    analogy:
      "An assembly line's output is capped either by how fast parts arrive on the delivery truck (memory roof) or how fast workers assemble them (compute roof)—buying faster workers won't help if the truck is empty.",
    whyItMatters:
      "Before optimizing any code, plotting it on the Roofline stops you from wasting weeks tuning math when your kernel is 100% starved by memory bandwidth!",
    terms: [
      { term: "Arithmetic Intensity (AI)", plain: "Ratio of math operations (FLOPs) performed per byte of memory transferred (FLOPs/Byte)." },
      { term: "Ridge Point", plain: "The knee on the Roofline chart where a chip transitions from memory-bandwidth bound to compute bound." },
    ],
  },
  72: {
    n: 72,
    plainEnglish:
      "Don't guess why a program runs slowly—measure it! Modern CPUs contain built-in hardware stopwatches called Performance Monitoring Units (PMUs) that count exact L1/L2/L3 misses, TLB page walks, branch mispredicts, and cycles spent stalled on memory (`perf stat`).",
    analogy:
      "An engine diagnostic scanner plugging into a car's dashboard to tell you whether you lost speed because of low fuel pressure or clogged tires.",
    whyItMatters:
      "Reading PMU counters like LLC MPKI and Top-Down Memory-Bound stalls pinpoints the exact hardware bottleneck in minutes.",
    terms: [
      { term: "PMU (Performance Monitoring Unit)", plain: "Special hardware counters inside the CPU recording cache hits, misses, stalls, and instructions retired." },
      { term: "Top-Down Analysis", plain: "A structured profiling method classifying lost CPU pipeline slots into Frontend, Backend/Memory, Bad Speculation, or Retiring." },
    ],
  },
  73: {
    n: 73,
    plainEnglish:
      "Software, compilers, and the OS can dramatically speed up memory without changing a single transistor: 'Loop Tiling' keeps array chunks small enough for L1/L2; 'Padding' stops false sharing and set conflicts; 'Huge Pages' shrink TLB misses; and 'NUMA-Aware Allocation' puts memory in the DRAM bank physically attached to the socket running your thread.",
    analogy:
      "Even with the exact same kitchen, prepping ingredients into neat trays (tiling), giving each cook their own workspace (padding), and placing supplies near the stove they're using (NUMA) makes meals finish 5× faster.",
    whyItMatters:
      "Hardware gives you peak capability, but compiler and OS memory co-design determines whether real applications actually achieve 10% or 90% of that speed.",
    terms: [
      { term: "Loop Tiling", plain: "Restructuring nested loops so working subsets fit completely inside L1/L2 cache." },
      { term: "NUMA (Non-Uniform Memory Access)", plain: "Multi-socket server design where accessing local DRAM on your own CPU socket is faster than crossing to another socket's DRAM." },
    ],
  },
};

export const CORE_GLOSSARY_TERMS: StudentTerm[] = (() => {
  const map = new Map<string, string>();
  const seed: StudentTerm[] = [
    { term: "Cache", plain: "A small, ultra-fast on-chip memory that automatically stores copies of recently used data from main RAM." },
    { term: "Cache Line (64 B)", plain: "The fixed 64-byte block size moved between cache levels and DRAM on a miss." },
    { term: "Hit vs. Miss", plain: "A hit finds the requested data in the cache right away; a miss means it isn't there and must be fetched from a slower level." },
    { term: "SRAM vs. DRAM", plain: "SRAM uses 6 transistors per bit (fast, expensive, no refresh, used for caches); DRAM uses 1 transistor + 1 capacitor (dense, cheap, needs refresh, used for main RAM)." },
    { term: "Tag / Index / Offset", plain: "The three slices of a memory address: Offset picks the byte inside a line, Index picks the cache row (set), and Tag verifies which memory block is stored." },
    { term: "Set & Way", plain: "A cache row is a Set; the number of slots per row is the number of Ways (e.g., an 8-way set-associative cache holds 8 blocks per set)." },
    { term: "Write-Back vs. Write-Through", plain: "Write-back marks modified cache lines Dirty and writes to RAM only on eviction; Write-through writes to lower memory on every store." },
    { term: "Coherence vs. Consistency", plain: "Coherence keeps all cores agreeing on the latest value of ONE address; Consistency defines the legal ordering across MULTIPLE addresses." },
    { term: "TLB & MMU", plain: "The MMU translates virtual addresses to physical RAM addresses; the TLB caches recent translations so page-table walks aren't needed every cycle." },
    { term: "MSHR", plain: "Miss Status Holding Register—tracks in-flight cache misses so the CPU can keep working and overlap multiple misses." },
  ];
  for (const item of seed) {
    map.set(item.term, item.plain);
  }
  for (const g of Object.values(STUDENT_GUIDES)) {
    for (const t of g.terms) {
      if (!map.has(t.term)) {
        map.set(t.term, t.plain);
      }
    }
  }
  return Array.from(map.entries())
    .map(([term, plain]) => ({ term, plain }))
    .sort((a, b) => a.term.localeCompare(b.term));
})();
