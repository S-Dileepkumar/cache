import { Chapter, Checklist, DiagramFrame, Equation, Layer, Matrix } from "@/manual/ui";
import { LitmusLab } from "@/manual/LitmusLab";
import { ViptLab } from "@/manual/ViptLab";

export function Module6() {
  return (
    <>
      <header id="m6" className="scroll-mt-24 mt-14 mb-8 max-w-3xl">
        <p className="font-mono text-xs tracking-[0.16em] text-accent uppercase">Module 6 · Topics 55–62</p>
        <h2 className="mt-1 text-3xl font-semibold tracking-tight">Virtual memory and cache interaction</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Where the ISA’s flat virtual address space slams into physical cache geometry: radix page walkers, TLBs, PIPT vs. VIPT vs. VIVT trade-offs, virtual synonym/homonym aliasing, and the hardware memory-ordering fences (<code className="font-mono text-[0.88em]">TSO</code>, <code className="font-mono text-[0.88em]">DMB</code>, <code className="font-mono text-[0.88em]">MFENCE</code>, acquire/release) that finalize silicon correctness.
        </p>
      </header>
      <Topic55 />
      <Topic56 />
      <Topic57 />
      <Topic58 />
      <Topic59 />
      <ViptLab />
      <Topic60 />
      <Topic61 />
      <Topic62 />
      <LitmusLab />
    </>
  );
}

