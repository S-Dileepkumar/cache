import { Callout, Chapter, Checklist, DiagramFrame, Equation, Layer, Matrix } from "@/manual/ui";

export function Topic48() {
  return (
    <Chapter
      id="t48"
      n={48}
      title="Store buffers and write combining"
      kicker="Speculative store buffering prior to ROB commit, post-commit drain FIFO vs. coalescing, and non-temporal WC buffers."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          An out-of-order CPU executes store instructions speculatively behind unresolved branches and exceptions. If a speculative store wrote directly into L1D Data RAM on Cycle E, a branch misprediction 12 cycles later would permanently corrupt architectural state—and worse, broadcasting an invalidation (<code className="font-mono text-[0.88em]">ReadUnique</code>) for a speculative store leaks coherence traffic across the mesh that can never be rolled back cleanly.
        </p>
        <p>
          At the same time, even <em>committed</em> stores cannot immediately write L1D on the exact cycle they retire: L1D typically has only 1 write port shared with Line Fill Buffer refills and snoop writebacks, whereas an AVX-512 or wide integer loop can retire 2 stores every cycle. Without a decoupling buffer, store port structural hazards throttle instruction retirement (<code className="font-mono text-[0.88em]">ROB commit</code>) down to DRAM or L1-write speed. The <strong>Store Buffer (SB)</strong> (often split into pre-commit Store Queue and post-commit Senior/Write Buffer) isolates speculation before commit and coalesces committed writes after commit.
        </p>
      </Layer>

      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>1. Two-Phase Partitioning (Speculative SQ vs. Committed SB).</strong> At Dispatch, every store allocates an entry in order with a <code className="font-mono text-[0.88em]">rob_idx</code>, <code className="font-mono text-[0.88em]">committed=0</code> bit, and <code className="font-mono text-[0.88em]">data_valid=0</code> bit. Store Address (<code className="font-mono text-[0.88em]">STA</code>) and Store Data (<code className="font-mono text-[0.88em]">STD</code>) uop ports populate the entry out-of-order. While <code className="font-mono text-[0.88em]">committed == 0</code>, the entry is invisible to all peer cores and L1D SRAM—it is visible <em>only</em> to younger loads on the same hardware thread via Store-to-Load Forwarding CAM lookups (<code className="font-mono text-[0.88em]">PA[39:3]</code> + byte mask).
        </p>
        <p>
          <strong>2. ROB Commit &amp; Senior Store Drain.</strong> When the store reaches the head of the ROB with no prior exceptions, the ROB asserts <code className="font-mono text-[0.88em]">sb_commit_ptr</code>, flipping <code className="font-mono text-[0.88em]">committed=1</code>. Now the store is irrevocable. The SB drain FSM arbitrates for L1D Tag/Data write ports: if the target line is in state <code className="font-mono text-[0.88em]">M</code> or <code className="font-mono text-[0.88em]">E</code> (silent <code className="font-mono text-[0.88em]">E → M</code>), it writes the masked bytes directly into L1D SRAM and frees the SB entry. If the line is <code className="font-mono text-[0.88em]">S</code>, <code className="font-mono text-[0.88em]">O</code>, or <code className="font-mono text-[0.88em]">I</code>, the SB issues a <code className="font-mono text-[0.88em]">ReadUnique / CleanUnique</code> RFO into an MSHR and holds the committed data until ownership arrives.
        </p>
        <p>
          <strong>3. Store Merging &amp; Write Combining (WC) Buffers.</strong> For WB (Write-Back) memory, adjacent committed SB entries targeting the same 64 B line merge into one L1D write burst (cutting SRAM write-port occupancy by 4–8×). For <strong>WC (Write-Combining)</strong> memory or non-temporal streaming stores (<code className="font-mono text-[0.88em]">VMOVNTDQ</code> / <code className="font-mono text-[0.88em]">DC ZVA</code>), stores bypass L1D entirely into 4–12 dedicated 64-byte WC buffers equipped with 64-bit dirty byte-enable masks. Once full (or evicted on <code className="font-mono text-[0.88em]">SFENCE</code> / UC access), the WC buffer bursts one clean 64 B PCIe/CHI write transaction without ever polluting L1/L2/L3!
        </p>
      </Layer>

      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>TSO FIFO Ordering vs. Weak-Order Coalescing.</strong> Under x86 TSO, stores <em>must</em> become globally visible in exact program order (store-store ordering). Thus, x86 SB drain is strictly FIFO at the commit head—you may only coalesce two stores if they are adjacent at the drain head (or hold RFO ownership simultaneously without letting a younger store overtake an older missing store!). By contrast, ARMv8/RISC-V allow out-of-order post-commit store coalescing across non-consecutive entries, freeing massive drain parallelism until a <code className="font-mono text-[0.88em]">DMB</code> or <code className="font-mono text-[0.88em]">STLR</code> forces sequential visibility.
        </p>
        <p>
          <strong>Early Speculative RFO Prefetch (Legal) vs. Speculative Write (Illegal).</strong> High-end x86/ARM cores often issue an early <em>Read-For-Ownership hint</em> while the store is still uncommitted in the SB so that the line is already in <code className="font-mono text-[0.88em]">E/M</code> by the time the store retires. That is architecturally safe because pulling exclusive clean/dirty ownership does not change any data value—provided the store data never mutates L1D before commit!
        </p>
        <p>
          <strong>Store Buffer Full Back-Pressure &amp; SMT Partitioning.</strong> In a 2-way SMT core, if Thread 0 stalls on an RFO miss to DRAM, it cannot hoard all 56 SB entries and starve Thread 1; hardware statically partitions the SB (28/28) or enforces watermarks.
        </p>
        <Callout kind="warning" title="Non-Temporal WC Buffer Tearing Hazard">
          <p>
            Write-Combining buffers intentionally collapse multiple 8 B stores out of order and defer flushing indefinitely. If a driver writes a GPU command descriptor to WC memory and rings a MMIO doorbell without an intervening <code className="font-mono text-[0.88em]">SFENCE</code>, the MMIO write will reach the GPU <em>before</em> the WC buffer flushes—causing the GPU DMA engine to read stale garbage!
          </p>
        </Callout>
      </Layer>

      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.48a — Store Buffer Drain Bandwidth & Sizing (Little's Law)"
          expr="N_SB_committed ≥ Rate_store_retire · T_RFO_miss_avg"
          note="If stores miss L1D at rate λ_miss and take T_RFO to gain M ownership, the committed SB must absorb the burst without stalling ROB retirement."
        />
        <Equation
          label="E.48b — L1D Write-Port Reduction via Line Coalescing"
          expr="Ports_used_per_line = Ceil(64 B / Avg_Bytes_Coalesced_Per_Drain)"
          note="Coalescing eight 8 B sequential stack pushes into one 64 B write cuts L1D write-port pressure by 8×."
        />
        <p>
          <strong>Worked Silicon Sizing (56-entry SB, 64 B line, 4 GHz core):</strong><br />
          • A tight unrolled <code className="font-mono text-[0.88em]">memset</code> executes two 32-byte AVX2 stores per cycle = 64 B/cycle = <strong>256 GB/s</strong> internal core write rate.<br />
          • Suppose L1D only has 1× 64 B write port (max 64 B/cyc) and L1 misses to L2 take 14 cycles (<code className="font-mono text-[0.88em]">RFO</code> latency).<br />
          • Without coalescing, 2 stores/cycle saturate L1D write ports immediately (2× over-subscribed). With 2-store coalescing inside the SB, each pair combines into one 64 B L1D write, needing only 1 port/cycle.<br />
          • Across 14 cycles of L2 RFO latency at 1 line/cycle, at least <strong>14 senior SB entries</strong> (plus ~32 pre-commit speculative SQ slots = ~46–56 total SB entries) are needed so ROB retirement never stalls!
        </p>
      </Layer>

      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Two-Phase Store Buffer: Pre-Commit Isolation → Coalescing & WC Drain Pipeline">
          <svg viewBox="0 0 680 185" className="h-auto w-full" role="img" aria-label="Store buffer architecture and drain paths">
            {/* Phase 1: Speculative SQ */}
            <rect x="16" y="20" width="196" height="118" rx="5" fill="var(--color-surface-2)" stroke="var(--color-accent)" strokeWidth="1.4" />
            <text x="114" y="38" textAnchor="middle" fill="var(--color-accent)" fontSize="10" fontFamily="IBM Plex Mono, monospace">1. Speculative (Pre-ROB)</text>
            <rect x="26" y="48" width="176" height="22" rx="3" fill="var(--color-bg)" stroke="var(--color-border)" />
            <text x="114" y="63" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">ST#14 PA=0x1000 c=0 (Valid)</text>
            <rect x="26" y="74" width="176" height="22" rx="3" fill="var(--color-bg)" stroke="var(--color-bad)" />
            <text x="114" y="89" textAnchor="middle" fill="var(--color-bad)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">ST#15 PA=0x1008 (Speculative)</text>
            <text x="114" y="114" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">CAM → Local STLF Forwarding ONLY</text>
            <text x="114" y="128" textAnchor="middle" fill="var(--color-bad)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Squashed cleanly on mispredict</text>

            {/* ROB Commit Arrow */}
            <path d="M212 78 H248" stroke="var(--color-good)" strokeWidth="2.2" />
            <polygon points="248,73 258,78 248,83" fill="var(--color-good)" />
            <text x="235" y="66" textAnchor="middle" fill="var(--color-good)" fontSize="8" fontFamily="IBM Plex Mono, monospace">ROB</text>
            <text x="235" y="96" textAnchor="middle" fill="var(--color-good)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Commit</text>

            {/* Phase 2: Senior Committed SB */}
            <rect x="258" y="20" width="204" height="118" rx="5" fill="var(--color-surface-2)" stroke="var(--color-good)" strokeWidth="1.4" />
            <text x="360" y="38" textAnchor="middle" fill="var(--color-good)" fontSize="10" fontFamily="IBM Plex Mono, monospace">2. Senior SB (Committed=1)</text>
            <rect x="268" y="48" width="184" height="34" rx="3" fill="var(--color-bg)" stroke="var(--color-good)" />
            <text x="360" y="63" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Coalesce: +0x00..0x0F (64B merge)</text>
            <text x="360" y="76" textAnchor="middle" fill="var(--color-good)" fontSize="8" fontFamily="IBM Plex Mono, monospace">FIFO Drain Head (TSO order)</text>
            <rect x="268" y="90" width="184" height="36" rx="3" fill="var(--color-bg)" stroke="var(--color-trace-bl)" />
            <text x="360" y="106" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">WC Buffer (64B Non-Temporal)</text>
            <text x="360" y="119" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Bypass L1D · Flush on SFENCE</text>

            {/* Drain Arrows */}
            <path d="M462 65 H506" stroke="var(--color-good)" strokeWidth="2" />
            <polygon points="506,60 516,65 506,70" fill="var(--color-good)" />
            <rect x="516" y="24" width="148" height="52" rx="4" fill="var(--color-bg)" stroke="var(--color-good)" />
            <text x="590" y="46" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">L1D SRAM (State M)</text>
            <text x="590" y="63" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">RFO via MSHR if S/O/I</text>

            <path d="M462 108 H506" stroke="var(--color-trace-bl)" strokeWidth="2" />
            <polygon points="506,103 516,108 506,113" fill="var(--color-trace-bl)" />
            <rect x="516" y="86" width="148" height="52" rx="4" fill="var(--color-bg)" stroke="var(--color-trace-bl)" />
            <text x="590" y="108" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">NoC / PCIe Burst</text>
            <text x="590" y="125" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">WriteNoSnoopFull 64B</text>

            <text x="340" y="164" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              MFENCE / DMB drains Senior SB + WC Buffers down to global Point of Coherence before younger loads proceed.
            </text>
          </svg>
        </DiagramFrame>
      </Layer>

      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Store buffer & write-combining implementations across commercial CPUs"
          headers={["Architecture", "SB Depth", "Drain / Coalescing Policy", "WC Buffers", "Critical Complexity"]}
          rows={[
            ["Intel Golden Cove", "112 total (SQ + senior)", "Strict TSO FIFO drain; adjacent merge", "12× 64 B Fill/WC buffers", "Fast 4K-alias check + STLF"],
            ["AMD Zen 4 / Zen 5", "64+ SQ / SB", "TSO senior drain + early RFO prefetch", "Dedicated WC streaming", "2-thread SMT watermark partitioning"],
            ["ARM Neoverse V2", "Split SQ + post-commit SB", "OoO coalescing (weak memory order)", "Yes (Device-GRE / NC)", "DMB / STLR drain barrier enforcement"],
            ["Apple Firestorm / M3", "100+ SQ entries", "Speculative RFO + aggressive coalescing", "Unified SLC streaming", "Zero-stall wide-SIMD store merging"],
          ]}
        />
      </Layer>

      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Prove uncommitted (committed == 0) SB entries NEVER write into L1D SRAM or mutate globally visible architectural memory.",
            "Verify SMT sibling threads sharing an L1D never match each other's thread ID during Store-to-Load Forwarding CAM checks.",
            "Confirm MFENCE / DSB / SFENCE stalls younger reads or MMIO writes until Senior SB AND Write-Combining buffers are completely drained and acknowledged.",
            "Check that when an external snoop hits a line waiting in the Senior SB, the SB stalls draining until RFO ownership completes (preserving coherence order).",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

export function Topic49() {
  return (
    <Chapter
      id="t49"
      n={49}
      title="Cache coherence and memory consistency"
      kicker="Single-address coherence invariants (SWMR + Data-Value) vs. multi-address memory consistency models (SC, TSO, Weak)."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Even seasoned verification engineers routinely conflate <strong>Cache Coherence</strong> with <strong>Memory Consistency</strong>—yet they govern two completely orthogonal axes of correctness! Suppose Core 0 and Core 1 run a textbook Dekker lock: Core 0 writes <code className="font-mono text-[0.88em]">ST X=1</code> then reads <code className="font-mono text-[0.88em]">LD Y</code>, while Core 1 writes <code className="font-mono text-[0.88em]">ST Y=1</code> then reads <code className="font-mono text-[0.88em]">LD X</code>. Can both cores read <code className="font-mono text-[0.88em]">0</code> simultaneously?
        </p>
        <p>
          Even with a mathematically proven, bug-free <strong>MOESI coherent cache fabric</strong>, the answer on x86, ARM, and RISC-V is <strong>YES</strong>—both cores can legally read <code className="font-mono text-[0.88em]">(0, 0)</code>! Why? Because coherence only enforces an agreement across all cores on the history of <em>one single cache line</em> (<code className="font-mono text-[0.88em]">X</code> alone, or <code className="font-mono text-[0.88em]">Y</code> alone). It says nothing whatsoever about how reads and writes to <em>different addresses</em> <code className="font-mono text-[0.88em]">X</code> and <code className="font-mono text-[0.88em]">Y</code> interleave across cores! That cross-address contract is the <strong>Memory Consistency Model</strong>.
        </p>
      </Layer>

      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>1. The Two Axioms of Cache Coherence (Single Address A):</strong><br />
          • <strong>SWMR (Single-Writer, Multiple-Reader) Invariant:</strong> Partition logical time into epochs for any physical line <code className="font-mono text-[0.88em]">A</code>. Every epoch is either a <em>Read-Write epoch</em> owned exclusively by exactly ONE core (holding <code className="font-mono text-[0.88em]">M</code> or <code className="font-mono text-[0.88em]">E</code>), OR a <em>Read-Only epoch</em> shared by 0+ cores (holding <code className="font-mono text-[0.88em]">S</code>/<code className="font-mono text-[0.88em]">O</code>). Hardware enforces this physically by forcing any writer to collect invalidation ACKs from every sharer before mutating a bit.<br />
          • <strong>Data-Value Invariant:</strong> The bytes observed by any read in epoch k must equal the bytes committed by the writer at the end of the latest preceding Read-Write epoch (and within that writer's epoch, the writer's own latest store).
        </p>
        <p>
          <strong>2. Write Serialization vs. Write Propagation.</strong> Coherence requires two physical hardware mechanisms: (a) <em>Write Propagation</em> (a committed store cannot sit forever in Core 0's private buffer; it must eventually invalidate peer L1s), and (b) <em>Write Serialization</em> (if Core 0 writes <code className="font-mono text-[0.88em]">X=1</code> and Core 1 writes <code className="font-mono text-[0.88em]">X=2</code> concurrently, Core 2 and Core 3 can NEVER observe <code className="font-mono text-[0.88em]">1 → 2</code> while Core 4 observes <code className="font-mono text-[0.88em]">2 → 1</code>). Serialization is physically enforced by funneling every RFO through one single <strong>Point of Serialization / Point of Coherence (PoC)</strong> (the shared bus arbiter or the Home Node <code className="font-mono text-[0.88em]">HN-F</code>).
        </p>
        <p>
          <strong>3. How Microarchitecture Creates Consistency Models (Multi-Address X, Y).</strong><br />
          • <strong>Sequential Consistency (SC):</strong> Total global order matching every core's program order. Requires blocking the pipeline whenever a store is in the Store Buffer AND forbidding speculative out-of-order loads—crushing single-core IPC by ~30–40%.<br />
          • <strong>Total Store Order (TSO, x86-64):</strong> Allows Store-Load reordering caused by the FIFO Store Buffer (a younger load reads L1D while an older committed store sits in the SB), while forbidding Load-Load, Load-Store, and Store-Store reordering.<br />
          • <strong>Weak / Relaxed Consistency (ARMv8 / RISC-V RVWMO):</strong> Allows all 4 reorderings (R→R, R→W, W→W, W→R) on normal memory unless constrained by address/data/control dependencies, <code className="font-mono text-[0.88em]">Acquire/Release</code> (<code className="font-mono text-[0.88em]">LDAR/STLR</code>), or explicit barriers (<code className="font-mono text-[0.88em]">DMB/FENCE</code>).
        </p>
      </Layer>

      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Litmus Test 1 — Store Buffering (SB): Why TSO Allows (0,0).</strong> Core 0: <code className="font-mono text-[0.88em]">ST X=1; LD r1=Y</code>. Core 1: <code className="font-mono text-[0.88em]">ST Y=1; LD r2=X</code>. Core 0 buffers <code className="font-mono text-[0.88em]">X=1</code> in SB and speculatively reads <code className="font-mono text-[0.88em]">Y=0</code> from L1D. Simultaneously Core 1 buffers <code className="font-mono text-[0.88em]">Y=1</code> in SB and reads <code className="font-mono text-[0.88em]">X=0</code>. Both caches are 100% coherent on <code className="font-mono text-[0.88em]">X</code> and <code className="font-mono text-[0.88em]">Y</code>! Only <code className="font-mono text-[0.88em]">MFENCE</code> / <code className="font-mono text-[0.88em]">DMB SY</code> forces the SB to drain before the load executes.
        </p>
        <p>
          <strong>Litmus Test 2 — Message Passing (MP): Why Weak Models Break Without Release/Acquire.</strong> Core 0 writes <code className="font-mono text-[0.88em]">DATA=42; FLAG=1</code>. Core 1 spins <code className="font-mono text-[0.88em]">while(!FLAG); r1=DATA</code>. On ARM/RISC-V without <code className="font-mono text-[0.88em]">STLR/LDAR</code>: (a) Core 0's coalescing Store Buffer might drain <code className="font-mono text-[0.88em]">FLAG=1</code> (hitting L1 <code className="font-mono text-[0.88em]">M</code>) before <code className="font-mono text-[0.88em]">DATA=42</code> (missing L1, awaiting RFO!), AND (b) Core 1's OoO engine might speculatively execute <code className="font-mono text-[0.88em]">r1=DATA</code> before <code className="font-mono text-[0.88em]">FLAG</code> resolves! Neither error violates coherence; both break lock-free message passing.
        </p>
        <p>
          <strong>Litmus Test 3 — CoRR (Coherence Read-Read) &amp; Speculative Load Replay.</strong> Even on TSO, if Core 0 executes <code className="font-mono text-[0.88em]">LD1 X</code> then <code className="font-mono text-[0.88em]">LD2 X</code> out-of-order (<code className="font-mono text-[0.88em]">LD2</code> executes first and reads <code className="font-mono text-[0.88em]">0</code>), and an external snoop updates <code className="font-mono text-[0.88em]">X=1</code> before <code className="font-mono text-[0.88em]">LD1</code> executes, <code className="font-mono text-[0.88em]">LD1</code> reads <code className="font-mono text-[0.88em]">1</code> while younger <code className="font-mono text-[0.88em]">LD2</code> got <code className="font-mono text-[0.88em]">0</code>! That violates <em>single-address coherence</em>! Hardware prevents this by CAM-snooping completed-but-uncommitted Load Queue entries on every incoming coherence invalidation and flushing younger loads on hit!
        </p>
        <Callout kind="insight" title="The Two Hardware Engines of Correctness">
          <p>
            Think of the chip boundary cleanly: <strong>Coherence</strong> lives inside the cache/NoC controllers (L1/L2/L3 + Home Nodes). <strong>Consistency</strong> lives inside the CPU core's LSQ, Store Buffer, Speculative Load Replay CAM, and barrier drain FSMs—plus the Home Node's <code className="font-mono text-[0.88em]">CompAck</code> serialization timing!
          </p>
        </Callout>
      </Layer>

      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.49a — SWMR Epoch Invariant (Single Physical Address A)"
          expr="∀ t, ∀ line A:   (|Writers(A, t)| == 1 ∧ |Readers(A, t)| == 0)  ∨  (|Writers(A, t)| == 0)"
          note="Enforced physically via ReadUnique / CleanUnique invalidation ACKs before entering Modified state."
        />
        <Equation
          label="E.49b — Total Store Order (TSO) vs. Sequential Consistency (SC)"
          expr="TSO = SC − { W → R (Store-Load to distinct X, Y via Store Buffer) } + { Same-Thread STLF }"
          note="A single core reading its own Store Buffer bypasses global visibility without breaking Other-Multi-Copy Atomicity."
        />
        <p>
          <strong>Worked Silicon Timing Trace (SB Litmus Test at 4.0 GHz):</strong><br />
          • Cycle 0: Core 0 commits <code className="font-mono text-[0.88em]">ST X=1</code> into Senior SB (line <code className="font-mono text-[0.88em]">X</code> currently <code className="font-mono text-[0.88em]">S</code>, needs 35-cycle RFO).<br />
          • Cycle 1: Core 0's younger <code className="font-mono text-[0.88em]">LD Y</code> misses SB CAM, hits L1D (<code className="font-mono text-[0.88em]">S</code>), returns <code className="font-mono text-[0.88em]">Y=0</code> immediately!<br />
          • Simultaneously on Core 1: <code className="font-mono text-[0.88em]">ST Y=1</code> sits in Core 1's SB awaiting RFO, while <code className="font-mono text-[0.88em]">LD X</code> hits Core 1's L1D (<code className="font-mono text-[0.88em]">S</code>) and returns <code className="font-mono text-[0.88em]">X=0</code>.<br />
          • Cycle 36: Both RFOs serialize at HN-F (say <code className="font-mono text-[0.88em]">X=1</code> then <code className="font-mono text-[0.88em]">Y=1</code>). SWMR holds 100% at every single cycle, yet architectural registers hold <code className="font-mono text-[0.88em]">(r1=0, r2=0)</code>!
        </p>
      </Layer>

      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="SWMR Epochs (Coherence on X) vs. Store Buffer Reordering (Consistency on X, Y)">
          <svg viewBox="0 0 680 185" className="h-auto w-full" role="img" aria-label="Coherence epochs vs consistency store buffer reordering">
            {/* Top half: Coherence SWMR epochs on X */}
            <text x="16" y="20" fill="var(--color-trace-bl)" fontSize="10" fontFamily="IBM Plex Mono, monospace">COHERENCE (Single Address X): Disjoint SWMR Epochs</text>
            <rect x="16" y="30" width="190" height="44" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
            <text x="111" y="49" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Epoch 1: Read-Only (S)</text>
            <text x="111" y="64" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">C0, C1, C2 read X=0</text>

            <path d="M206 52 H236" stroke="var(--color-accent)" strokeWidth="1.8" />
            <rect x="236" y="30" width="208" height="44" rx="4" fill="var(--color-bad)" opacity="0.14" stroke="var(--color-bad)" />
            <text x="340" y="49" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Epoch 2: Single-Writer (M)</text>
            <text x="340" y="64" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">C0 RFO (Inv C1,C2) → X=1</text>

            <path d="M444 52 H474" stroke="var(--color-accent)" strokeWidth="1.8" />
            <rect x="474" y="30" width="190" height="44" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="569" y="49" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Epoch 3: Dirty-Share (O+S)</text>
            <text x="569" y="64" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">C0=O, C1=S read X=1</text>

            {/* Bottom half: Consistency SB litmus */}
            <text x="16" y="102" fill="var(--color-accent)" fontSize="10" fontFamily="IBM Plex Mono, monospace">CONSISTENCY (Two Addresses X, Y): Why TSO Allows SB (0, 0)</text>
            <rect x="16" y="112" width="310" height="58" rx="4" fill="var(--color-bg)" stroke="var(--color-accent)" />
            <text x="171" y="130" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Core 0: ST X=1 sits in SB (awaiting RFO)</text>
            <text x="171" y="146" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">LD Y bypasses SB → hits L1D(S) → returns 0!</text>
            <text x="171" y="161" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Coherent on X &amp; Y, yet W→R reordered</text>

            <rect x="354" y="112" width="310" height="58" rx="4" fill="var(--color-bg)" stroke="var(--color-accent)" />
            <text x="509" y="130" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Core 1: ST Y=1 sits in SB (awaiting RFO)</text>
            <text x="509" y="146" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">LD X bypasses SB → hits L1D(S) → returns 0!</text>
            <text x="509" y="161" textAnchor="middle" fill="var(--color-good)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Fix: MFENCE / DMB SY drains SB before LD</text>
          </svg>
        </DiagramFrame>
      </Layer>

      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Hardware cost and performance impact across memory models"
          headers={["Model", "Hardware Mechanism", "Permitted Reorderings", "Multi-Copy Atomic?", "Used By"]}
          rows={[
            ["Sequential Consistency (SC)", "No SB bypass; conservative LQ", "None (global total order)", "Yes", "Academic / MIPS R10k (with replay)"],
            ["Total Store Order (TSO)", "FIFO Senior SB + LQ snoop replay", "W → R (distinct addrs) + STLF", "Yes (Other-MCA)", "x86-64 (Intel, AMD), SPARC"],
            ["ARMv8 / RISC-V RVWMO", "OoO coalescing SB + STLR/LDAR/DMB", "R→R, R→W, W→W, W→R", "Yes (ARMv8.2+, RVWMO)", "Apple M-series, Neoverse, SiFive"],
            ["Pre-v8 ARM / POWER", "Non-MCA write forwarding between clusters", "All 4 + non-MCA IRIW", "No (cluster forwarding)", "Legacy POWER / ARMv7"],
          ]}
        />
      </Layer>

      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Formally verify SWMR across all transient coherence states: no cycle may exist where two caches simultaneously hold M or E for the same PA.",
            "Prove Write Serialization at the Home Node: concurrent stores to the same line must establish an identical global order across all observers.",
            "Verify Load Queue snoop-CAM triggers pipeline replay whenever a remote invalidation hits a speculatively executed, uncommitted load (preventing CoRR violations).",
            "Execute full multi-core litmus test suites (SB, MP, LB, IRIW, CoRR, WRC) in RTL + Formal verification against the target ISA axiomatic model.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

export function Topic50() {
  return (
    <Chapter
      id="t50"
      n={50}
      title="MSI, MESI, MOSI and MOESI protocols"
      kicker="Stable vs. 30+ transient RTL states, silent E→M upgrades, dirty sharing via Owned (O), MESIF forwarders, and RFO races."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          A minimal 3-state <strong>MSI</strong> protocol (Modified, Shared, Invalid) correctly guarantees SWMR, yet suffers two severe bandwidth penalties on real workloads. First, every private thread-local variable read and then modified (e.g., popping a stack frame or incrementing a local counter) triggers <em>two</em> bus/NoC transactions: a <code className="font-mono text-[0.88em]">ReadShared</code> to enter <code className="font-mono text-[0.88em]">S</code>, followed one cycle later by an <code className="font-mono text-[0.88em]">Upgrade/Invalidate</code> to enter <code className="font-mono text-[0.88em]">M</code>—even when zero other cores hold that line!
        </p>
        <p>
          Second, whenever Core 1 reads a dirty line held in <code className="font-mono text-[0.88em]">M</code> by Core 0, pure MESI forces Core 0 to flush all 64 bytes back to DRAM/L3 before both cores downgrade to <code className="font-mono text-[0.88em]">S</code>—wasting precious DRAM write bandwidth on producer-consumer handoffs! Adding <strong>Exclusive (<code className="font-mono text-[0.88em]">E</code>)</strong> and <strong>Owned (<code className="font-mono text-[0.88em]">O</code>)</strong> (or Intel's <strong>Forward <code className="font-mono text-[0.88em]">F</code></strong>) eliminates both bottlenecks at the cost of a 3-bit tag state and carefully verified transient FSMs.
        </p>
      </Layer>

      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>The 5 Stable MOESI States (3-bit Tag Encoding):</strong><br />
          • <strong>M (Modified):</strong> Dirty, unique owner. Memory copy is stale. Core reads/writes silently in 1–4 cycles. Must supply dirty data on peer snoops and write back on eviction.<br />
          • <strong>O (Owned):</strong> Dirty, <em>shared</em>! Exactly ONE core holds <code className="font-mono text-[0.88em]">O</code> and retains writeback responsibility to memory/L3, while 1+ peer cores hold read-only <code className="font-mono text-[0.88em]">S</code> copies! Thus, Core 0 (<code className="font-mono text-[0.88em]">M</code>) can share dirty data directly with Core 1 (<code className="font-mono text-[0.88em]">M → O</code> + <code className="font-mono text-[0.88em]">S</code>) with <strong>zero DRAM writeback</strong>!<br />
          • <strong>E (Exclusive):</strong> Clean, unique owner. Matches DRAM/L3. Allows a <strong>silent upgrade <code className="font-mono text-[0.88em]">E → M</code></strong> on a local store with zero NoC flits! Can be silently dropped cleanly on eviction (unless directory requires <code className="font-mono text-[0.88em]">Evict</code> notification).<br />
          • <strong>S (Shared):</strong> Clean, read-only, potentially cached in peer cores. Local writes must issue <code className="font-mono text-[0.88em]">CleanUnique / ReadUnique</code> (RFO) to invalidate peers before entering <code className="font-mono text-[0.88em]">M</code>.<br />
          • <strong>I (Invalid):</strong> Tag invalid or stale.
        </p>
        <p>
          <strong>Intel MESIF (Forward State) Alternative:</strong> Instead of dirty sharing (<code className="font-mono text-[0.88em]">O</code>), Intel Xeon/Core platforms implement <strong>MESIF</strong>: among multiple clean sharers of a read-only line, exactly one core holds <code className="font-mono text-[0.88em]">F</code> (the Forwarder). When another core misses on that read-only line, only the <code className="font-mono text-[0.88em]">F</code> core replies cache-to-cache (transferring the <code className="font-mono text-[0.88em]">F</code> token to the requester), preventing N sharers from flooding the NoC with duplicate responses.
        </p>
      </Layer>

      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Why Textbooks Lie: 5 Stable States vs. 30+ Transient RTL States!</strong> In physical silicon, sending a <code className="font-mono text-[0.88em]">ReadUnique</code> over a multi-hop 2D mesh takes 30–60 cycles—during which incoming snoops from rival cores arrive out of order! Every transition splits into transient states tracked inside the MSHR/L2 Controller:<br />
          • <code className="font-mono text-[0.88em]">IS^D</code>: Issued <code className="font-mono text-[0.88em]">ReadShared</code>, waiting for Data.<br />
          • <code className="font-mono text-[0.88em]">IM^AD</code>: Issued <code className="font-mono text-[0.88em]">ReadUnique</code>, waiting for both Invalidation Acks (<code className="font-mono text-[0.88em]">A</code>) and Data (<code className="font-mono text-[0.88em]">D</code>).<br />
          • <code className="font-mono text-[0.88em]">SM^A</code>: Held valid <code className="font-mono text-[0.88em]">S</code> data, issued <code className="font-mono text-[0.88em]">CleanUnique</code> upgrade, waiting for peer invalidation Acks.<br />
          • <code className="font-mono text-[0.88em]">MI^A</code> / <code className="font-mono text-[0.88em]">OI^A</code>: Evicting dirty <code className="font-mono text-[0.88em]">M/O</code> line via <code className="font-mono text-[0.88em]">WriteBackFull</code>, waiting for Home Node ACK before freeing MSHR!
        </p>
        <p>
          <strong>The Classic Serialization Race (<code className="font-mono text-[0.88em]">SM^A + SnpUnique → IM^A</code>):</strong> Suppose Core 0 and Core 1 both hold <code className="font-mono text-[0.88em]">S</code> and both issue <code className="font-mono text-[0.88em]">CleanUnique</code> on the exact same cycle. Both enter <code className="font-mono text-[0.88em]">SM^A</code>. The Home Node arbiter serializes Core 1 first and sends <code className="font-mono text-[0.88em]">SnpUnique</code> to Core 0! Core 0 MUST NOT ignore or reject <code className="font-mono text-[0.88em]">SnpUnique</code> (which would deadlock Core 1!). Instead, Core 0 acknowledges the snoop, transitions <code className="font-mono text-[0.88em]">SM^A → IM^A</code> (invalidating its local data while keeping its pending write MSHR!), waits for Core 1's write, and then receives <code className="font-mono text-[0.88em]">CompData_UC</code> with Core 1's new bytes before applying its own write!
        </p>
        <Callout kind="warning" title="The Snoop-Hit-on-Evicting-Dirty-Line Trap (MI^A)">
          <p>
            Suppose Core 0 evicts a dirty <code className="font-mono text-[0.88em]">M</code> line into its Writeback Buffer (<code className="font-mono text-[0.88em]">MI^A</code>) while a peer snoop <code className="font-mono text-[0.88em]">SnpUnique</code> races past Core 0's <code className="font-mono text-[0.88em]">WriteBackFull</code> on the NoC! Core 0's L1/L2 already removed the line from Tag RAM, so if the snoop doesn't CAM the Writeback Buffer, Core 0 falsely replies <code className="font-mono text-[0.88em]">SnpResp_I</code>—sending stale DRAM data to the requester and losing the dirty writeback! Every Writeback Buffer MUST be snooped identically to Tag RAM!
          </p>
        </Callout>
      </Layer>

      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.50a — Silent E→M Coherence Traffic Reduction"
          expr="Bus_Txns_MSI(Rd + Wr) = 2 (ReadShared + Upgrade)   vs.   Bus_Txns_MESI(Rd + Wr) = 1 (ReadShared → E)"
          note="Eliminates 50% of coherence traffic on private thread stack frames, local heap allocs, and uncontended objects."
        />
        <Equation
          label="E.50b — MOESI Dirty-Share DRAM Writeback Savings"
          expr="DRAM_Writes_Saved = N_producer_consumer_handoffs · 64 B"
          note="Holding M → O instead of M → S keeps dirty producer-consumer buffers strictly inside on-die L1/L2 SRAM."
        />
        <p>
          <strong>Worked 4-Core MOESI Sequence + Transient Race Check (Line <code className="font-mono text-[0.88em]">0x4000</code>):</strong><br />
          1. Core 0 reads <code className="font-mono text-[0.88em]">0x4000</code> (SF = 0 sharers): enters <code className="font-mono text-[0.88em]">IS^D → E</code> (1 NoC txn, 64 B DRAM read).<br />
          2. Core 0 writes <code className="font-mono text-[0.88em]">x=1</code>: silent upgrade <strong><code className="font-mono text-[0.88em]">E → M</code></strong> (0 NoC flits!).<br />
          3. Core 1 reads <code className="font-mono text-[0.88em]">0x4000</code>: HN-F sends <code className="font-mono text-[0.88em]">SnpSharedFwd</code> to Core 0; Core 0 transitions <strong><code className="font-mono text-[0.88em]">M → O</code></strong> and forwards <code className="font-mono text-[0.88em]">x=1</code> via DCT to Core 1 (<code className="font-mono text-[0.88em]">S</code>). <strong>0 bytes written to DRAM!</strong><br />
          4. Core 1 and Core 2 both write simultaneously: both send <code className="font-mono text-[0.88em]">CleanUnique</code> (<code className="font-mono text-[0.88em]">S → SM^A</code>). HN-F serializes Core 2 first, invalidating Core 0 (<code className="font-mono text-[0.88em]">O → I</code>, dirty data forwarded to Core 2) and Core 1 (<code className="font-mono text-[0.88em]">SM^A → IM^A</code>). Core 2 finishes write (<code className="font-mono text-[0.88em]">M</code>), then HN-F snoops Core 2 for Core 1 (<code className="font-mono text-[0.88em]">IM^A → M</code>). SWMR holds at every single clock edge!
        </p>
      </Layer>

      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="MOESI State Machine & Transient Serialization Transitions (IS^D, SM^A, IM^A, MI^A)">
          <svg viewBox="0 0 680 190" className="h-auto w-full" role="img" aria-label="MOESI stable and transient state transitions">
            {/* Stable nodes */}
            <rect x="24" y="72" width="76" height="44" rx="6" fill="var(--color-bg)" stroke="var(--color-border)" strokeWidth="1.6" />
            <text x="62" y="92" textAnchor="middle" fill="var(--color-muted)" fontSize="13" fontFamily="IBM Plex Mono, monospace" fontWeight="bold">I</text>
            <text x="62" y="107" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Invalid</text>

            <rect x="190" y="20" width="84" height="44" rx="6" fill="var(--color-good)" opacity="0.16" stroke="var(--color-good)" strokeWidth="1.6" />
            <text x="232" y="40" textAnchor="middle" fill="var(--color-good)" fontSize="13" fontFamily="IBM Plex Mono, monospace" fontWeight="bold">E</text>
            <text x="232" y="55" textAnchor="middle" fill="var(--color-fg)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Exclusive</text>

            <rect x="190" y="122" width="84" height="44" rx="6" fill="var(--color-trace-bl)" opacity="0.16" stroke="var(--color-trace-bl)" strokeWidth="1.6" />
            <text x="232" y="142" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="13" fontFamily="IBM Plex Mono, monospace" fontWeight="bold">S</text>
            <text x="232" y="157" textAnchor="middle" fill="var(--color-fg)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Shared</text>

            <rect x="392" y="20" width="84" height="44" rx="6" fill="var(--color-bad)" opacity="0.16" stroke="var(--color-bad)" strokeWidth="1.6" />
            <text x="434" y="40" textAnchor="middle" fill="var(--color-bad)" fontSize="13" fontFamily="IBM Plex Mono, monospace" fontWeight="bold">M</text>
            <text x="434" y="55" textAnchor="middle" fill="var(--color-fg)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Modified</text>

            <rect x="392" y="122" width="84" height="44" rx="6" fill="var(--color-accent)" opacity="0.16" stroke="var(--color-accent)" strokeWidth="1.6" />
            <text x="434" y="142" textAnchor="middle" fill="var(--color-accent)" fontSize="13" fontFamily="IBM Plex Mono, monospace" fontWeight="bold">O</text>
            <text x="434" y="157" textAnchor="middle" fill="var(--color-fg)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Owned (Dirty)</text>

            {/* Arrows */}
            <path d="M100 80 L190 46" stroke="var(--color-good)" strokeWidth="1.6" />
            <text x="132" y="54" textAnchor="middle" fill="var(--color-good)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Rd (0 sh)</text>

            <path d="M100 106 L190 140" stroke="var(--color-trace-bl)" strokeWidth="1.6" />
            <text x="132" y="138" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Rd (≥1 sh)</text>

            <path d="M274 42 H392" stroke="var(--color-bad)" strokeWidth="2" />
            <text x="333" y="34" textAnchor="middle" fill="var(--color-good)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Wr: SILENT (0 bus!)</text>

            <path d="M434 64 V122" stroke="var(--color-accent)" strokeWidth="1.8" />
            <text x="442" y="96" fill="var(--color-accent)" fontSize="8" fontFamily="IBM Plex Mono, monospace">SnpShared (no WB!)</text>

            <path d="M274 134 L392 56" stroke="var(--color-bad)" strokeWidth="1.5" strokeDasharray="4 2" />
            <text x="332" y="92" textAnchor="middle" fill="var(--color-bad)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Wr: CleanUnique (SM^A)</text>

            {/* Transient state callout box on right */}
            <rect x="524" y="20" width="142" height="146" rx="5" fill="var(--color-surface-2)" stroke="var(--color-border)" />
            <text x="595" y="40" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Transient FSM</text>
            <text x="534" y="62" fill="var(--color-fg)" fontSize="8" fontFamily="IBM Plex Mono, monospace">IS^D : Wait Data</text>
            <text x="534" y="80" fill="var(--color-fg)" fontSize="8" fontFamily="IBM Plex Mono, monospace">IM^AD: Wait Ack+Data</text>
            <text x="534" y="98" fill="var(--color-bad)" fontSize="8" fontFamily="IBM Plex Mono, monospace">SM^A : RFO Race</text>
            <text x="534" y="114" fill="var(--color-bad)" fontSize="7.5" fontFamily="IBM Plex Mono, monospace"> +SnpUniq→IM^A!</text>
            <text x="534" y="134" fill="var(--color-fg)" fontSize="8" fontFamily="IBM Plex Mono, monospace">MI^A : WB Wait Ack</text>
            <text x="534" y="152" fill="var(--color-muted)" fontSize="7.5" fontFamily="IBM Plex Mono, monospace"> (Must snoop WBB!)</text>
          </svg>
        </DiagramFrame>
        <p>
          Test all of these transitions live—including switching between <strong>MOESI</strong>, <strong>MESI</strong>, and <strong>MESIF</strong> and stepping through the <code className="font-mono text-[0.88em]">SM^A → IM^A</code> race—in the <strong>4-Core Interactive Coherence Lab</strong> immediately below!
        </p>
      </Layer>

      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Complete MOESI / MESIF state transition & commercial silicon usage"
          headers={["Current State", "Local Read", "Local Write", "Remote SnpShared", "Remote SnpUnique (RFO)"]}
          rows={[
            ["I (Invalid)", "ReadShared → IS^D → E or S", "ReadUnique → IM^AD → M", "SnpResp_I (no action)", "SnpResp_I (no action)"],
            ["S (Shared)", "Hit (stay S)", "CleanUnique → SM^A → M", "Stay S (fwd if MESIF F)", "Inv → SnpResp_I → I"],
            ["E (Exclusive)", "Hit (stay E)", "Silent Hit → M (0 flits)", "Fwd clean → SnpResp_S → S", "Inv (or fwd) → I"],
            ["O (Owned, AMD)", "Hit (stay O)", "CleanUnique → OM^A → M", "DCT dirty data → stay O", "Fwd dirty data → I"],
            ["F (Forward, Intel)", "Hit (stay F)", "CleanUnique → FM^A → M", "DCT clean data → S/F", "Inv → SnpResp_I → I"],
            ["M (Modified)", "Hit (stay M)", "Hit (stay M)", "MOESI: M→O | MESI: WB→S", "Fwd dirty data → I"],
          ]}
        />
      </Layer>

      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify every transient state (IS^D, IM^AD, SM^A, OM^A, MI^A, OI^A) responds deterministically to incoming SnpShared and SnpUnique without deadlocking Peer requests.",
            "Confirm snoops CAM-search both Tag RAM AND active Writeback/Eviction Buffers (MI^A / OI^A) to prevent lost dirty data during eviction-vs-snoop races.",
            "Prove O → I eviction ALWAYS writes dirty 64 B data back to HN-F/DRAM (because S peers hold zero writeback responsibility).",
            "Confirm silent E → M upgrades only occur when E is cleanly owned (never in transient EVICT or SnpShared collision).",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

export function Topic51() {
  return (
    <Chapter
      id="t51"
      n={51}
      title="Snooping and directory-based coherence"
      kicker="Broadcast O(N²) snoop saturation limits, full-map vs. sparse Snoop Filters, coarse vectors, and multi-socket scaling."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Broadcast snooping relies on a simple invariant: place all cores on one shared bus or ring so every core observes every miss in identical global order. At 4 cores, broadcasting a miss to 3 peers costs tiny energy and finishes in 2 hops. At 64 or 128 cores, broadcasting every single L2 miss across 64 L1/L2 tag arrays forces <strong>N × (N - 1) snoop tag lookups chip-wide</strong>—burning huge dynamic SRAM snoop energy, stealing load/store ports inside every peer core, and collapsing bisection bandwidth!
        </p>
        <p>
          <strong>Directory-based coherence</strong> breaks the O(N²) wall by recording sharers at a centralized (or slice-hashed) <strong>Home Node (HN-F)</strong>: instead of asking 127 cores "do you have 0x4000?", the requester asks ONE Home Node, which sends <strong>zero snoops</strong> if uncached or <strong>one unicast snoop</strong> directly to the current owner!
        </p>
      </Layer>

      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>1. Ordered Broadcast Snooping (Bus / Coherent Ring).</strong> In a broadcast snooper, the interconnect itself is the Point of Serialization. Every cache controller duplicates a <em>Snoop Tag Array</em> (or steals L2 tag cycles) to check every passing address. Even if 95% of misses miss in all peers (or hit DRAM), 100% of peer cores still paid the SRAM read energy to prove they didn't have the line!
        </p>
        <p>
          <strong>2. Full-Map vs. Sparse Directories (Snoop Filters).</strong> Storing a directory bitmask for every 64 B line in 512 GB of DDR5 DRAM inside SRAM is physically impossible (8 billion lines × 128 bits = 128 GB of SRAM!). Instead, server chips implement a <strong>Sparse Directory / Snoop Filter (SF)</strong> inside each L3/HN-F slice: a high-associativity (16–32 way) tag-only SRAM cache that tracks <em>only</em> lines currently resident in any private L1/L2 cache!
        </p>
        <p>
          <strong>3. Anatomy of a Home Node (HN-F) Snoop Filter Entry:</strong><br />
          Each SF entry stores <code className="font-mono text-[0.88em]">&lbrace;Valid, PA_Tag, DirState (Uncached/Shared/Unique), SharerVector[N-1:0] or OwnerID[6:0]&rbrace;</code>. Because a line in <code className="font-mono text-[0.88em]">Unique (E/M)</code> only has one owner, some directories overload the sharer field as a 7-bit <code className="font-mono text-[0.88em]">OwnerID</code> when <code className="font-mono text-[0.88em]">Unique</code> and a bitmask when <code className="font-mono text-[0.88em]">Shared</code>!
        </p>
      </Layer>

      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Snoop Filter Capacity Eviction Storms (Why Over-Provisioning Matters).</strong> Suppose a die has 64 cores × 2 MB L2 = 128 MB of private L2 (2M lines). If the Sparse Snoop Filter has only 1M entries—or low associativity (4-way)—then allocating a new line into Core 0's L2 can evict a Snoop Filter entry belonging to Core 17! To preserve correctness (you can NEVER allow a core to hold a line untracked!), the HN-F MUST send a <strong>SF-Eviction Back-Invalidation (<code className="font-mono text-[0.88em]">SnpUnique</code>)</strong> to Core 17, forcefully killing a hot L2/L1 line! Therefore, architects size Sparse Snoop Filters to <strong>1.5× to 2.5× total aggregate private L1+L2 capacity</strong> with 16–32 ways + XOR indexing!
        </p>
        <p>
          <strong>Coarse Bitmask Compression for 256+ Core Chiplets.</strong> At 256 cores, storing 256 bits per SF entry triples SF SRAM size. Architects compress the sharer vector into <strong>Coarse Cluster Bits</strong> (1 bit per 4-core or 8-core cluster: a bit = 1 snoops all 4 cores in that cluster) or a hybrid <strong>4-Pointer + Broadcast Fallback</strong> (exact unicast up to 4 sharers, coarse mask beyond 4).
        </p>
        <p>
          <strong>Multi-Socket Scaling (Intel UPI / AMD xGMI):</strong> Cross-socket links are 5× slower and narrower than on-die mesh. Servers add a <strong>HitME / Remote Directory Cache</strong> at the socket border (or clean-snoop-filter in DRAM ECC metadata bits, i.e., memory-side directory) so remote sockets don't burn UPI bandwidth on local hits.
        </p>
        <Callout kind="warning" title="Silent Clean Eviction vs. Directory Accuracy">
          <p>
            If Core 3 silently drops a clean <code className="font-mono text-[0.88em]">S</code> or <code className="font-mono text-[0.88em]">E</code> line from L2 without sending a <code className="font-mono text-[0.88em]">WriteEvictFull / CleanEvict</code> notice to HN-F, the Snoop Filter keeps bit 3 set (a harmless <em>false positive</em> snoop later). However, if Core 3 drops an <code className="font-mono text-[0.88em]">E</code> line and HN-F relies on Core 3 to supply it on <code className="font-mono text-[0.88em]">SnpSharedFwd</code> without checking DRAM, Core 3 replies <code className="font-mono text-[0.88em]">SnpResp_I</code> and HN-F must know to fall back to SN-F DRAM!
          </p>
        </Callout>
      </Layer>

      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.51a — Snoop Tag Lookups & Bandwidth Scaling (N Cores)"
          expr="Snoops_Broadcast = N · (N - 1) · MissRate   vs.   Snoops_Directory = N · Avg_Sharers_Per_Miss"
          note="On unshared data, Avg_Sharers = 0 → Directory triggers ZERO peer tag snoops!"
        />
        <Equation
          label="E.51b — Minimum Sparse Snoop Filter Sizing"
          expr="Entries_SF ≥ Overprovision_Factor · (N_cores · Cap_L2_private) / 64 B"
          note="Overprovision_Factor is typically 1.5×–2.0× (at 16+ associativity) to prevent SF conflict back-invalidations."
        />
        <p>
          <strong>Worked 128-Core Server Sizing (2 MB L2/core, 128 slices, 48-bit PA):</strong><br />
          • Total private L2 = 128 × 2 MB = 256 MB = <strong>4,194,304 unique lines</strong>.<br />
          • Size Sparse SF at 2× over-provisioning = <strong>8,388,608 entries</strong> → 65,536 entries per slice (e.g. 4,096 sets × 16 ways).<br />
          • Tag bits per SF entry: <code className="font-mono text-[0.88em]">48 PA - 6 offset - 7 slice - 12 set = 23 Tag bits</code>.<br />
          • Coarse Sharer Vector (1 bit per 2 cores = 64 bits) + 2 state bits + 1 parity = 90 bits/entry.<br />
          • Total SF SRAM chip-wide = <code className="font-mono text-[0.88em]">8.39M × 90 bits = 90 MB</code> of tag-only SRAM—covering 256 MB of private L2 + 256 MB of L3 with zero broadcast storms!
        </p>
      </Layer>

      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Broadcast Snooping O(N²) vs. Sparse Directory / HN-F Unicast (CHI)">
          <svg viewBox="0 0 680 175" className="h-auto w-full" role="img" aria-label="Snooping vs Directory architecture comparison">
            {/* Left: Broadcast */}
            <rect x="16" y="18" width="310" height="140" rx="5" fill="var(--color-surface-2)" stroke="var(--color-bad)" strokeWidth="1.4" />
            <text x="171" y="38" textAnchor="middle" fill="var(--color-bad)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Broadcast Snoop (Bus / Small Ring)</text>
            <rect x="30" y="52" width="66" height="32" rx="3" fill="var(--color-bg)" stroke="var(--color-accent)" />
            <text x="63" y="72" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Core 0 Miss</text>
            {[0, 1, 2].map((i) => (
              <g key={i}>
                <line x1="96" y1="68" x2="176" y2={58 + i * 32} stroke="var(--color-bad)" strokeWidth="1.4" strokeDasharray="3 2" />
                <rect x="176" y={46 + i * 32} width="134" height="24" rx="3" fill="var(--color-bg)" stroke="var(--color-border)" />
                <text x="243" y={62 + i * 32} textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Snoop Core {i + 1}..63 Tag!</text>
              </g>
            ))}
            <text x="171" y="148" textAnchor="middle" fill="var(--color-bad)" fontSize="8" fontFamily="IBM Plex Mono, monospace">O(N²) Snoop Tag Power · Hits wall &gt;12 cores</text>

            {/* Right: Directory */}
            <rect x="354" y="18" width="310" height="140" rx="5" fill="var(--color-surface-2)" stroke="var(--color-good)" strokeWidth="1.4" />
            <text x="509" y="38" textAnchor="middle" fill="var(--color-good)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Sparse Directory / SF (Mesh / CHI)</text>
            <rect x="366" y="52" width="66" height="32" rx="3" fill="var(--color-bg)" stroke="var(--color-trace-bl)" />
            <text x="399" y="72" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">RN-F 0 Req</text>
            <line x1="432" y1="68" x2="466" y2="68" stroke="var(--color-trace-bl)" strokeWidth="1.8" />
            <rect x="466" y="48" width="94" height="44" rx="3" fill="var(--color-bg)" stroke="var(--color-accent)" />
            <text x="513" y="66" textAnchor="middle" fill="var(--color-accent)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">HN-F SF</text>
            <text x="513" y="81" textAnchor="middle" fill="var(--color-muted)" fontSize="7.5" fontFamily="IBM Plex Mono, monospace">Mask=0b0010</text>
            <line x1="560" y1="68" x2="588" y2="68" stroke="var(--color-good)" strokeWidth="1.8" />
            <rect x="588" y="52" width="64" height="32" rx="3" fill="var(--color-bg)" stroke="var(--color-good)" />
            <text x="620" y="72" textAnchor="middle" fill="var(--color-good)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Snp C1 only</text>
            <text x="509" y="118" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">SF Miss → 0 peer snoops (straight to DRAM!)</text>
            <text x="509" y="148" textAnchor="middle" fill="var(--color-good)" fontSize="8" fontFamily="IBM Plex Mono, monospace">O(1) Unicast · Scales to 128+ cores &amp; chiplets</text>
          </svg>
        </DiagramFrame>
      </Layer>

      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Coherence scaling mechanisms in commercial silicon"
          headers={["Protocol", "Lookup Path", "Snoop Energy", "Directory Area", "Real Silicon"]}
          rows={[
            ["Broadcast Snooping", "2 hops (fastest local)", "O(N) every miss", "Zero", "Classic 4–8 core rings, ACE clusters"],
            ["Inclusive L3-Tag Directory", "3 hops (or 2 on local)", "Only sharers", "L3 tags ARE the SF", "Intel Skylake Client, smaller Xeons"],
            ["Sparse Snoop Filter (NINE)", "3 hops (DCT)", "Only sharers", "~15–25% of L2 size", "Intel Xeon SP, AMD EPYC, ARM CMN-700"],
            ["Coarse Vector + HitME", "3 hops intra / UPI inter", "Cluster-bounded", "Compresses 256+ cores", "Multi-socket Xeon / EPYC Genoa/Turin"],
          ]}
        />
      </Layer>

      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Prove Snoop Filter capacity evictions strictly back-invalidate every recorded sharer/owner before freeing the SF entry.",
            "Confirm HN-F serialization locks block overlapping requests to the same 64 B PA until CompAck (or dirty response) clears the transient hazard.",
            "Verify coarse-vector compression maps every physical core ID monotonically without ever dropping an active M/O owner bit.",
            "Test clean silent-drop handling so HN-F falls back cleanly to SN-F DRAM if a clean E/S peer already evicted the line silently.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

export function Topic52() {
  return (
    <Chapter
      id="t52"
      n={52}
      title="False sharing"
      kicker="Independent variables sharing a 64 B cache line, RFO coherence ping-ponging, 128 B spatial prefetcher traps, and padding fixes."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          A software engineer allocates an array <code className="font-mono text-[0.88em]">uint64_t thread_sum[8]</code> so each of 8 worker threads updates its own independent slot with zero mutexes and zero shared variables. Yet running on 8 cores runs <strong>10× to 40× slower</strong> than running on 1 core! Why did "embarrassingly parallel" code collapse?
        </p>
        <p>
          Because physical coherence hardware does NOT track 8-byte words—it enforces the SWMR invariant at <strong>64-byte cache-line granularity</strong> (128-byte on Apple Silicon!). Eight contiguous <code className="font-mono text-[0.88em]">uint64_t</code> values (<code className="font-mono text-[0.88em]">8 × 8 B = 64 B</code>) sit inside the exact same physical cache line! Every write by Thread 0 forces the coherence fabric to steal exclusive <code className="font-mono text-[0.88em]">M</code> ownership and invalidate Threads 1–7, turning a 1-cycle L1D store hit into a 40–150 cycle cross-core RFO storm.
        </p>
      </Layer>

      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Anatomy of a Ping-Pong Cycle.</strong> Suppose <code className="font-mono text-[0.88em]">thread_sum[0]</code> sits at <code className="font-mono text-[0.88em]">0x4000</code> (+0x00) and <code className="font-mono text-[0.88em]">thread_sum[1]</code> sits at <code className="font-mono text-[0.88em]">0x4008</code> (+0x08).<br />
          1. Core 0 increments <code className="font-mono text-[0.88em]">thread_sum[0]</code>: acquires line <code className="font-mono text-[0.88em]">0x4000</code> in state <code className="font-mono text-[0.88em]">M</code>.<br />
          2. Core 1 increments <code className="font-mono text-[0.88em]">thread_sum[1]</code>: misses (<code className="font-mono text-[0.88em]">I</code>), sends <code className="font-mono text-[0.88em]">ReadUnique (RFO)</code> to HN-F, which sends <code className="font-mono text-[0.88em]">SnpUnique</code> to Core 0! Core 0 is forced to drain its store buffer, transition <code className="font-mono text-[0.88em]">M → I</code>, and ship all 64 bytes across the mesh to Core 1.<br />
          3. Two nanoseconds later, Core 0 loops and increments <code className="font-mono text-[0.88em]">thread_sum[0]</code> again—now Core 0 misses (<code className="font-mono text-[0.88em]">I</code>) and steals the line back from Core 1! Both cores spend 98% of their clock cycles waiting inside the Senior Store Buffer for <code className="font-mono text-[0.88em]">ReadUnique</code> grants while saturating the HN-F slice!
        </p>
        <p>
          <strong>Read-Write False Sharing (Equally Deadly):</strong> Even if Core 0 only <em>reads</em> a constant field <code className="font-mono text-[0.88em]">config_ptr</code> (+0x00) while Core 1 repeatedly <em>writes</em> <code className="font-mono text-[0.88em]">tail_idx</code> (+0x08) in the same struct, Core 1's writes invalidate Core 0's read-only <code className="font-mono text-[0.88em]">S</code> copy on every loop iteration!
        </p>
      </Layer>

      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>The 128-Byte Spatial Pair Prefetcher Trap!</strong> Many C++ programmers carefully apply <code className="font-mono text-[0.88em]">alignas(64)</code>—and still see mysterious coherence stalls! Two architectural realities cause this:<br />
          1. <strong>Intel L2 Spatial Prefetcher (Adjacent Cache Line Prefetch):</strong> Pulls aligned <em>128-byte pairs</em> (line <code className="font-mono text-[0.88em]">L</code> plus buddy line <code className="font-mono text-[0.88em]">L ^ 1</code>), dragging Core 1's counter into Core 0's L2 even if they sit on adjacent 64 B lines!<br />
          2. <strong>Apple Silicon Native 128 B Cache Lines:</strong> M1/M2/M3/M4 L1D and L2 operate natively on 128-byte lines! That is why C++17 defines <code className="font-mono text-[0.88em]">std::hardware_destructive_interference_size</code> as 64 B on x86 or 128 B on Apple/ARM64—aligning hot per-thread structs to <strong>128 bytes</strong> guarantees isolation across both!
        </p>
        <p>
          <strong>Why Hardware Doesn't Implement Word-Granularity Coherence:</strong> Tracking 8-byte sub-block dirty/ownership states would multiply Tag SRAM, Snoop Filter bitmasks, and CHI/mesh state arrays by <strong>8×</strong>—destroying L1/L2/L3 capacity and timing closure for an issue trivially solved in software!
        </p>
        <Callout kind="warning" title="Perf PMU Signatures of False Sharing">
          <p>
            On Intel CPUs, watch <code className="font-mono text-[0.88em]">MEM_LOAD_L3_HIT_RETIRED.XSNP_HITM</code> (cross-core dirty hit-modified!). On AMD Zen, watch <code className="font-mono text-[0.88em]">ls_dmnd_fills_from_sys.ext_cache_rem_hitm</code> / IBS Load latencies &gt; 40 cycles targeting contiguous addresses separated by 8–64 bytes.
          </p>
        </Callout>
      </Layer>

      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.52a — False Sharing Effective CPI Degradation"
          expr="Slowdown ≈ (T_RFO_roundtrip / N_insts_per_write) / CPI_ideal"
          note="Turns 1-cycle local L1D M hits into 40–150 cycle cross-core or cross-chiplet RFO stalls."
        />
        <Equation
          label="E.52b — Cross-Chiplet False Sharing Cliff"
          expr="T_pingpong_chiplet ≈ 2 · T_CCD_to_IOD + T_HN_serialize + 2 · T_IOD_to_CCD ≈ 90–130 ns"
          note="Across AMD CCDs or dual-socket Xeon UPI, one ping-pong costs ~350–500 clock cycles!"
        />
        <p>
          <strong>Worked 2-Core Benchmark (10⁸ increments per core at 4.0 GHz):</strong><br />
          • <strong>Packed (<code className="font-mono text-[0.88em]">uint64_t c[2]</code>, same 64 B line):</strong> ~45 cycles/iter intra-die (or ~350 cycles across chiplets) → <code className="font-mono text-[0.88em]">10⁸ × 45 / 4×10⁹ = 1.125 seconds</code> (or 8.75s cross-chiplet!).<br />
          • <strong>Padded (<code className="font-mono text-[0.88em]">struct alignas(128) &lbrace; uint64_t val; &rbrace; c[2]</code>):</strong> 100% L1D <code className="font-mono text-[0.88em]">M</code> hits at 1 cycle/iter → <code className="font-mono text-[0.88em]">10⁸ / 4×10⁹ = 0.025 seconds</code> (<strong>45× to 350× speedup!</strong>).
        </p>
      </Layer>

      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="False Sharing (M ↔ I Ping-Pong on 0x4000) vs. 128-Byte Cache-Line Isolation">
          <svg viewBox="0 0 680 170" className="h-auto w-full" role="img" aria-label="False sharing ping-pong vs padded cache lines">
            {/* Left: False Sharing */}
            <rect x="16" y="18" width="310" height="136" rx="5" fill="var(--color-surface-2)" stroke="var(--color-bad)" strokeWidth="1.4" />
            <text x="171" y="38" textAnchor="middle" fill="var(--color-bad)" fontSize="10" fontFamily="IBM Plex Mono, monospace">False Sharing: 1 Shared 64 B Line (0x4000)</text>
            <rect x="34" y="48" width="136" height="32" rx="3" fill="var(--color-bg)" stroke="var(--color-accent)" />
            <text x="102" y="68" textAnchor="middle" fill="var(--color-accent)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">+0x00: c[0] (Core 0)</text>
            <rect x="172" y="48" width="136" height="32" rx="3" fill="var(--color-bg)" stroke="var(--color-trace-bl)" />
            <text x="240" y="68" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">+0x08: c[1] (Core 1)</text>
            <text x="171" y="104" textAnchor="middle" fill="var(--color-bad)" fontSize="9" fontFamily="IBM Plex Mono, monospace">C0 RFO (Inv C1) ↔ C1 RFO (Inv C0)</text>
            <text x="171" y="122" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">45–350 cycles per increment · Bus saturated</text>
            <text x="171" y="140" textAnchor="middle" fill="var(--color-bad)" fontSize="8" fontFamily="IBM Plex Mono, monospace">SWMR treats bytes +0x00..+0x3F as ONE atom</text>

            {/* Right: Padded */}
            <rect x="354" y="18" width="310" height="136" rx="5" fill="var(--color-surface-2)" stroke="var(--color-good)" strokeWidth="1.4" />
            <text x="509" y="38" textAnchor="middle" fill="var(--color-good)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Isolated: alignas(128) (Zero RFO Traffic)</text>
            <rect x="370" y="48" width="278" height="34" rx="3" fill="var(--color-bg)" stroke="var(--color-good)" />
            <text x="509" y="69" textAnchor="middle" fill="var(--color-good)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">0x4000: c[0] + 120B pad (Core 0 = M forever)</text>
            <rect x="370" y="90" width="278" height="34" rx="3" fill="var(--color-bg)" stroke="var(--color-trace-bl)" />
            <text x="509" y="111" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">0x4080: c[1] + 120B pad (Core 1 = M forever)</text>
            <text x="509" y="142" textAnchor="middle" fill="var(--color-good)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">1-cycle L1D hits · 0 snoops · 45×+ speedup</text>
          </svg>
        </DiagramFrame>
      </Layer>

      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="False sharing mitigations: software vs. hardware"
          headers={["Technique", "Layer", "Runtime Speed", "Capacity / Area Impact", "When to Use"]}
          rows={[
            ["Thread-local accumulator + final sum", "Algorithm", "Fastest (register/L1)", "Zero struct bloat", "Counters, histograms, reductions"],
            ["alignas(64) padding", "C++/Rust struct", "Fast on single-line x86", "64 B per field", "Lock-free ring heads/tails (single socket)"],
            ["alignas(128) padding", "C++/Rust struct", "Immune to L2 pair-prefetch & Apple", "128 B per field", "Cross-platform HPC / Apple Silicon / Xeon"],
            ["Sub-block / Word coherence", "Hardware (Unused)", "Avoids software padding", "+8× Tag/Dir SRAM area", "Rejected in all modern CPUs"],
          ]}
        />
      </Layer>

      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Inspect hot kernel structures (producer/consumer ring indices, per-CPU arrays) to ensure read-mostly and write-heavy fields never share a 64 B / 128 B line.",
            "Profile hardware PMU HITM / XSNP_HITM events to catch hidden false sharing in lock-free queues and allocator slabs.",
            "Align cross-platform shared atomics to 128 bytes to cover both Apple M-series native 128 B lines and Intel L2 spatial pair prefetchers.",
            "Verify in the Coherence Lab above how toggling False Sharing turns local M hits into continuous RFO invalidation storms.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

export function Topic53() {
  return (
    <Chapter
      id="t53"
      n={53}
      title="Cache coherence interconnects – ACE, CHI and TileLink"
      kicker="AMBA ACE 8-channel extensions, AMBA CHI packetized flits & DCT 3-hop transfers, and RISC-V TileLink A–E channel priority."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Standard non-coherent bus protocols like AXI4 have only two primitives: <code className="font-mono text-[0.88em]">Read</code> and <code className="font-mono text-[0.88em]">Write</code>. They have zero vocabulary to express "grant me exclusive write ownership without fetching DRAM," "probe Core 3's L1D for dirty bytes," or "acknowledge that my cache received data so the directory can release its serialization lock."
        </p>
        <p>
          Worse, building a multi-cluster coherent SoC introduces a lethal graph-theory trap: <strong>Protocol Deadlock</strong>. If a new read request shares the exact same physical queue as the snoop response needed to finish an older read request, both queues freeze permanently! Modern coherent interconnects—<strong>ARM AMBA ACE</strong>, <strong>ARM AMBA CHI</strong>, and <strong>RISC-V TileLink TL-C</strong>—exist to deliver high-bandwidth coherence with mathematically proven deadlock-free virtual channels.
        </p>
      </Layer>

      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>1. ARM AMBA ACE (AXI Coherency Extensions, ~2–8 cores):</strong> Extends AXI4's 5 point-to-point channels (<code className="font-mono text-[0.88em]">AR, R, AW, W, B</code>) with 3 dedicated snoop channels: <code className="font-mono text-[0.88em]">AC</code> (Snoop Address input to CPU), <code className="font-mono text-[0.88em]">CR</code> (Snoop Response), and <code className="font-mono text-[0.88em]">CD</code> (Snoop Data), plus <code className="font-mono text-[0.88em]">RACK/WACK</code> completion handshakes so a crossbar knows when a master finishes consuming data before issuing an overlapping snoop. Because ACE uses wide non-packetized wires, crossbar routing explodes past ~8 cores.
        </p>
        <p>
          <strong>2. ARM AMBA CHI (Coherent Hub Interface, 16–256+ cores):</strong> The packetized 2D-mesh protocol powering ARM Neoverse, AWS Graviton, Ampere, and CMN-700 fabrics. Splits the SoC into three node classes: <strong>RN-F</strong> (Fully-Coherent Request Nodes: CPU clusters), <strong>HN-F</strong> (Home Nodes: L3 slice + Snoop Filter + Point of Coherence), and <strong>SN-F</strong> (Subordinate Nodes: DDR5/HBM memory controllers). Every transaction rides over <strong>4 credit-based Virtual Channels (VCs)</strong>: <code className="font-mono text-[0.88em]">REQ</code> (Requests), <code className="font-mono text-[0.88em]">RSP</code> (Responses/Acks), <code className="font-mono text-[0.88em]">SNP</code> (Snoop probes), and <code className="font-mono text-[0.88em]">DAT</code> (64 B data flits in 256-bit or 512-bit widths).
        </p>
        <p>
          <strong>3. CHI Direct Cache Transfer (DCT) &amp; DMT:</strong> Classic directory protocols take 4 network traversals (<code className="font-mono text-[0.88em]">RN_req → HN-F → RN_own → HN-F → RN_req</code>). CHI introduces <strong>DCT</strong>: HN-F sends <code className="font-mono text-[0.88em]">SnpSharedFwd</code> carrying <code className="font-mono text-[0.88em]">FwdNID = RN_req</code>, instructing the owner to ship <code className="font-mono text-[0.88em]">CompData</code> <em>directly</em> to the requester in 3 hops while sending <code className="font-mono text-[0.88em]">CompAck</code> back to HN-F to close the serialization window! Similarly, <strong>DMT (Direct Memory Transfer)</strong> lets SN-F DDR controllers ship DRAM data straight to RN-F without detouring through HN-F!
        </p>
        <p>
          <strong>4. RISC-V TileLink TL-C (5-Channel Strict Priority):</strong> Open-source link-level coherence using 5 physically/credit-isolated channels: <code className="font-mono text-[0.88em]">A</code> (Acquire request), <code className="font-mono text-[0.88em]">B</code> (Probe/Snoop), <code className="font-mono text-[0.88em]">C</code> (Release / ProbeAck data), <code className="font-mono text-[0.88em]">D</code> (Grant / AccessAck), and <code className="font-mono text-[0.88em]">E</code> (GrantAck). TileLink mandates a strict acyclic DAG ordering: <code className="font-mono text-[0.88em]">E &gt; D &gt; C &gt; B &gt; A</code>—an <code className="font-mono text-[0.88em]">E</code> message may NEVER depend on a lower channel to sink!
        </p>
      </Layer>

      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Why <code className="font-mono text-[0.88em]">CompAck</code> / Channel <code className="font-mono text-[0.88em]">E</code> Is Mandatory (Early Snoop Race):</strong> Suppose RN-F 0 receives <code className="font-mono text-[0.88em]">CompData</code> directly from peer RN-F 3 via DCT, while simultaneously RN-F 2 sends an RFO to HN-F. If HN-F immediately sent <code className="font-mono text-[0.88em]">SnpUnique</code> to RN-F 0 <em>before</em> <code className="font-mono text-[0.88em]">CompData</code> arrived at RN-F 0's cache, RN-F 0 would reply <code className="font-mono text-[0.88em]">SnpResp_I</code> ("I don't have it!") and then install stale data 2 cycles later! Therefore, HN-F holds a Point-of-Coherence serialization lock (<code className="font-mono text-[0.88em]">POCQ</code>) on that 64 B address until RN-F 0 confirms receipt with <code className="font-mono text-[0.88em]">CompAck</code> (or TileLink <code className="font-mono text-[0.88em]">GrantAck</code> on Channel E).
        </p>
        <p>
          <strong>Credit Deadlock vs. Dynamic Retry (P-Credit):</strong> In CHI, an HN-F's <code className="font-mono text-[0.88em]">POCQ</code> (Point of Coherence Queue) has finite entries (e.g. 64). If an RN-F tries to send a <code className="font-mono text-[0.88em]">REQ</code> when <code className="font-mono text-[0.88em]">POCQ</code> is full, HN-F CANNOT block the <code className="font-mono text-[0.88em]">REQ</code> VC forever (that would block other addresses!). Instead, HN-F replies <code className="font-mono text-[0.88em]">RetryAck</code> on <code className="font-mono text-[0.88em]">RSP</code> and reserves a <strong>Protocol Credit (<code className="font-mono text-[0.88em]">PCrdGrant</code>)</strong> when a slot frees—guaranteeing forward progress with zero starvation!
        </p>
        <Callout kind="warning" title="Virtual Channel Buffer Mixing = Guaranteed Silicon Hang">
          <p>
            Never share buffer credits between <code className="font-mono text-[0.88em]">REQ</code> and <code className="font-mono text-[0.88em]">SNP</code> or <code className="font-mono text-[0.88em]">RSP</code> inside any mesh router! If <code className="font-mono text-[0.88em]">REQ</code> fills 100% of shared router flits, <code className="font-mono text-[0.88em]">SNP</code> cannot exit HN-F to free <code className="font-mono text-[0.88em]">POCQ</code>, and <code className="font-mono text-[0.88em]">RSP</code> cannot drain—hanging the chip in microseconds.
          </p>
        </Callout>
      </Layer>

      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.53a — CHI Direct Cache Transfer (DCT) Latency Savings"
          expr="T_classic = 4 · T_hop_leg + T_HN_twice   vs.   T_DCT = 3 · T_hop_leg + T_HN_once"
          note="Eliminates the RN_owner → HN-F → RN_req bounce, saving 15–30% latency on L2-to-L2 sharing misses."
        />
        <Equation
          label="E.53b — CHI 256-bit / 512-bit Flit Bandwidth"
          expr="BW_link = (Bus_Width_Bytes · f_mesh · Efficiency)   |   Flits_64B_Line = 64 B / Bus_Width_Bytes"
          note="256-bit DAT = 2 flits per cache line (DataID=00, 10); 512-bit DAT = 1 single flit!"
        />
        <p>
          <strong>Worked CHI CMN-700 Flit &amp; Bandwidth Calculation (2.4 GHz mesh, 512-bit / 64 B DAT channel):</strong><br />
          • One 64 B cache line transfers in <strong>1 single <code className="font-mono text-[0.88em]">DAT</code> flit</strong> (2 flits on 256-bit CHI) alongside ~100–130 bit <code className="font-mono text-[0.88em]">REQ/SNP/RSP</code> control flits.<br />
          • Peak unidirectional DAT channel bandwidth per mesh stop = <code className="font-mono text-[0.88em]">64 B × 2.4 GHz = 153.6 GB/s</code>.<br />
          • Note <code className="font-mono text-[0.88em]">TxnID</code> (10–12 bits) + <code className="font-mono text-[0.88em]">DBID</code> (Data Buffer ID): allows up to 256+ outstanding non-blocking transactions per RN-F cluster across the mesh without head-of-line blocking!
        </p>
      </Layer>

      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="AMBA CHI 3-Hop Direct Cache Transfer (DCT) & TileLink Acyclic Channel Priority">
          <svg viewBox="0 0 680 190" className="h-auto w-full" role="img" aria-label="AMBA CHI DCT and TileLink channel hierarchy">
            {/* Nodes */}
            <rect x="20" y="30" width="142" height="66" rx="5" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" strokeWidth="1.5" />
            <text x="91" y="52" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="10" fontFamily="IBM Plex Mono, monospace">RN-F 0 (Requester)</text>
            <text x="91" y="69" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">TxnID=0x1A</text>
            <text x="91" y="84" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Sends ReadShared</text>

            <rect x="268" y="18" width="144" height="66" rx="5" fill="var(--color-bg)" stroke="var(--color-accent)" strokeWidth="1.5" />
            <text x="340" y="40" textAnchor="middle" fill="var(--color-accent)" fontSize="10" fontFamily="IBM Plex Mono, monospace">HN-F (Dir + POCQ)</text>
            <text x="340" y="56" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">SF Hit: Owner=RN3</text>
            <text x="340" y="72" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Locks PA until CompAck</text>

            <rect x="518" y="30" width="142" height="66" rx="5" fill="var(--color-surface-2)" stroke="var(--color-good)" strokeWidth="1.5" />
            <text x="589" y="52" textAnchor="middle" fill="var(--color-good)" fontSize="10" fontFamily="IBM Plex Mono, monospace">RN-F 3 (Owner M/O)</text>
            <text x="589" y="69" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">M → O (or E → S)</text>
            <text x="589" y="84" textAnchor="middle" fill="var(--color-good)" fontSize="8" fontFamily="IBM Plex Mono, monospace">DCT straight to RN0!</text>

            {/* Arrows */}
            <path d="M162 46 H268" stroke="var(--color-trace-bl)" strokeWidth="1.8" />
            <text x="215" y="39" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="8" fontFamily="IBM Plex Mono, monospace">1. VC:REQ ReadShared</text>

            <path d="M412 46 H518" stroke="var(--color-bad)" strokeWidth="1.8" />
            <text x="465" y="39" textAnchor="middle" fill="var(--color-bad)" fontSize="8" fontFamily="IBM Plex Mono, monospace">2. VC:SNP SnpSharedFwd</text>

            <path d="M518 88 H162" stroke="var(--color-good)" strokeWidth="2.2" />
            <text x="340" y="106" textAnchor="middle" fill="var(--color-good)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">3. VC:DAT CompData_S (Direct Cache Transfer) · Zero HN bounce!</text>

            <path d="M162 68 Q220 124 318 84" fill="none" stroke="var(--color-accent)" strokeWidth="1.4" strokeDasharray="4 2" />
            <text x="224" y="124" textAnchor="middle" fill="var(--color-accent)" fontSize="8" fontFamily="IBM Plex Mono, monospace">4. VC:RSP CompAck (Unlocks POCQ)</text>

            {/* Bottom VC bar */}
            <rect x="20" y="142" width="640" height="32" rx="4" fill="var(--color-surface-2)" stroke="var(--color-border)" />
            <text x="340" y="162" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              Deadlock-Free Channel Hierarchy: CHI (DAT/RSP &gt; SNP &gt; REQ)  |  TileLink TL-C (E &gt; D &gt; C &gt; B &gt; A)
            </text>
          </svg>
        </DiagramFrame>
      </Layer>

      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Coherence interconnect protocols across modern SoCs"
          headers={["Interconnect", "Transport", "Virtual Channels", "Direct Transfer?", "Typical Core Range"]}
          rows={[
            ["ARM AMBA ACE", "Wide parallel AXI wires", "8 channels (AR,R,AW,W,B + AC,CR,CD)", "Snoop-data via interconnect", "2–8 cores (big.LITTLE clusters)"],
            ["ARM AMBA CHI", "Packetized 2D mesh flits", "4 VCs (REQ, RSP, SNP, DAT)", "Yes (DCT + DMT native)", "16–256+ cores (CMN-700, Graviton)"],
            ["RISC-V TileLink TL-C", "Link-level credit packets", "5 ordered channels (A, B, C, D, E)", "No (strict tree/directory)", "1–64 cores (SiFive, OpenHW)"],
            ["Intel IDI / AMD Infinity Fabric", "Proprietary mesh/GMI flits", "Dedicated Req/Snp/Rsp/Data rings", "Yes (peer hitm / xGMI)", "8–192 cores (Xeon / EPYC)"],
          ]}
        />
      </Layer>

      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Formally prove channel dependency acyclicity (DAT/RSP must sink unconditionally without ever waiting on REQ or SNP credits).",
            "Verify HN-F POCQ holds address-level serialization until CompAck (CHI) or GrantAck (TileLink Channel E) arrives after DCT.",
            "Test RetryAck / PCrdGrant credit loops under saturated single-slice hotspots to verify zero protocol starvation.",
            "Fuzz randomized NoC flit delays across multi-flit 256-bit DAT packets (DataID=00 vs 10 arrival order) to verify LFB reassembly.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

export function Topic54() {
  return (
    <Chapter
      id="t54"
      n={54}
      title="Atomic operations and coherence"
      kicker="Near cache-line locking (x86 LOCK), LL/SC reservation monitors, ARM LSE / RISC-V AMO Far Atomics, and livelock fixes."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Synchronizing 128 threads over mutexes, reference counts, or lock-free queues requires an indivisible <strong>Read-Modify-Write (RMW)</strong> such as <code className="font-mono text-[0.88em]">atomic_fetch_add</code> or <code className="font-mono text-[0.88em]">CAS (Compare-And-Swap)</code>. Decomposing an atomic into a regular Load followed by a regular Store fails catastrophically: two cores can both load <code className="font-mono text-[0.88em]">0</code>, both add <code className="font-mono text-[0.88em]">1</code>, and both write <code className="font-mono text-[0.88em]">1</code>—losing an update forever!
        </p>
        <p>
          On a 1989 Intel 486, <code className="font-mono text-[0.88em]">LOCK#</code> asserted a physical pin that froze the entire external memory bus for all CPUs. On a 128-core server, halting the mesh for every atomic destroys scaling. Modern silicon implements atomics directly inside the coherence protocol via three distinct hardware paradigms: <strong>Near Cache-Line Locking</strong>, <strong>Load-Linked / Store-Conditional (LL/SC)</strong>, and <strong>Far Atomics (HN-F ALUs)</strong>.
        </p>
      </Layer>

      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>1. Near Cache-Line Locking (<code className="font-mono text-[0.88em]">x86 LOCK CMPXCHG / XADD</code>):</strong> Core 0 issues an RFO (<code className="font-mono text-[0.88em]">ReadUnique</code>) to bring the 64 B line into L1D in state <code className="font-mono text-[0.88em]">M</code>. Once acquired, Core 0 does NOT freeze the NoC—it simply sets an internal <strong>Line-Lock / Snoop-Holdoff Bit</strong> on that single MSHR/set for 2–6 clock cycles while the core reads the operand, computes the ALU update (or CAS comparison), and commits the new bytes back into L1D! Any incoming external snoop matching that locked 64 B PA is NACKed or held in the L1D snoop queue for those ~4 cycles, then serviced immediately with the updated value! (Only unaligned <em>split-locks</em> crossing two 64 B lines still fall back to slow global bus locks!).
        </p>
        <p>
          <strong>2. Optimistic <code className="font-mono text-[0.88em]">LL/SC</code> (ARM <code className="font-mono text-[0.88em]">LDAXR/STLXR</code>, RISC-V <code className="font-mono text-[0.88em]">LR/SC</code>):</strong> Splits RMW into two instructions paired with a hardware <strong>Exclusive Reservation Monitor (ERG)</strong> storing <code className="font-mono text-[0.88em]">&lbrace;res_valid, res_PA[39:6]&rbrace;</code>. Executing <code className="font-mono text-[0.88em]">LR</code> loads the value and sets <code className="font-mono text-[0.88em]">res_valid=1</code>. Any peer invalidation (<code className="font-mono text-[0.88em]">SnpUnique</code>), L1 eviction, or exception clears <code className="font-mono text-[0.88em]">res_valid=0</code>. When <code className="font-mono text-[0.88em]">SC</code> executes, if <code className="font-mono text-[0.88em]">res_valid == 1</code> and the core holds/gains <code className="font-mono text-[0.88em]">M</code> cleanly, it commits the store and returns <code className="font-mono text-[0.88em]">0</code> (success); otherwise it aborts cleanly and returns <code className="font-mono text-[0.88em]">1</code>, forcing software to loop.
        </p>
        <p>
          <strong>3. Far Atomics (ARMv8.1 LSE <code className="font-mono text-[0.88em]">LDADDAL / SWPAL</code>, RISC-V <code className="font-mono text-[0.88em]">AMOADD</code>, CHI <code className="font-mono text-[0.88em]">AtomicLoad / AtomicStore</code>):</strong> Instead of dragging a heavily contended 64 B cache line across the mesh into Core 0's L1D, the core sends a single compact <strong>Atomic Flit</strong> (containing PA, opcode, and delta operand) straight to an integer/CAS ALU embedded inside the <strong>Home Node (<code className="font-mono text-[0.88em]">HN-F</code> L3 slice)</strong>! The HN-F invalidates any stale L1 copy once, executes the RMW directly inside the L3 slice in ~2 cycles, and streams back the old value—eliminating L1-to-L1 line ping-ponging completely!
        </p>
      </Layer>

      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>The LL/SC Livelock &amp; Forward-Progress Nightmare.</strong> Suppose 32 cores run a spinlock using <code className="font-mono text-[0.88em]">LR/SC</code>. Core 0 runs <code className="font-mono text-[0.88em]">LR</code> (gets <code className="font-mono text-[0.88em]">S</code>). Core 1 runs <code className="font-mono text-[0.88em]">LR</code>. Core 0 executes <code className="font-mono text-[0.88em]">SC</code> (issues RFO, invalidating Core 1!). Before Core 0's <code className="font-mono text-[0.88em]">SC</code> even finishes, Core 1's failed retry runs <code className="font-mono text-[0.88em]">LR</code> and downgrades Core 0's line, or another core steals <code className="font-mono text-[0.88em]">M</code> between Core 0's <code className="font-mono text-[0.88em]">LR</code> and <code className="font-mono text-[0.88em]">SC</code>! Under high core counts, pure LL/SC can livelock indefinitely. Hardware solves this via a <strong>bounded snoop-holdoff window</strong> (~8–16 cycles after <code className="font-mono text-[0.88em]">LR</code> where peer snoops wait briefly so <code className="font-mono text-[0.88em]">SC</code> can complete) OR by recommending LSE Far Atomics!
        </p>
        <p>
          <strong>Split-Lock Detection &amp; Kernel Traps (x86 <code className="font-mono text-[0.88em]">AC#</code>).</strong> If buggy code runs <code className="font-mono text-[0.88em]">LOCK INC</code> at address <code className="font-mono text-[0.88em]">0x...3E</code> (bytes 62..65 spanning two cache lines), L1D cannot lock one single line without risking AB-BA deadlock across two Home Nodes! Modern Intel/AMD cores trigger a devastating 1,000-cycle <strong>Split-Lock Bus Lock</strong>—and Linux/Hypervisors enable hardware <code className="font-mono text-[0.88em]">#AC</code> Alignment Check traps to kill user processes committing split-locks!
        </p>
        <Callout kind="insight" title="Near vs. Far Adaptive Switching in Modern CPUs">
          <p>
            Should hardware ALWAYS execute <code className="font-mono text-[0.88em]">LDADDAL</code> as a Far Atomic at HN-F? No! If the line is <em>already</em> sitting uncontended in Core 0's L1D in state <code className="font-mono text-[0.88em]">M</code>, a Near L1D atomic finishes in ~10 cycles instead of a ~40-cycle round-trip to HN-F! Leading ARM Neoverse / AMD / CHI designs execute <strong>Near Atomics on local L1 <code className="font-mono text-[0.88em]">M</code> hits</strong> and automatically ship misses or contended lines as <strong>Far Atomics to HN-F</strong>!
          </p>
        </Callout>
      </Layer>

      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.54a — Near Atomic vs. Far Atomic Throughput Under N-Core Contention"
          expr="Rate_Near(N) ≈ 1 / (T_RFO_bounce + T_L1_lock)   vs.   Rate_Far(N) ≈ 1 / T_HN_ALU_pipe"
          note="As contention grows, Near atomics bottleneck on cross-chip line bounces (~40–100 cyc/op); Far atomics pipeline 1 op every 1–2 cycles at HN-F!"
        />
        <Equation
          label="E.54b — LL/SC Forward-Progress Failure Probability"
          expr="P_SC_fail = 1 − exp(−λ_peer_writes · T_LR_to_SC)"
          note="Shortening the LR→SC window or enabling bounded snoop holdoff is critical above 8 cores."
        />
        <p>
          <strong>Worked 64-Core Contended Counter Benchmark (3.0 GHz server, 40-cycle mesh round-trip):</strong><br />
          • <strong>Near L1 Lock (<code className="font-mono text-[0.88em]">LOCK XADD</code> bouncing across 64 cores):</strong> Only 1 core commits every ~45 cycles (135 ns/op) → <strong>~66M ops/sec</strong> total chip-wide.<br />
          • <strong>Far Atomic (<code className="font-mono text-[0.88em]">LDADDAL</code> pipelined at HN-F L3 ALU):</strong> Each of the 64 cores streams an <code className="font-mono text-[0.88em]">AtomicLoad</code> flit; the HN-F slice never ships the line out to L1D and executes 1 add every 2 cycles (0.67 ns/op) → <strong>1.5B ops/sec (22× higher contended throughput!)</strong>.
        </p>
      </Layer>

      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Near Cache-Lock Atomic (L1D M) vs. LL/SC Monitor vs. Far HN-F Home-Node Atomic">
          <svg viewBox="0 0 680 185" className="h-auto w-full" role="img" aria-label="Near vs LL/SC vs Far Atomics">
            {/* Panel 1: Near Atomic */}
            <rect x="14" y="18" width="206" height="148" rx="5" fill="var(--color-surface-2)" stroke="var(--color-accent)" strokeWidth="1.4" />
            <text x="117" y="38" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">1. Near Lock (x86 LOCK)</text>
            <rect x="26" y="50" width="182" height="32" rx="3" fill="var(--color-bg)" stroke="var(--color-border)" />
            <text x="117" y="70" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">RFO → L1D Line M (Lock Bit)</text>
            <rect x="26" y="90" width="182" height="34" rx="3" fill="var(--color-bg)" stroke="var(--color-accent)" />
            <text x="117" y="106" textAnchor="middle" fill="var(--color-accent)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Hold snoops ~4 cyc → ALU RMW</text>
            <text x="117" y="118" textAnchor="middle" fill="var(--color-muted)" fontSize="7.5" fontFamily="IBM Plex Mono, monospace">Release holdoff → serve snoops</text>
            <text x="117" y="148" textAnchor="middle" fill="var(--color-good)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Best uncontended · Bounces if hot</text>

            {/* Panel 2: LL/SC */}
            <rect x="237" y="18" width="206" height="148" rx="5" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" strokeWidth="1.4" />
            <text x="340" y="38" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">2. LL/SC (ARM/RV LR+SC)</text>
            <rect x="249" y="50" width="182" height="32" rx="3" fill="var(--color-bg)" stroke="var(--color-trace-bl)" />
            <text x="340" y="70" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">LR sets Monitor: res_PA=line</text>
            <rect x="249" y="90" width="182" height="34" rx="3" fill="var(--color-bg)" stroke="var(--color-bad)" />
            <text x="340" y="106" textAnchor="middle" fill="var(--color-bad)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Any SnpUnique clears valid=0</text>
            <text x="340" y="118" textAnchor="middle" fill="var(--color-muted)" fontSize="7.5" fontFamily="IBM Plex Mono, monospace">SC fails → loop + holdoff risk</text>
            <text x="340" y="148" textAnchor="middle" fill="var(--color-bad)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Needs holdoff timer for fairness</text>

            {/* Panel 3: Far Atomic */}
            <rect x="460" y="18" width="206" height="148" rx="5" fill="var(--color-surface-2)" stroke="var(--color-good)" strokeWidth="1.4" />
            <text x="563" y="38" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">3. Far Atomic (LSE / AMO)</text>
            <rect x="472" y="50" width="182" height="32" rx="3" fill="var(--color-bg)" stroke="var(--color-good)" />
            <text x="563" y="70" textAnchor="middle" fill="var(--color-good)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Send AtomicAdd flit → HN-F</text>
            <rect x="472" y="90" width="182" height="34" rx="3" fill="var(--color-bg)" stroke="var(--color-good)" />
            <text x="563" y="106" textAnchor="middle" fill="var(--color-fg)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Execute RMW at L3 ALU directly</text>
            <text x="563" y="118" textAnchor="middle" fill="var(--color-muted)" fontSize="7.5" fontFamily="IBM Plex Mono, monospace">Return old val · Line stays at HN!</text>
            <text x="563" y="148" textAnchor="middle" fill="var(--color-good)" fontSize="8" fontFamily="IBM Plex Mono, monospace">20×+ throughput at 64 cores!</text>
          </svg>
        </DiagramFrame>
      </Layer>

      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Hardware atomic implementation trade-offs"
          headers={["Mechanism", "Local L1 M Latency", "64-Core Contention", "Livelock / Starvation Risk", "Silicon Support"]}
          rows={[
            ["Near L1D Line-Lock (x86)", "Fastest (~10 cyc)", "Slow (45+ cyc line ping-pong)", "Low (hardware fairness holdoff)", "Intel / AMD x86-64"],
            ["LL/SC (LR/SC)", "Fast locally", "Severe retry storm", "High without snoop-holdoff timer", "ARMv7/v8, RISC-V A-ext"],
            ["Far Atomic (HN-F L3 ALU)", "Slower (~35–45 cyc)", "Scales linearly (0 line moves!)", "None (serialized in HN-F FIFO)", "ARMv8.1 LSE, CHI Atomic, RISC-V AMO"],
            ["Hybrid Near-on-Hit / Far-on-Miss", "Best of both worlds", "High throughput", "None", "Neoverse V2 / CMN-700, modern Xeon/EPYC"],
          ]}
        />
      </Layer>

      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Prove Near-Atomic snoop holdoff is strictly bounded by a hardware watchdog so one core can never deadlock incoming snoop channels.",
            "Verify LL/SC reservation monitors clear res_valid on ALL external snoops, cache evictions, timer interrupts, and exceptions.",
            "Confirm Far Atomic execution at HN-F snoops and invalidates any existing L1/L2 cached owner (collecting dirty bytes first!) before running the L3 ALU.",
            "Check split-lock atomics crossing 64 B boundaries trigger safe global serialization (or #AC trap) rather than double-line AB-BA deadlock.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}