function Topic55() {
  return (
    <Chapter
      id="t55"
      n={55}
      title="Physical and virtual addresses"
      kicker="Virtual address spaces, physical page frames, invariant page offset bits, and privilege rings."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Every process believes it owns a private contiguous 64-bit address space (<code className="font-mono text-[0.88em]">0x0000...</code> to <code className="font-mono text-[0.88em]">0xFFFF...</code>), yet dozens of processes, kernel pages, and hypervisors share one physical DRAM array. Virtual memory interposes a per-page translation (<code className="font-mono text-[0.88em]">VA → PA</code>) that delivers process isolation, demand paging, and sparse address spaces—creating an immediate hardware timing crisis because every load starts with a Virtual Address while memory buses demand a Physical Address!
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Invariant Page Offset Bits (<code className="font-mono text-[0.88em]">[11:0]</code> for 4 KB pages).</strong> Translation operates at page granularity (4 KB, 16 KB, 64 KB, 2 MB, or 1 GB), never byte granularity! Therefore, the lower p = log₂(PageSize) bits of the Virtual Address pass straight through into the Physical Address <strong>completely untouched (<code className="font-mono text-[0.88em]">VA[11:0] == PA[11:0]</code>)</strong>. Only the upper <strong>Virtual Page Number (<code className="font-mono text-[0.88em]">VPN</code>)</strong> translates into a <strong>Physical Frame Number (<code className="font-mono text-[0.88em]">PFN</code>)</strong>.
        </p>
        <p>
          <strong>Canonical Sign-Extension &amp; Privilege Rings.</strong> On 48-bit x86-64 / ARMv8, bits <code className="font-mono text-[0.88em]">[63:48]</code> must be canonical sign-extensions of bit 47 (User space <code className="font-mono text-[0.88em]">0x0000...</code>, Kernel space <code className="font-mono text-[0.88em]">0xFFFF...</code>). Hardware checks canonical form + privilege bits (<code className="font-mono text-[0.88em]">U/S</code>, <code className="font-mono text-[0.88em]">R/W/X</code>, <code className="font-mono text-[0.88em]">SMEPs/SMAPs</code>) inside the AGU/TLB stage before committing any memory access.
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>5-Level Paging (57-bit VA) &amp; Top-Byte Ignore (TBI / LAM).</strong> Cloud servers with multi-terabyte RAM outgrew 48-bit VA (256 TB) and moved to 57-bit 5-level paging (128 PB). Meanwhile, ARM TBI (<code className="font-mono text-[0.88em]">TCR_EL1.TBI</code>) and Intel LAM mask out bits <code className="font-mono text-[0.88em]">[63:56]</code> so software runtimes can pack pointer tags into the top byte without faulting canonical checks!
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.55 — VA → PA Translation Decomposition"
          expr="VA = [ VPN (VA_bits - p)  |  PageOffset (p) ]   →   PA = [ PFN (PA_bits - p)  |  PageOffset (p) ]"
          note="Notice VPN width and PFN width need not match! A 48-bit VA can map onto a 40-bit or 52-bit PA."
        />
        <p>
          <strong>Worked Example (4 KB page, 48-bit VA, 40-bit PA):</strong><br />
          • <code className="font-mono text-[0.88em]">VA = 0x0000_7FFF_1234_5678</code> → <code className="font-mono text-[0.88em]">PageOffset = VA[11:0] = 0x678</code> (12 bits); <code className="font-mono text-[0.88em]">VPN = 0x0000_7FFF_12345</code> (36 bits).<br />
          • Suppose OS maps that VPN to <code className="font-mono text-[0.88em]">PFN = 0x00_89ABC</code> (28 bits).<br />
          • Resulting <code className="font-mono text-[0.88em]">PA = 0x00_89ABC_678</code> (40 bits). The low 12 bits <code className="font-mono text-[0.88em]">0x678</code> were known at Cycle 0 without waiting for translation!
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="48-bit VA → 40-bit PA Mapping Across the 4 KB Invariant Boundary">
          <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Virtual to physical address translation">
            <rect x="20" y="20" width="360" height="32" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-blb)" />
            <text x="200" y="40" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">VPN [47:12] (36 bits)</text>
            <rect x="386" y="20" width="234" height="32" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="503" y="40" textAnchor="middle" fill="var(--color-good)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Page Offset [11:0] (12b)</text>

            <line x1="200" y1="52" x2="200" y2="74" stroke="var(--color-trace-blb)" strokeWidth="2" />
            <text x="255" y="67" fill="var(--color-accent)" fontSize="9" fontFamily="IBM Plex Mono, monospace">dTLB / PTW</text>
            <line x1="503" y1="52" x2="503" y2="74" stroke="var(--color-good)" strokeWidth="2" />

            <rect x="100" y="74" width="280" height="32" rx="4" fill="var(--color-bg)" stroke="var(--color-accent)" />
            <text x="240" y="94" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">PFN [39:12] (28 bits)</text>
            <rect x="386" y="74" width="234" height="32" rx="4" fill="var(--color-bg)" stroke="var(--color-good)" />
            <text x="503" y="94" textAnchor="middle" fill="var(--color-good)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Page Offset [11:0] (Identical)</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Base page sizes in modern architectures"
          headers={["ISA / OS", "Base Page Size", "Offset Bits", "Impact on L1 VIPT"]}
          rows={[
            ["x86-64 / Linux ARM64", "4 KB", "12 bits", "Caps alias-free L1 way size at 4 KB"],
            ["Apple Silicon (macOS)", "16 KB", "14 bits", "Allows 128 KB 8-way alias-free L1!"],
            ["Enterprise ARM64 / PPC", "64 KB", "16 bits", "Slashes TLB pressure; slight internal frag"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify canonical VA checks trap before TLB/cache lookup when non-canonical pointers are formed.",
            "Confirm Page Offset bits [p-1:0] pass through translation uncorrupted across 4 KB, 2 MB, and 1 GB page modes.",
            "Check privilege-ring (`CPL`/`EL`) and NX/UXN execute bits on every instruction and data access.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic56() {
  return (
    <Chapter
      id="t56"
      n={56}
      title="Memory Management Unit (MMU)"
      kicker="4-level/5-level radix page tables, Page Table Entries (PTE), hardware page table walkers, and huge pages (2 MB / 1 GB)."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          A flat page table mapping a 48-bit virtual space (68 billion 4 KB pages) would consume <strong>512 GB of RAM per process</strong>! Thus, CPUs store page mappings in a sparse multi-level <strong>radix tree</strong> (PML4/PML5). When the TLB misses, the MMU’s <strong>Hardware Page Table Walker (PTW)</strong> traverses 4 or 5 memory pointers—turning a single load miss into up to 5 dependent DRAM reads unless cached!
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>4-Level Radix Walk (x86-64 / ARM Sv48, 9 bits per level = 512 × 8B = 4 KB table):</strong><br />
          <code className="font-mono text-[0.88em]">CR3</code> / <code className="font-mono text-[0.88em]">TTBR0</code> holds the physical root pointer. The PTW slices <code className="font-mono text-[0.88em]">VA[47:12]</code> into four 9-bit indices (<code className="font-mono text-[0.88em]">L4 [47:39] → L3 [38:30] → L2 [29:21] → L1 [20:12]</code>). Each step issues a <em>physical load through L1D/L2/L3</em> (page walks are cache-coherent!) to read an 8-byte PTE containing the next table’s PFN plus permission/attribute bits (<code className="font-mono text-[0.88em]">Present, R/W, U/S, A/D, NX, PAT/MAIR</code>).
        </p>
        <p>
          <strong>Huge Pages (<code className="font-mono text-[0.88em]">2 MB</code> and <code className="font-mono text-[0.88em]">1 GB</code>) &amp; MMU Paging-Structure Caches.</strong> Setting the <code className="font-mono text-[0.88em]">PS</code> (Page Size) bit at <code className="font-mono text-[0.88em]">L2</code> terminates the walk 1 level early for a <strong>2 MB huge page</strong>; setting it at <code className="font-mono text-[0.88em]">L3</code> terminates 2 levels early for a <strong>1 GB page</strong>. Moreover, modern MMUs embed tiny <strong>Page Walk Caches (PWC / PDE Cache)</strong> caching upper <code className="font-mono text-[0.88em]">L4/L3/L2</code> entries so most walks only perform 1 leaf <code className="font-mono text-[0.88em]">L1</code> read instead of 4 sequential reads!
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>2D Nested / Extended Page Walks (EPT / Stage-2 Virtualization).</strong> Inside a VM, translating a Guest Virtual Address (<code className="font-mono text-[0.88em]">GVA</code>) through a 4-level guest page table requires translating <em>every single guest PTE’s physical address</em> through a 4-level host EPT! Without PWCs and huge pages, 1 TLB miss explodes into 4 × 5 + 4 = <strong>24 memory accesses</strong>! Hardware Page Walk Caches and 2D TLB caching are mandatory for cloud virtualization.
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.56 — Worst-Case Page Walk Memory References"
          expr="Refs_native = L_levels + 1   |   Refs_virtualized = (L_guest + 1) · (L_host + 1) - 1"
          note="4-level native = 4 PTE reads + 1 data read = 5 accesses; 4-level EPT = up to 24 accesses!"
        />
        <p>
          <strong>Worked Virtualization Penalty:</strong> Suppose 1 DRAM read = <code className="font-mono text-[0.88em]">150 cyc</code>. An uncached 4-level native page walk takes <code className="font-mono text-[0.88em]">4 × 150 = 600 cycles</code>. With an L2/L3 hit on upper levels + a PWC hit on <code className="font-mono text-[0.88em]">L4/L3/L2</code>, only the leaf <code className="font-mono text-[0.88em]">L1</code> PTE is fetched (~40 cyc in L3), cutting walk penalty by 15×!
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="4-Level Hardware Radix Page Table Walk (48-bit VA)">
          <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="4-level page table walk">
            {[
              ["CR3 Root", "L4 [47:39]", 20],
              ["PML4E", "L3 [38:30]", 145],
              ["PDPTE", "L2 [29:21]", 270],
              ["PDE", "L1 [20:12]", 395],
              ["PTE Leaf", "PA [39:0]", 520],
            ].map(([top, bot, x], i) => (
              <g key={String(top)}>
                <rect x={Number(x)} y="30" width="104" height="54" rx="4" fill={i === 4 ? "var(--color-good)" : "var(--color-surface-2)"} opacity={i === 4 ? 0.2 : 1} stroke={i === 4 ? "var(--color-good)" : "var(--color-accent)"} />
                <text x={Number(x) + 52} y="53" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">{top}</text>
                <text x={Number(x) + 52} y="70" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">{bot}</text>
                {i < 4 ? <line x1={Number(x) + 104} y1="57" x2={Number(x) + 125} y2="57" stroke="var(--color-fg)" strokeWidth="1.6" /> : null}
              </g>
            ))}
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Page size & MMU scaling"
          headers={["Page Size", "TLB Reach (1024-entry STLB)", "Walk Levels", "Cost"]}
          rows={[
            ["4 KB", "4 MB", "4 levels (or 5)", "High TLB miss rate on GB heaps"],
            ["2 MB", "2 GB", "3 levels", "Memory fragmentation on small allocs"],
            ["1 GB", "1 TB", "2 levels", "Kernel-reserved / huge database heaps only"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Confirm hardware PTW accesses obey cacheability attributes (WB) and snoop L1D/L2 for coherent OS PTE updates.",
            "Verify atomic Accessed/Dirty (`A`/`D`) bit updates by the hardware PTW use locked/atomic RMW semantics.",
            "Check that speculative page walks never modify `A`/`D` bits or fault on unconfirmed branch paths.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic57() {
  return (
    <Chapter
      id="t57"
      n={57}
      title="Translation Lookaside Buffer (TLB)"
      kicker="L1 iTLB/dTLB, L2 STLB, ASID/PCID context tags, and inter-processor TLB shootdowns."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Running a 4-level page walk on every load would slow CPU memory speed by 5×. The <strong>Translation Lookaside Buffer (TLB)</strong> is a tiny, ultra-fast hardware cache of recently resolved <code className="font-mono text-[0.88em]">VPN → PFN</code> mappings so 99%+ of translations finish inside 1 clock cycle in parallel with L1 lookup.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>2-Level TLB Hierarchy.</strong><br />
          • <strong>L1 dTLB / iTLB:</strong> Split, tiny (32–96 entries), typically fully-associative CAM (or 4-way + small FA huge-page CAM) answering in <strong>1 cycle</strong>.<br />
          • <strong>L2 STLB (Shared TLB):</strong> Unified, large (1,024–4,096 entries), 8-way to 16-way set-associative SRAM answering in ~7–10 cycles before invoking the Hardware PTW.
        </p>
        <p>
          <strong>ASID / PCID Context Tags.</strong> Without context tags, switching processes (<code className="font-mono text-[0.88em]">CR3</code> write) forces a full TLB flush—causing cold-start page-walk storms every millisecond! Attaching a 12-bit <strong>PCID (x86)</strong> or 16-bit <strong>ASID (ARM/RISC-V)</strong> to every TLB entry lets multiple processes coexist cleanly inside the TLB (with a <code className="font-mono text-[0.88em]">Global</code> bit for shared kernel pages).
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Inter-Processor TLB Shootdowns (The Multicore OS Scaling Cliff).</strong> Hardware keeps <em>caches</em> coherent automatically via MOESI—it does <strong>NOT</strong> keep TLBs coherent across cores (except ARMv8.4+ DVM hardware broadcast <code className="font-mono text-[0.88em]">TLBI</code>)! When an OS unmaps a shared page (<code className="font-mono text-[0.88em]">munmap</code> or CoW), it must update the PTE in RAM and then send an <strong>IPI (Inter-Processor Interrupt)</strong> to every core running that process to execute <code className="font-mono text-[0.88em]">INVLPG</code> / <code className="font-mono text-[0.88em]">INVPCID</code>—burning thousands of cycles per shootdown!
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.57 — TLB Reach"
          expr="TLB_Reach = N_entries · PageSize"
          note="Exceeding TLB Reach triggers continuous STLB misses and page-table walks."
        />
        <p>
          <strong>Worked TLB Reach Comparison (2,048-entry L2 STLB):</strong><br />
          • Using <strong>4 KB pages</strong>: 2048 × 4 KB = <strong>8 MB</strong> reach! A 10 GB database hash table misses the STLB constantly.<br />
          • Using <strong>2 MB huge pages</strong> (e.g., Linux Transparent Huge Pages): 2048 × 2 MB = <strong>4 GB</strong> reach—a <strong>512× jump</strong> in covered working set with zero extra TLB transistors!
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="2-Level TLB Hierarchy with PCID/ASID Tagging">
          <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="2-level TLB hierarchy">
            <rect x="20" y="24" width="145" height="72" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="92" y="48" textAnchor="middle" fill="var(--color-good)" fontSize="10" fontFamily="IBM Plex Mono, monospace">L1 dTLB (64-ent)</text>
            <text x="92" y="66" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">10T CAM · 1 cyc</text>
            <text x="92" y="82" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">[VPN|ASID]→PFN</text>

            <line x1="165" y1="60" x2="215" y2="60" stroke="var(--color-accent)" strokeWidth="2" />
            <rect x="215" y="24" width="175" height="72" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="302" y="48" textAnchor="middle" fill="var(--color-accent)" fontSize="10" fontFamily="IBM Plex Mono, monospace">L2 STLB (2048-ent)</text>
            <text x="302" y="66" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">8-way SRAM · 8 cyc</text>
            <text x="302" y="82" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Unified I + D</text>

            <line x1="390" y1="60" x2="440" y2="60" stroke="var(--color-bad)" strokeWidth="2" />
            <rect x="440" y="24" width="180" height="72" rx="4" fill="var(--color-bg)" stroke="var(--color-bad)" />
            <text x="530" y="48" textAnchor="middle" fill="var(--color-bad)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Hardware PTW + PWC</text>
            <text x="530" y="66" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">4–5 level walk</text>
            <text x="530" y="82" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Coherent L1D/L2 reads</text>
          </svg>
        </DiagramFrame>
        <DiagramFrame title="Context-Switch IPC: Full CR3 Flush Sawtooth vs. 12-Bit PCID/ASID Residency">
          <svg viewBox="0 0 640 112" className="h-auto w-full" role="img" aria-label="PCID vs untagged TLB flush IPC">
            <line x1="44" y1="88" x2="610" y2="88" stroke="var(--color-border)" />
            <line x1="44" y1="16" x2="44" y2="88" stroke="var(--color-border)" />
            <polyline fill="none" stroke="var(--color-good)" strokeWidth="2.2" points="48,26 190,26 195,34 210,26 390,26 395,34 410,26 600,26" />
            <polyline fill="none" stroke="var(--color-bad)" strokeWidth="2.2" points="48,26 188,26 192,78 245,42 388,26 392,78 450,40 600,28" />
            <text x="192" y="102" textAnchor="middle" fill="var(--color-muted)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Ctx Switch #1</text>
            <text x="392" y="102" textAnchor="middle" fill="var(--color-muted)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Ctx Switch #2</text>
            <text x="598" y="20" textAnchor="end" fill="var(--color-good)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">With PCID/ASID (Hot TLB Kept)</text>
            <text x="275" y="72" textAnchor="middle" fill="var(--color-bad)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">No PCID: Cold Page-Walk Storm</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="TLB sizing & invalidation trade-offs"
          headers={["Design Choice", "Benefit", "Cost / Hazard"]}
          rows={[
            ["PCID / ASID Tagging", "Avoids TLB flush on context switch", "Adds 12–16 CAM bits + shootdown tracking"],
            ["Split 4KB vs 2MB L1 TLB", "Avoids CAM mix complexity", "Can underutilize if workload uses 100% 2MB"],
            ["HW Broadcast TLBI (ARM)", "Zero OS IPI interrupt overhead", "Adds coherence fabric DVM traffic"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify `Global (G)` bit entries match across all ASIDs/PCIDs without creating multi-hit CAM shorts.",
            "Confirm `TLBI` / `INVPCID` drains or replays younger speculative instructions using stale translations.",
            "Check that Coalesced Page Table Entries (contiguous bit / huge pages) set proper address mask bits in the CAM.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic58() {
  return (
    <Chapter
      id="t58"
      n={58}
      title="PIPT – Physically Indexed, Physically Tagged"
      kicker="Zero aliasing, simple coherence, and high hit latency due to serial TLB lookup."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          How do you guarantee a cache never suffers virtual synonyms, never needs flushing on context switches, and integrates effortlessly with physical MOESI snoops? Index it AND tag it strictly with the <strong>Physical Address (PIPT)</strong>! The catch is raw physics: you cannot even decode the cache’s wordlines until the dTLB finishes translating <code className="font-mono text-[0.88em]">VA → PA</code>.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Serial Pipeline Dependency.</strong> Cycle 0: AGU computes <code className="font-mono text-[0.88em]">VA</code>. Cycle 1: dTLB CAM searches <code className="font-mono text-[0.88em]">VPN</code> and outputs <code className="font-mono text-[0.88em]">PFN</code>. Cycle 2: Only now can the Set Index bits (<code className="font-mono text-[0.88em]">PA[b+s-1:b]</code>) enter the Cache’s row predecoder to fire Tag RAM and Data RAM! Cycle 3: Physical Tag Compare (<code className="font-mono text-[0.88em]">PFN == Tag</code>) + Way-MUX.
        </p>
        <p>
          Because L2 and L3 sit behind L1 misses where the dTLB has <em>already</em> completed translation, <strong>every L2 and L3 cache in modern silicon is PIPT</strong>!
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Why L1I Sometimes Uses PIPT (or VIPT with extra cycles).</strong> Instruction fetch hits the same 64 B sequential line 4–8 times in a row (fetching 16 B/cycle from a 64 B line). Because the Front-End already buffers the translated <code className="font-mono text-[0.88em]">PFN</code> for the active instruction page (or runs a deeper 10+ cycle front-end branch prediction pipeline), L1I often tolerates PIPT cleanly—whereas L1D’s load-use loop cannot afford +1–2 cycles!
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.58 — PIPT Hit Critical Path"
          expr="T_hit_PIPT = T_AGU + T_dTLB + T_Cache_Decode_Read_Mux"
          note="TLB delay adds strictly in series before Cache wordline activation."
        />
        <p>
          <strong>Worked 4.0 GHz (250 ps/cyc) Penalty:</strong> If dTLB takes 180 ps and L1D array+MUX takes 450 ps, serial PIPT forces 180 + 450 = 630 ps (3 cycles just for lookup → 5-cycle load-use), whereas overlapping TLB + Index (VIPT) finishes in 450 ps (4-cycle load-use)—saving ~5–8% total IPC across SPECint!
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Serial PIPT Pipeline (Zero Aliasing, +1–2 Cycle Latency)">
          <svg viewBox="0 0 640 110" className="h-auto w-full" role="img" aria-label="PIPT serial lookup pipeline">
            <rect x="20" y="30" width="110" height="44" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="75" y="56" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">C0: AGU (VA)</text>
            <line x1="130" y1="52" x2="170" y2="52" stroke="var(--color-fg)" strokeWidth="2" />
            <rect x="170" y="30" width="130" height="44" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-blb)" />
            <text x="235" y="56" textAnchor="middle" fill="var(--color-trace-blb)" fontSize="10" fontFamily="IBM Plex Mono, monospace">C1: dTLB → PA</text>
            <line x1="300" y1="52" x2="340" y2="52" stroke="var(--color-fg)" strokeWidth="2" />
            <rect x="340" y="30" width="135" height="44" rx="4" fill="var(--color-bg)" stroke="var(--color-trace-bl)" />
            <text x="407" y="56" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">C2: Index+SRAM</text>
            <line x1="475" y1="52" x2="515" y2="52" stroke="var(--color-fg)" strokeWidth="2" />
            <rect x="515" y="30" width="105" height="44" rx="4" fill="var(--color-good)" opacity="0.2" stroke="var(--color-good)" />
            <text x="567" y="56" textAnchor="middle" fill="var(--color-good)" fontSize="10" fontFamily="IBM Plex Mono, monospace">C3: Cmp+MUX</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="PIPT engineering balance"
          headers={["Property", "PIPT Behavior"]}
          rows={[
            ["Context Switch Flush", "None required (physical tags & physical index)"],
            ["Virtual Synonyms", "Impossible (one PA always maps to one set)"],
            ["Coherence Snoops", "Direct physical PA lookup (zero reverse translation)"],
            ["Critical Path", "TLB + Cache serialized (used in L2, L3, some L1I)"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Confirm L2/L3 PIPT lookups only launch after valid physical address + memory type resolve from TLB.",
            "Verify L1I PIPT micro-TLB / page-cache hit bypasses full dTLB/iTLB delay when staying on the same 4 KB page.",
            "Check that zero virtual bits leak into L2/L3 index or tag hashes.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic59() {
  return (
    <Chapter
      id="t59"
      n={59}
      title="VIPT – Virtually Indexed, Physically Tagged"
      kicker="Parallel TLB + Cache Set Index lookup and the golden Way Size ≤ Page Size constraint."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          How do you get PIPT’s zero-flush, physical-coherence safety <em>without</em> paying PIPT’s serial TLB-before-SRAM cycle penalty? Start the Cache Set Decode at the exact same clock edge as the dTLB lookup using the <strong>untranslated Virtual Address</strong> (<code className="font-mono text-[0.88em]">VIPT</code>), then compare the resulting <strong>Physical Tag</strong> once the dTLB finishes!
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>The Golden VIPT Constraint (<code className="font-mono text-[0.88em]">Way Size ≤ Page Size</code>).</strong> Remember from Topic 55: bits <code className="font-mono text-[0.88em]">[11:0]</code> (for 4 KB pages) are identical in VA and PA! If <code className="font-mono text-[0.88em]">IndexBits + OffsetBits ≤ PageOffsetBits</code>—which simplifies algebraically to <code className="font-mono text-[0.88em]">CacheCapacity / Ways ≤ PageSize</code>—then every single bit entering the Cache’s Set Index decoder is invariant under translation! Thus, VIPT behaves <strong>100% identically to PIPT</strong> functionally while running <strong>1 cycle faster</strong> in parallel with the dTLB!
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Breaking the Golden Rule (<code className="font-mono text-[0.88em]">Way Size &gt; Page Size</code>, e.g., 64 KB 4-way L1D on 4 KB pages).</strong> Here <code className="font-mono text-[0.88em]">Way Size = 16 KB &gt; 4 KB</code>, so <code className="font-mono text-[0.88em]">VA[13:12]</code> (2 virtual "color" bits!) enter the Set Index. Two virtual synonyms <code className="font-mono text-[0.88em]">VA1</code> and <code className="font-mono text-[0.88em]">VA2</code> mapping to one PA can land in 4 different sets! How do real cores (e.g., ARM Cortex-A76/Neoverse 64 KB 4-way) solve this? Either: (1) <strong>Hardware Synonym Anti-Aliasing</strong> (probe all 4 possible color sets in parallel or store virtual color bits in L2 Snoop Filter to back-invalidate the old color!), or (2) <strong>OS Page Coloring</strong> (restrict OS allocator so <code className="font-mono text-[0.88em]">PA[13:12] == VA[13:12]</code>).
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.59 — Golden Alias-Free VIPT Inequality"
          expr="WaySize = Capacity / Ways ≤ PageSize   ⟺   (s + b) ≤ p"
          note="Color bits = max(0, s + b - p). When Color bits == 0, virtual synonyms cannot alias."
        />
        <p>
          <strong>Worked Industry Examples (64 B lines):</strong><br />
          • <strong>AMD Zen 4 (32 KB 8-way, 4 KB page):</strong> Way Size = <code className="font-mono text-[0.88em]">32 / 8 = 4 KB ≤ 4 KB</code> → <strong>0 color bits (alias-free!)</strong>.<br />
          • <strong>Intel Golden Cove (48 KB 12-way, 4 KB page):</strong> Way Size = <code className="font-mono text-[0.88em]">48 / 12 = 4 KB ≤ 4 KB</code> → <strong>0 color bits!</strong> (Note: 12-way indexing uses 6 bits <code className="font-mono text-[0.88em]">[11:6]</code> inside the 4 KB page!).<br />
          • <strong>Apple M1/M2/M3 (128 KB 8-way, 16 KB page):</strong> Way Size = <code className="font-mono text-[0.88em]">128 / 8 = 16 KB ≤ 16 KB</code> → <strong>0 color bits!</strong>
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <p>
          Use the <strong>VIPT vs. PIPT Parallel Pipeline &amp; Aliasing Detector Lab</strong> directly below to vary Cache Size, Ways, and Page Size and watch virtual color bits appear the instant Way Size exceeds Page Size!
        </p>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="VIPT architecture options"
          headers={["Config", "Color Bits", "Hit Latency", "Synonym Hardware"]}
          rows={[
            ["VIPT (Way ≤ Page)", "0", "Optimal (parallel TLB + SRAM)", "None needed!"],
            ["VIPT (Way > Page) + HW Anti-Alias", "1–2", "Optimal on hit; slow on synonym hit", "L2 tracks VA[13:12] & back-inv"],
            ["VIPT (Way > Page) + OS Page Color", "1–2 (OS constrained)", "Optimal", "Breaks arbitrary mmap() aliasing"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify `s + b ≤ p` for alias-free VIPT across the minimum supported OS page size (4 KB on x86/Linux).",
            "If `Way Size > Page Size`, verify L2 back-invalidation checks all `2^color_bits` sets or stores color bits in directory.",
            "Confirm VIPT Tag RAM stores full physical `PFN` bits down to the page boundary (`PA[PA_bits-1 : p]`) if color bits exist.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic60() {
  return (
    <Chapter
      id="t60"
      n={60}
      title="VIVT – Virtually Indexed, Virtually Tagged"
      kicker="Zero-TLB-delay hits, catastrophic context-switch flushes, and virtual aliasing hazards."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Why consult the TLB on a cache hit at all? In a <strong>VIVT (Virtually Indexed, Virtually Tagged)</strong> cache, both the set index and the tag come straight from the Virtual Address! On a cache hit, the TLB isn’t even needed—delivering minimal latency and zero TLB lookup power. Yet VIVT creates two catastrophic correctness nightmares: <strong>homonyms</strong> and <strong>synonyms</strong>.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Why VIVT Died in General-Purpose Data Caches.</strong><br />
          1. <strong>Homonyms (Same VA, Different PA):</strong> Process A and Process B both map <code className="font-mono text-[0.88em]">VA = 0x400000</code> to two completely different physical frames! If Process A swaps out for Process B, Process B hits Process A’s stale data unless hardware either <em>flushes the entire cache on every context switch</em> or embeds an ASID into every Tag! Even with ASIDs, kernel page remapping requires explicit cache flushes.<br />
          2. <strong>Synonyms (Different VA, Same PA):</strong> Shared libraries or <code className="font-mono text-[0.88em]">mmap</code> aliases map <code className="font-mono text-[0.88em]">VA1</code> and <code className="font-mono text-[0.88em]">VA2</code> to the same physical frame. In VIVT, they occupy two separate sets and two separate tags—creating incoherent duplicate copies inside a single core!
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Where VIVT Still Survives: L0 µop Caches &amp; Legacy Embedded L1I.</strong> Today’s x86/ARM <strong>µop caches (DSB)</strong> and some tiny read-only L1I caches still use VIVT (tagged by <code className="font-mono text-[0.88em]">VA + ASID/mode</code>) because instructions are rarely written directly—and any OS page-table/SMC edit flushes the µop cache cleanly! For read/write L1D, VIVT is extinct in SMP CPUs because physical snoops (<code className="font-mono text-[0.88em]">PA</code>) cannot look up a purely virtual tag without a giant reverse-translation table!
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.60 — VIVT Context-Switch Flush Overhead"
          expr="Overhead = f_ctx_switch · (N_dirty_lines · T_wb + N_cold_misses · T_miss)"
          note="Without ASID tags, flushing a 32 KB L1 every 100 µs wipes the hot working set continuously."
        />
        <p>
          <strong>Worked Snoop Impossibility Check:</strong> Suppose Core 1 sends <code className="font-mono text-[0.88em]">SnpUnique(PA = 0x0012_3400)</code> to Core 0’s VIVT L1D. Because Core 0’s Tag RAM holds <code className="font-mono text-[0.88em]">VA</code>s (e.g. <code className="font-mono text-[0.88em]">0x7FFF_0000_0400</code>), Core 0 has no idea which Set or Tag matches <code className="font-mono text-[0.88em]">PA = 0x0012_3400</code> without scanning an auxiliary Physical-to-Virtual back-pointer array!
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="VIVT Homonym Collision vs. Synonym Coherence Split">
          <svg viewBox="0 0 640 115" className="h-auto w-full" role="img" aria-label="VIVT homonym and synonym hazards">
            <rect x="20" y="20" width="280" height="76" rx="4" fill="var(--color-surface-2)" stroke="var(--color-bad)" />
            <text x="160" y="42" textAnchor="middle" fill="var(--color-bad)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Homonym Hazard</text>
            <text x="160" y="62" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">PID 1 VA 0x4000 ≠ PID 2 VA 0x4000</text>
            <text x="160" y="78" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Requires ASID tag or full flush</text>

            <rect x="340" y="20" width="280" height="76" rx="4" fill="var(--color-surface-2)" stroke="var(--color-bad)" />
            <text x="480" y="42" textAnchor="middle" fill="var(--color-bad)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Synonym Hazard</text>
            <text x="480" y="62" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">VA1 &amp; VA2 → Same PA (2 dirty slots!)</text>
            <text x="480" y="78" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Broken without reverse-PA snoop map</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="PIPT vs. VIPT vs. VIVT comparison"
          headers={["Scheme", "TLB on Hit?", "Homonyms?", "Synonyms?", "Snoop Friendly?"]}
          rows={[
            ["PIPT", "In series (slow)", "No", "No", "Yes (native PA)"],
            ["VIPT (Way ≤ Page)", "In parallel (fast)", "No", "No", "Yes (native PA)"],
            ["VIVT", "Only on miss (fastest)", "Yes (needs ASID/flush)", "Yes (fatal for R/W)", "No (needs PA→VA table)"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Never deploy VIVT in a coherent multi-core L1D without physical back-map structures.",
            "For VIVT L1I / µop caches, verify ASID + execution-mode bits (`EL`, `CPL`) are part of the virtual tag.",
            "Confirm OS page-permission changes (`mprotect` / `munmap`) invalidate VIVT instruction/µop caches.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic61() {
  return (
    <Chapter
      id="t61"
      n={61}
      title="Cache aliasing – synonyms and homonyms"
      kicker="Virtual synonyms mapping to one physical frame, homonyms across processes, OS page coloring, and hardware anti-aliasing."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Virtual memory deliberately lets two virtual pointers (<code className="font-mono text-[0.88em]">VA1</code>, <code className="font-mono text-[0.88em]">VA2</code>) refer to one physical page frame (shared memory IPC, <code className="font-mono text-[0.88em]">mmap</code>, ring-buffer wraparound) AND lets two separate processes reuse identical virtual addresses (<code className="font-mono text-[0.88em]">0x400000</code>). When caches index using virtual bits beyond the page offset, those two OS tricks create <strong>synonyms</strong> (one physical line duplicated in two cache sets—corrupting writes!) and <strong>homonyms</strong>.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Three Silicon Anti-Aliasing Mechanisms (when Way Size &gt; Page Size):</strong><br />
          1. <strong>Hardware Back-Invalidation via L2/Snoop Filter:</strong> Every L1D tag/fill carries the 1–2 virtual color bits (<code className="font-mono text-[0.88em]">VA[13:12]</code>) up to the unified L2. When <code className="font-mono text-[0.88em]">VA2</code> (Color 1) misses L1D and hits in L2 (<code className="font-mono text-[0.88em]">PFN</code> matches!), L2 sees <code className="font-mono text-[0.88em]">stored_color (0) != req_color (1)</code>, immediately sends a back-invalidation to L1D Set <code className="font-mono text-[0.88em]">(Color 0)</code>, updates L2’s stored color to <code className="font-mono text-[0.88em]">1</code>, and refills L1D Set <code className="font-mono text-[0.88em]">(Color 1)</code>! Only <em>one</em> color ever exists in L1D at a time.<br />
          2. <strong>Parallel Color-Set Probe:</strong> On a 64 KB 4-way L1D (2 color bits = 4 colors), read all 4 color sets or search them on a miss.<br />
          3. <strong>OS Page Coloring:</strong> The OS physical frame allocator only hands out physical pages whose <code className="font-mono text-[0.88em]">PA[13:12] == VA[13:12]</code>—forcing synonyms to match in color!
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Why Physical Tags Eliminate Homonyms Completely in VIPT.</strong> Even though two processes share <code className="font-mono text-[0.88em]">VA = 0x400000</code> (same VIPT Set Index!), Process A’s <code className="font-mono text-[0.88em]">PA_A</code> differs from Process B’s <code className="font-mono text-[0.88em]">PA_B</code>! Since VIPT compares the <em>Physical Tag</em> from Tag RAM against the dTLB’s translated <code className="font-mono text-[0.88em]">PFN</code>, Process B never falsely hits Process A’s line—homonyms only strike VIVT!
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.61 — Synonym Color Count"
          expr="N_colors = max(1, (Capacity / Ways) / PageSize)   |   ColorBits = log2(N_colors)"
          note="Each color bit doubles the number of potential alias sets a single PA can inhabit."
        />
        <p>
          <strong>Worked Example (64 KB 4-way L1D, 64 B line, 4 KB page):</strong><br />
          • Way Size = 64 KB / 4 = 16 KB; 16 KB / 4 KB = <strong>4 colors</strong> (<code className="font-mono text-[0.88em]">ColorBits = 2</code>: <code className="font-mono text-[0.88em]">VA[13:12]</code>).<br />
          • <code className="font-mono text-[0.88em]">VA1 = 0x1000_0040</code> (Color <code className="font-mono text-[0.88em]">00</code> → Set <code className="font-mono text-[0.88em]">1</code>) and <code className="font-mono text-[0.88em]">VA2 = 0x2000_1040</code> (Color <code className="font-mono text-[0.88em]">01</code> → Set <code className="font-mono text-[0.88em]">65</code>) map to the same PA. Without L2 color-bit tracking + back-invalidation, a store to <code className="font-mono text-[0.88em]">VA1</code> leaves stale data in <code className="font-mono text-[0.88em]">VA2</code>!
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Hardware L2 Color-Bit Tracking Resolving L1D Synonyms">
          <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Hardware anti-aliasing">
            <rect x="20" y="20" width="180" height="76" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="110" y="44" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">L1D Set 1 (Color 00)</text>
            <text x="110" y="64" textAnchor="middle" fill="var(--color-bad)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Holds VA1 (PA X)</text>
            <text x="110" y="80" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Back-Inv → Set 1</text>

            <rect x="240" y="20" width="170" height="76" rx="4" fill="var(--color-bg)" stroke="var(--color-good)" />
            <text x="325" y="44" textAnchor="middle" fill="var(--color-good)" fontSize="10" fontFamily="IBM Plex Mono, monospace">L2 Tag (PA X)</text>
            <text x="325" y="64" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Tracks L1_color = 00</text>
            <text x="325" y="80" textAnchor="middle" fill="var(--color-accent)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Sees VA2 color 01 ≠ 00</text>

            <rect x="450" y="20" width="170" height="76" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
            <text x="535" y="44" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="10" fontFamily="IBM Plex Mono, monospace">L1D Set 65 (Color 01)</text>
            <text x="535" y="64" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Refills VA2 cleanly</text>
            <text x="535" y="80" textAnchor="middle" fill="var(--color-good)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Zero duplicate PA!</text>

            <line x1="240" y1="58" x2="200" y2="58" stroke="var(--color-bad)" strokeWidth="2" />
            <line x1="410" y1="58" x2="450" y2="58" stroke="var(--color-trace-bl)" strokeWidth="2" />
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Synonym resolution choices"
          headers={["Method", "OS Burden", "Hardware Cost", "Used In"]}
          rows={[
            ["Design Way ≤ Page", "None", "Higher associativity (e.g. 12-way)", "Intel, AMD Zen, Apple M-series"],
            ["L2 Color Back-Inv", "None", "2b/line in L2 + back-inv FSM", "ARM Neoverse / MIPS"],
            ["OS Page Coloring", "High (constrains buddy allocator)", "Zero", "Historical BSD/Solaris UNIX"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify L2 color-mismatch back-invalidation drains dirty data from old L1 color set before refilling new color set.",
            "Confirm Store Buffer / Load Queue disambiguation uses physical tags (not raw VA color bits) when comparing synonyms!",
            "Test `mmap` shared-page synonym stress tests at different 4 KB offsets in RTL/silicon bring-up.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic62() {
  return (
    <Chapter
      id="t62"
      n={62}
      title="Memory ordering and barriers"
      kicker="Sequential Consistency, x86 TSO, ARM/RISC-V Weak Ordering, DMB/DSB/ISB, MFENCE/LFENCE/SFENCE, and C++11 Acquire/Release."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          If every core executed loads and stores strictly in program order waiting for global memory visibility before starting the next instruction (<strong>Sequential Consistency, SC</strong>), out-of-order CPUs, Store Buffers, and non-blocking caches would lose 40–70% of their performance! Hardware relaxes execution order—letting stores buffer and loads speculate—and gives software precision <strong>barriers</strong> and <strong>acquire/release</strong> primitives to re-impose order solely at synchronization points.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>The Three ISA Consistency Models:</strong><br />
          • <strong>SC (Sequential Consistency):</strong> All memory ops appear in one global interleaving respecting each core’s program order. Prohibits Store-Load reordering (<code className="font-mono text-[0.88em]">SB</code> litmus test).<br />
          • <strong>x86 TSO (Total Store Order):</strong> Allows <em>only</em> <code className="font-mono text-[0.88em]">Store → Load</code> reordering (because of the FIFO Store Buffer!). Forbids <code className="font-mono text-[0.88em]">Load→Load</code>, <code className="font-mono text-[0.88em]">Load→Store</code>, and <code className="font-mono text-[0.88em]">Store→Store</code> reordering (<code className="font-mono text-[0.88em]">Write Atomicity</code> preserved).<br />
          • <strong>ARMv8 / RISC-V RVWMO (Weak Ordering):</strong> Allows <em>all four</em> (<code className="font-mono text-[0.88em]">R→R, R→W, W→R, W→W</code>) across independent addresses! Hardware can reorder reads, coalesce non-FIFO store buffers, and return early writes unless fenced.
        </p>
        <p>
          <strong>Hardware Barrier Execution Mechanics:</strong><br />
          • <strong>x86 <code className="font-mono text-[0.88em]">MFENCE</code> / <code className="font-mono text-[0.88em]">SFENCE</code> / <code className="font-mono text-[0.88em]">LFENCE</code>:</strong> <code className="font-mono text-[0.88em]">SFENCE</code> orders WC/NT stores; <code className="font-mono text-[0.88em]">LFENCE</code> serializes instruction execution (widely used as a Spectre mitigation!); <code className="font-mono text-[0.88em]">MFENCE</code> (or <code className="font-mono text-[0.88em]">LOCK</code> prefix) drains the Store Buffer down to global coherence visibility before younger loads issue.<br />
          • <strong>ARM <code className="font-mono text-[0.88em]">DMB</code> / <code className="font-mono text-[0.88em]">DSB</code> / <code className="font-mono text-[0.88em]">ISB</code>:</strong> <code className="font-mono text-[0.88em]">DMB</code> orders memory visibility (<code className="font-mono text-[0.88em]">OSH</code>/<code className="font-mono text-[0.88em]">ISH</code>/<code className="font-mono text-[0.88em]">SY</code>) without stalling non-memory ALU ops; <code className="font-mono text-[0.88em]">DSB</code> halts <em>all</em> younger instructions until memory ops + TLB/cache maintenance complete; <code className="font-mono text-[0.88em]">ISB</code> flushes the core’s instruction fetch/decode pipeline!<br />
          • <strong>C++11 Acquire / Release (<code className="font-mono text-[0.88em]">LDAR</code> / <code className="font-mono text-[0.88em]">STLR</code>):</strong> <em>One-way</em> barriers! <code className="font-mono text-[0.88em]">Store-Release</code> drains older ops before becoming visible (but younger ops may pass <em>before</em> it? No—older ops stay before Release, younger ops stay after Acquire!).
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Multi-Copy Atomicity (MCA) &amp; <code className="font-mono text-[0.88em]">IRIW</code> Litmus Test.</strong> If Core 0 stores <code className="font-mono text-[0.88em]">X=1</code> and Core 1 stores <code className="font-mono text-[0.88em]">Y=1</code>, can Core 2 observe <code className="font-mono text-[0.88em]">X=1, Y=0</code> while Core 3 observes <code className="font-mono text-[0.88em]">Y=1, X=0</code>? Under <strong>Other-Multi-Copy Atomic</strong> models (x86 TSO, ARMv8.2+, RISC-V RVWMO), NO—a store only becomes visible to <em>any</em> other core when it becomes visible to <em>all</em> other cores (though the writing core itself can forward from its own Store Buffer early!). Older POWER / pre-v8 ARM lacked MCA, breaking subtle lock-free algorithms.
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.62 — Allowed Reorderings Matrix"
          expr="SC: {}   |   TSO: {ST→LD}   |   Weak (ARM/RV): {LD→LD, LD→ST, ST→ST, ST→LD}"
          note="Every relaxed arrow represents a concrete microarchitectural optimization (Store Buffer, OoO LQ, Non-FIFO WC)."
        />
        <p>
          <strong>Worked Lock-Free Queue Cost (x86 vs. ARMv8):</strong><br />
          • Producer pushes <code className="font-mono text-[0.88em]">data[i] = val; tail.store(i+1, memory_order_release);</code>.<br />
          • On <strong>x86 TSO</strong>: <code className="font-mono text-[0.88em]">Store→Store</code> is already hardware-ordered—<code className="font-mono text-[0.88em]">memory_order_release</code> compiles to a plain <code className="font-mono text-[0.88em]">MOV</code> (<strong>0 fence cycles</strong>)! Only <code className="font-mono text-[0.88em]">seq_cst</code> stores emit <code className="font-mono text-[0.88em]">XCHG</code> / <code className="font-mono text-[0.88em]">MFENCE</code>.<br />
          • On <strong>ARMv8</strong>: <code className="font-mono text-[0.88em]">memory_order_release</code> emits <code className="font-mono text-[0.88em]">STLR</code> (drains local Store Buffer dependencies cleanly without paying a full <code className="font-mono text-[0.88em]">DMB SY</code> global stall!).
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Store Buffer Reordering in TSO vs. Barrier Enforcement">
          <svg viewBox="0 0 640 125" className="h-auto w-full" role="img" aria-label="TSO vs Weak ordering barriers">
            <rect x="20" y="20" width="280" height="84" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="160" y="42" textAnchor="middle" fill="var(--color-accent)" fontSize="10" fontFamily="IBM Plex Mono, monospace">TSO (x86): ST X=1; LD Y</text>
            <text x="160" y="62" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">ST X sits in SB → LD Y bypasses to L1D</text>
            <text x="160" y="80" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">MFENCE / LOCK forces SB drain first</text>

            <rect x="340" y="20" width="280" height="84" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
            <text x="480" y="42" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="10" fontFamily="IBM Plex Mono, monospace">ARM / RISC-V: LDAR / STLR / DMB</text>
            <text x="480" y="62" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">STLR: Older R/W finish before visible</text>
            <text x="480" y="80" textAnchor="middle" fill="var(--color-good)" fontSize="9" fontFamily="IBM Plex Mono, monospace">LDAR: Younger R/W wait for Acquire</text>
          </svg>
        </DiagramFrame>
        <DiagramFrame title="One-Way Barrier Half-Fences (LDAR / STLR) vs. Bidirectional Full Fence (DMB SY / MFENCE)">
          <svg viewBox="0 0 640 112" className="h-auto w-full" role="img" aria-label="One-way acquire release vs full memory barrier">
            <rect x="20" y="16" width="186" height="78" rx="5" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="113" y="36" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Acquire (LDAR)</text>
            <text x="113" y="56" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Older ops MAY sink ↓</text>
            <text x="113" y="74" textAnchor="middle" fill="var(--color-bad)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Younger R/W BLOCKED ↑</text>

            <rect x="227" y="16" width="186" height="78" rx="5" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
            <text x="320" y="36" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Release (STLR)</text>
            <text x="320" y="56" textAnchor="middle" fill="var(--color-bad)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Older R/W BLOCKED ↓</text>
            <text x="320" y="74" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Younger ops MAY hoist ↑</text>

            <rect x="434" y="16" width="186" height="78" rx="5" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="527" y="36" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Full Fence (DMB / MFENCE)</text>
            <text x="527" y="56" textAnchor="middle" fill="var(--color-bad)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">All Older Drain Completely</text>
            <text x="527" y="74" textAnchor="middle" fill="var(--color-bad)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">No Younger Ops Speculate</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Memory consistency & barrier trade-offs"
          headers={["Model", "Hardware Complexity", "Software Ergonomics", "Barrier Cost"]}
          rows={[
            ["SC", "Extreme (heavy speculative LQ squash)", "Trivial (intuitive)", "Zero barriers needed, slower base IPC"],
            ["x86 TSO", "Moderate (FIFO SB + LQ snoop replay)", "Easy (Acquire/Release free!)", "Expensive only on MFENCE / LOCK"],
            ["ARM / RISC-V Weak", "Lowest (free OoO & coalescing)", "Requires careful Acquire/Release", "Cheap STLR/LDAR, costly full DMB SY"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify formal litmus suite (`SB`, `MP`, `LB`, `IRIW`, `RWC`, `WRC`) passes across all speculative OoO configurations.",
            "Confirm `DMB` / `MFENCE` waits for external coherence acknowledgements (`CompAck`), not merely local L1 port drain.",
            "Check that `ISB` flushes fetched instructions after `IC IVAU` or system-register (`SCTLR`, `TTBR`) modifications.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}
