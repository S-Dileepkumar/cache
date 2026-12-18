import { Chapter, Checklist, DiagramFrame, Equation, Layer, Matrix } from "@/manual/ui";
import { MshrPipelineLab } from "@/manual/MshrPipelineLab";

export function Module4() {
  return (
    <>
      <header id="m4" className="scroll-mt-24 mt-14 mb-8 max-w-3xl">
        <p className="font-mono text-xs tracking-[0.14em] text-accent uppercase">Module 4 · Topics 29–41 · Inside the Cache Controller</p>
        <h2 className="mt-1 text-3xl font-semibold tracking-tight">Cache Microarchitecture</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Go inside the hardware that connects the CPU to L1 cache: why instruction and data caches are split, how pipelines and buffers keep data moving smoothly, how prefetchers guess what you need next, and how error-checking codes (ECC) protect data.
        </p>
      </header>
      <Topic29 />
      <Topic30 />
      <Topic31 />
      <Topic32 />
      <Topic33 />
      <Topic34 />
      <Topic35 />
      <MshrPipelineLab />
      <Topic36 />
      <Topic37 />
      <Topic38 />
      <Topic39 />
      <Topic40 />
      <Topic41 />
    </>
  );
}

function Topic29() {
  return (
    <Chapter
      id="t29"
      n={29}
      title="Instruction cache and data cache"
      kicker="Modified Harvard L1 split, wide fetch lines, pre-decoded instruction bits, and self-modifying code snooping."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Every clock cycle, a 6-wide or 8-wide superscalar core must fetch 32–64 bytes of raw instructions from <code className="font-mono text-[0.88em]">PC</code> <em>at the exact same clock edge</em> it executes two or three data loads/stores. A single unified L1 macro would suffer constant structural port collisions between Fetch and Load/Store—and would carry write circuitry, dirty bits, and byte-rotate logic wasted on read-only instruction streams.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Modified Harvard Split.</strong> L1 is split into a read-only <strong>L1I</strong> (Instruction Cache) and read/write <strong>L1D</strong> (Data Cache), unified underneath at L2. Because L1I never executes CPU stores, it needs no Dirty bits, no store-forwarding CAM, no write-byte-enable grid, and only 1-bit parity (clean refetch on error).
        </p>
        <p>
          <strong>Pre-Decode Bits &amp; Branch Targets.</strong> On variable-length ISAs like x86-64 (1–15 bytes/instruction), decoding instruction boundaries in 1 cycle is brutal. When a 64 B line refills into L1I from L2, a pre-decoder scans the bytes and stores 4–6 extra <strong>pre-decode bits per byte</strong> (marking instruction start/end, opcode class, and branch offsets) right alongside the L1I Data array—so subsequent fetches slice 6+ instructions per cycle effortlessly!
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Self-Modifying Code (SMC) Snooping.</strong> What if a program stores a new instruction opcode into memory (<code className="font-mono text-[0.88em]">L1D</code>) at an address currently cached in <code className="font-mono text-[0.88em]">L1I</code> (or already sitting in the Fetch/Decode pipeline)? On x86, hardware guarantees strong SMC coherence: every committed store checks a <strong>L1I snoop filter / pipeline inclusion check</strong>; if the target PA is in L1I or inflight in the front-end, hardware invalidates the L1I line and flushes the front-end! On ARM/RISC-V, hardware does <em>not</em> guarantee automatic I/D coherence—software must explicitly execute <code className="font-mono text-[0.88em]">DC CVAU</code> + <code className="font-mono text-[0.88em]">IC IVAU</code> + <code className="font-mono text-[0.88em]">ISB</code>.
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.29 — L1I Fetch Bandwidth & Pre-Decode Overhead"
          expr="BW_fetch = FetchWidth_bytes · f_clk · (1 - BranchBubble)   |   ExtraBits_predec = B · bits_per_byte"
          note="Pre-decode bits live in L1I (or an L0 µop cache), trading ~25–50% L1I bit expansion for parallel x86 length decoding."
        />
        <p>
          <strong>Worked 32 KB L1I with 4b/byte Pre-Decode:</strong> 32 KB raw instruction bytes = 262,144 bits. Adding 4 pre-decode bits per byte adds 131,072 bits (16 KB) of physical SRAM—making the physical macro 48 KB + Tag/Parity while eliminating a multi-stage critical decode bottleneck on every L1I hit.
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Modified Harvard L1 Split & x86 SMC Cross-Snoop">
          <svg viewBox="0 0 640 130" className="h-auto w-full" role="img" aria-label="Split L1I and L1D with SMC snoop">
            <rect x="20" y="18" width="160" height="44" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
            <text x="100" y="38" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">L1I (Read-Only)</text>
            <text x="100" y="53" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">+Predecode · Parity</text>
            <rect x="20" y="72" width="160" height="44" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="100" y="92" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">L1D (R/W + ECC)</text>
            <text x="100" y="107" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">2R1W Banked · MOESI</text>
            <line x1="180" y1="94" x2="270" y2="40" stroke="var(--color-bad)" strokeWidth="1.5" strokeDasharray="3 2" />
            <text x="276" y="40" fill="var(--color-bad)" fontSize="9" fontFamily="IBM Plex Mono, monospace">x86 Store → SMC Snoop L1I</text>
            <rect x="440" y="38" width="160" height="54" rx="4" fill="var(--color-bg)" stroke="var(--color-good)" />
            <text x="520" y="62" textAnchor="middle" fill="var(--color-good)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Unified L2</text>
            <text x="520" y="78" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">PoU (I + D converge)</text>
            <line x1="180" y1="40" x2="440" y2="58" stroke="var(--color-trace-bl)" />
            <line x1="180" y1="94" x2="440" y2="72" stroke="var(--color-accent)" />
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="L1I vs. L1D silicon specializations"
          headers={["Attribute", "L1I", "L1D"]}
          rows={[
            ["Porting", "1R (32–64 B wide sequential fetch)", "2R1W or 3R1W banked (gather/scatter)"],
            ["Write Support", "Refill-only (no CPU stores)", "Byte-masked stores + MOESI Dirty"],
            ["Error Protection", "Parity (invalidate & refetch)", "SECDED ECC on dirty lines"],
            ["Indexing", "VIPT / PIPT + Branch Target Buffer", "VIPT (Way ≤ Page) + Store Buffer"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify SMC store snoop invalidates both L1I and any decoded µop-cache entries matching the modified line.",
            "Confirm L1I refills update pre-decode bits atomically before releasing the line to Fetch.",
            "Check that an unaligned instruction crossing a 64 B L1I boundary merges cleanly without Fetch stalls.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic30() {
  return (
    <Chapter
      id="t30"
      n={30}
      title="Unified and split cache"
      kicker="L1 bandwidth isolation vs. L2/L3 unified dynamic capacity sharing."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Static partitioning (<code className="font-mono text-[0.88em]">32 KB I + 32 KB D</code>) wastes capacity when a kernel executes a 4-instruction tight loop over 60 KB of array data, or conversely when a giant JIT compiler blows past 32 KB of code with tiny data. Yet unifying L1 forces structural port contention. Thus, architects split L1 for <strong>bandwidth isolation</strong> and unify L2/L3 for <strong>dynamic capacity sharing</strong>.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Dynamic Capacity Allocation in Unified L2/L3.</strong> Because L2 is 10–14 cycles away and accessed only on L1 misses (much lower bandwidth demand than L1), a single 1R/1W banked L2 serves both L1I refills and L1D refills/writebacks without saturating. Under a unified replacement policy (PLRU/SRRIP), a code-heavy database workload can naturally occupy 75% of L2 with instructions, while a dense DGEMM workload occupies 95% of L2 with matrix tiles.
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Thrashing / Interference &amp; Way Partitioning.</strong> In a unified L2/L3, a streaming data array can evict hot instruction lines, causing sudden front-end fetch stalls! Architects prevent this by giving <code className="font-mono text-[0.88em]">I-stream</code> lines a higher insertion priority (<code className="font-mono text-[0.88em]">RRPV=0</code> vs <code className="font-mono text-[0.88em]">RRPV=2</code> for data) or reserving dedicated ways via Quality-of-Service / way-mask partitioning.
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.30 — Effective Capacity Advantage of Unified L2"
          expr="Misses(Unified C) ≤ Misses(Split C/2 + C/2)   when α_I ≠ 0.5"
          note="Dynamic pooling absorbs asymmetric instruction/data footprints."
        />
        <p>
          <strong>Worked Comparison (1 MB L2):</strong> A web server binary has a 700 KB hot code footprint and 200 KB hot request metadata. A static 512 KB I + 512 KB D split suffers continuous L2I capacity misses on 188 KB of hot code while 312 KB of L2D sits idle. A unified 1 MB L2 holds both 700 KB + 200 KB = 900 KB simultaneously with zero capacity thrash!
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Split L1 (Bandwidth) Feeding Unified L2 (Elastic Capacity)">
          <svg viewBox="0 0 640 110" className="h-auto w-full" role="img" aria-label="Split L1 vs Unified L2">
            <rect x="20" y="20" width="260" height="70" rx="4" fill="var(--color-surface-2)" stroke="var(--color-border)" />
            <text x="150" y="42" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Static Split (512K I + 512K D)</text>
            <rect x="34" y="54" width="110" height="24" rx="3" fill="var(--color-bad)" opacity="0.25" stroke="var(--color-bad)" />
            <text x="89" y="70" textAnchor="middle" fill="var(--color-bad)" fontSize="9" fontFamily="IBM Plex Mono, monospace">700K Code Overflows</text>
            <rect x="154" y="54" width="110" height="24" rx="3" fill="var(--color-muted)" opacity="0.2" stroke="var(--color-border)" />
            <text x="209" y="70" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">312K Idle D</text>

            <rect x="340" y="20" width="280" height="70" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="480" y="42" textAnchor="middle" fill="var(--color-good)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Unified 1 MB L2 (Elastic)</text>
            <rect x="354" y="54" width="175" height="24" rx="3" fill="var(--color-trace-bl)" opacity="0.25" stroke="var(--color-trace-bl)" />
            <text x="441" y="70" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">700K Code</text>
            <rect x="533" y="54" width="72" height="24" rx="3" fill="var(--color-accent)" opacity="0.25" stroke="var(--color-accent)" />
            <text x="569" y="70" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">200K D</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Split vs. Unified hierarchy placement"
          headers={["Level", "Choice", "Primary Reason"]}
          rows={[
            ["L1", "Always Split (L1I + L1D)", "Simultaneous Fetch + 2-3× Data ports; zero pre-decode pollution"],
            ["L2", "Unified (with I-priority hint)", "Elastic sharing between large binaries & data working sets"],
            ["L3", "Unified + Shared Slice Mesh", "Maximizes aggregate capacity across cores & threads"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Confirm L2 arbiter prevents bursty L1D writeback streams from starving L1I fetch misses.",
            "Verify replacement policy bias (if enabled) honors I-fetch priority without starving data.",
            "Check that unified L2 back-invalidations target the correct L1I or L1D client via inclusion/snoop vector.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic31() {
  return (
    <Chapter
      id="t31"
      n={31}
      title="Cache controller architecture"
      kicker="Request arbitration FSMs, tag/data pipeline control, hazard/CAM queues, and snoop response logic."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          A cache is not a passive function call—it is a reactive multi-master hardware controller simultaneously juggling CPU loads, store-buffer drains, incoming L2 refill beats, dirty victim writebacks, and external coherence snoops from other cores. If two actors touch the same cache line on overlapping cycles without strict serialization, state corrupts or the pipeline deadlocks.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Core Controller Sub-Blocks:</strong><br />
          1. <strong>Ingress Arbiter:</strong> Selects 1 winner per bank per cycle from External Snoops, LFB Refill Commits, Store Buffer Drains, Demand Loads, and Hardware Prefetches.<br />
          2. <strong>Main Pipe FSM:</strong> Drives Tag/Data SRAM wordlines, collects Tag compare results, updates PLRU, and spawns misses.<br />
          3. <strong>Hazard CAMs (MSHR + WBB + Snoop Queue):</strong> Every new request CAM-compares its line address against active MSHRs and Writeback Buffers. If an inflight hazard matches, the controller either coalesces (secondary miss), forwards (WBB hit), or parks the request in a retry/replay buffer until the hazard retires.
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Snoop-vs-Miss Race Condition (The Classic Coherence Bug).</strong> Suppose Core 0 misses on line <code className="font-mono text-[0.88em]">X</code>, allocates <code className="font-mono text-[0.88em]">MSHR#0</code>, and sends <code className="font-mono text-[0.88em]">ReadShared</code> to the Home Node. While <code className="font-mono text-[0.88em]">ReadShared</code> is in flight, Core 1 writes <code className="font-mono text-[0.88em]">X</code>, and the Home Node sends <code className="font-mono text-[0.88em]">SnpUnique(X)</code> to Core 0! If Core 0’s snoop handler blindly checks Tag RAM (finds nothing) and replies <code className="font-mono text-[0.88em]">SnpResp_I</code>, and <em>then</em> stale <code className="font-mono text-[0.88em]">CompData</code> arrives later, coherence breaks! Solution: Snoops MUST CAM against active MSHRs; either the MSHR buffers the pending snoop until <code className="font-mono text-[0.88em]">CompData</code> arrives (and immediately forwards/downgrades), or the Home Node orders transactions at the Point of Serialization.
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.31 — Controller Queue Sizing (Little’s Law)"
          expr="N_entries ≥ λ_req · T_roundtrip"
          note="Undersized MSHR/WBB/Snoop queues throttle peak bandwidth and risk protocol deadlock if response channels share credits."
        />
        <p>
          <strong>Worked Sizing Check:</strong> An L2 cache receives 0.25 misses/cycle with a 45-cycle L3/DRAM round-trip: N<sub>MSHR</sub> ≥ 0.25 × 45 = 11.25. Architects round up to <strong>16 or 32 MSHRs</strong> (plus 16 WBB entries and 8–16 Snoop slots) to prevent queue-full stalls during burst traffic.
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Cache Controller Block Architecture & Hazard CAMs">
          <svg viewBox="0 0 640 165" className="h-auto w-full" role="img" aria-label="Cache controller architecture">
            <rect x="20" y="20" width="110" height="120" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="75" y="42" textAnchor="middle" fill="var(--color-accent)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Arbiter</text>
            <text x="75" y="64" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">1. Snoop</text>
            <text x="75" y="80" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">2. LFB Fill</text>
            <text x="75" y="96" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">3. Demand</text>
            <text x="75" y="112" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">4. SB Drain</text>
            <text x="75" y="128" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">5. Prefetch</text>

            <line x1="130" y1="80" x2="175" y2="80" stroke="var(--color-fg)" strokeWidth="2" />
            <rect x="175" y="20" width="150" height="60" rx="4" fill="var(--color-bg)" stroke="var(--color-trace-bl)" />
            <text x="250" y="46" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Tag/Data Pipe</text>
            <text x="250" y="64" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">4-stage FSM</text>

            <rect x="175" y="92" width="150" height="48" rx="4" fill="var(--color-bg)" stroke="var(--color-bad)" />
            <text x="250" y="114" textAnchor="middle" fill="var(--color-bad)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Hazard CAM</text>
            <text x="250" y="130" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">PA == MSHR || WBB?</text>

            <line x1="325" y1="50" x2="395" y2="50" stroke="var(--color-good)" strokeWidth="2" />
            <line x1="325" y1="116" x2="395" y2="116" stroke="var(--color-bad)" strokeWidth="2" />
            <rect x="395" y="20" width="220" height="52" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="505" y="50" textAnchor="middle" fill="var(--color-good)" fontSize="10" fontFamily="IBM Plex Mono, monospace">CPU Bypass / Snoop Resp</text>
            <rect x="395" y="90" width="220" height="50" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="505" y="112" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">MSHR / LFB / WBB</text>
            <text x="505" y="128" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">NoC / L2 Interface</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Controller arbitration & hazard designs"
          headers={["Design", "Throughput", "Deadlock Risk", "Verification Complexity"]}
          rows={[
            ["Unified Tag Pipe (CPU + Snoop)", "1 Tag port shared", "Low if Snoop > CPU priority", "Moderate (single hazard point)"],
            ["Dual-Port Tag (CPU + Snoop)", "Zero snoop steal on CPU hits", "Requires store-vs-snoop lock", "High (simultaneous same-set races)"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Formally verify virtual channel separation: Snoop/Response channels must never share credits with Request channels (protocol deadlock).",
            "Test snoop-hits-inflight-MSHR and snoop-hits-WBB race conditions under randomized NoC delays.",
            "Confirm arbiter aging prevents starvation of Store Buffer drains or prefetches.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic32() {
  return (
    <Chapter
      id="t32"
      n={32}
      title="Cache lookup pipeline"
      kicker="2-stage and 3-stage pipelined caches: Address Gen → Tag Read → Tag Compare/Way Select → Data Read."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Even though an L1D hit takes 4 cycles (or L2 takes 14 cycles), the processor cannot sit idle waiting 4 cycles before starting the next load. To sustain 2–3 loads <em>every clock cycle</em>, the cache itself must be sliced into balanced pipeline stages separated by flip-flops—yielding throughput of 1 access/cycle/bank regardless of total latency.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>4-Stage L1D Pipeline Breakdown:</strong><br />
          • <strong>Stage E1 (AGU + Bank Arb):</strong> Compute <code className="font-mono text-[0.88em]">VA = Base + Disp</code>, resolve bank conflicts, launch predecode.<br />
          • <strong>Stage E2 (Array Access):</strong> Fire dTLB CAM + L1D Tag RAM + L1D Data RAM wordlines; sense amps resolve.<br />
          • <strong>Stage E3 (Tag Compare + Way MUX):</strong> Compare physical PFN against Tag RAM across 8 ways; drive 8:1 Data Way-MUX.<br />
          • <strong>Stage E4 (Align + Forward):</strong> Rotate/sign-extend byte slice and drive ALU bypass network.
        </p>
        <p>
          <strong>3-Stage Phased L2 Pipeline:</strong> Stage 1 = Tag Decode &amp; Tag RAM Read; Stage 2 = Tag Compare &amp; Way-Select; Stage 3 = Single-Way Data RAM Read &amp; ECC check.
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Load-Hit-Store Pipeline Bypass Hazard.</strong> Suppose in Stage E1 a load enters the L1D pipe on the exact same cycle a committed store is draining into Data RAM in Stage E3! Without an active pipeline-stage forwarding hazard check (<code className="font-mono text-[0.88em]">pipe_store_bypass</code>), the load in E2 reads stale SRAM data! Every pipelined cache includes stage-by-stage address comparators across E1/E2/E3 to stall or forward from draining store stages.
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.32 — Pipelined Cache Throughput"
          expr="Throughput = N_banks · (1 - P_bank_conflict) · f_clk   accesses/sec"
          note="Latency sets load-use delay; pipeline depth + banking set peak bandwidth."
        />
        <p>
          <strong>Worked 4.5 GHz (222 ps/cycle) Stage Timing Balance:</strong> Splitting an 850 ps total L1D path across 4 stages yields ~212 ps per stage (leaving ~10 ps flop clk-to-Q + setup margin). Trying to force it into 2 stages would cap <code className="font-mono text-[0.88em]">f_max</code> at <code className="font-mono text-[0.88em]">1 / 440 ps = 2.27 GHz</code>!
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="4-Stage Pipelined L1D vs. 3-Stage Phased L2">
          <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Pipelined cache stages">
            {["E1: AGU/Arb", "E2: TLB+SRAM", "E3: XOR+MUX", "E4: Align/Byp"].map((s, i) => (
              <g key={s}>
                <rect x={20 + i * 150} y="20" width="136" height="32" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
                <text x={88 + i * 150} y="40" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">{s}</text>
              </g>
            ))}
            {["S1: Tag Read", "S2: Tag Cmp", "S3: Data Read", "S4: ECC+NoC"].map((s, i) => (
              <g key={s}>
                <rect x={20 + i * 150} y="72" width="136" height="32" rx="4" fill="var(--color-bg)" stroke="var(--color-trace-bl)" />
                <text x={88 + i * 150} y="92" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="10" fontFamily="IBM Plex Mono, monospace">{s}</text>
              </g>
            ))}
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Pipeline depth trade-offs"
          headers={["Depth", "f_max", "Branch/Load Replay Penalty", "Best Fit"]}
          rows={[
            ["2-stage L1D", "Moderate (~2.5 GHz)", "Minimal (2 cyc load-use)", "Low-freq / power-efficient cores"],
            ["4-stage L1D", "High (4–5.5 GHz)", "Moderate (4 cyc load-use)", "Zen 4/5, Golden Cove, Apple P-cores"],
            ["3–4 stage Phased L2", "Matches core clock", "Hidden behind L1", "High-capacity private L2"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify every inter-stage pipeline register holds valid/kill qualifiers for precise exception/branch-mispredict squash.",
            "Check stage-by-stage RAW bypass comparators between inflight E2/E3 drains and incoming E1 loads.",
            "Confirm SRAM sense-amp enable timing fits comfortably inside E2 clock half-cycle/full-cycle budget.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic33() {
  return (
    <Chapter
      id="t33"
      n={33}
      title="CPU pipeline and cache interaction"
      kicker="Load-use latency, speculative instruction issue, load replay queues, and Load/Store Queue (LSQ) coupling."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          An out-of-order CPU renames and dispatches loads and stores out of program order, executes address generation whenever source registers are ready, and cannot wait for slow memory traps before deciding what happens next. Coupling the OoO Issue Queue / Reorder Buffer (ROB) to L1D requires the <strong>Load/Store Queue (LSQ)</strong> and a <strong>Replay Mechanism</strong>.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>LQ + SQ Coupling.</strong> At Dispatch (in program order), every load allocates an entry in the <strong>Load Queue (LQ)</strong> and every store allocates an entry in the <strong>Store Queue (SQ)</strong>, recording its ROB age (<code className="font-mono text-[0.88em]">seq_id</code>) and color. When a load executes out-of-order, its PA searches older entries in the SQ (<code className="font-mono text-[0.88em]">age &lt; load_age</code>) for Store-to-Load Forwarding, while simultaneously probing L1D.
        </p>
        <p>
          <strong>Memory Dependence Prediction &amp; Replay.</strong> Suppose <code className="font-mono text-[0.88em]">LD [rax]</code> executes <em>before</em> an older <code className="font-mono text-[0.88em]">ST [rbx]</code> whose address isn’t computed yet. If <code className="font-mono text-[0.88em]">[rax] == [rbx]</code>, the load read stale data from L1D! When the older store finally computes its address, it CAM-searches younger executed loads in the LQ; on a match (<code className="font-mono text-[0.88em]">RAW violation</code>), the core triggers a <strong>pipeline flush / selective replay</strong> from the offending load! To avoid repeating this flush in loops, a <strong>Store-Set / Memory Dependence Predictor</strong> learns which loads collide with older stores and forces them to wait.
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Snooped Load Ordering Violation (TSO / Acquire-Release).</strong> Even if two loads <code className="font-mono text-[0.88em]">LD1</code> and <code className="font-mono text-[0.88em]">LD2</code> hit in L1D out-of-order (<code className="font-mono text-[0.88em]">LD2</code> executes before <code className="font-mono text-[0.88em]">LD1</code>), if another core invalidates <code className="font-mono text-[0.88em]">LD2</code>’s line <em>before</em> <code className="font-mono text-[0.88em]">LD1</code> executes, <code className="font-mono text-[0.88em]">LD2</code> observed a newer value than <code className="font-mono text-[0.88em]">LD1</code>—violating x86 TSO! Therefore, external snoops MUST also CAM against completed-but-uncommitted entries in the LQ and trigger a replay if an invalidated line was speculatively read out-of-order!
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.33 — Memory Ordering Flush Penalty"
          expr="CPI_loss = P_RAW_mispred · T_flush_recovery + P_snoop_LQ_hit · T_flush_recovery"
          note="A good Store-Set predictor keeps P_RAW_mispred below 0.1% of loads."
        />
        <p>
          <strong>Worked Example (72-entry LQ, 56-entry SQ, 400-entry ROB):</strong> On every store AGU, hardware compares a 40-bit PA against all younger completed loads in the 72-entry LQ. That requires a 72-entry age-masked CAM! Splitting the LQ by age or hashing by low PA bits cuts CAM power by ~4× while preserving exact memory-ordering checks.
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Out-of-Order LSQ Speculative Disambiguation & Replay">
          <svg viewBox="0 0 640 135" className="h-auto w-full" role="img" aria-label="LSQ speculative load disambiguation">
            <rect x="20" y="22" width="170" height="84" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="105" y="44" textAnchor="middle" fill="var(--color-accent)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Store Queue (SQ)</text>
            <text x="105" y="64" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Older ST [rbx=?]</text>
            <text x="105" y="82" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">CAMs younger LQ on AGU</text>

            <rect x="235" y="22" width="170" height="84" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
            <text x="320" y="44" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Load Queue (LQ)</text>
            <text x="320" y="64" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Younger LD [rax] ran early</text>
            <text x="320" y="82" textAnchor="middle" fill="var(--color-bad)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Match? → Replay Flush!</text>

            <rect x="450" y="22" width="170" height="84" rx="4" fill="var(--color-bg)" stroke="var(--color-good)" />
            <text x="535" y="44" textAnchor="middle" fill="var(--color-good)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Store-Set Predictor</text>
            <text x="535" y="64" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Learns colliding PC pair</text>
            <text x="535" y="82" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Delays LD until ST ready</text>

            <line x1="190" y1="64" x2="235" y2="64" stroke="var(--color-bad)" strokeWidth="2" />
            <line x1="405" y1="64" x2="450" y2="64" stroke="var(--color-good)" strokeWidth="1.8" strokeDasharray="3 2" />
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Memory disambiguation designs"
          headers={["Policy", "Speculative Speed", "Flush Risk", "Silicon"]}
          rows={[
            ["Conservative (wait for all older ST addrs)", "Slow (false stalls)", "Zero", "Simple in-order / early OoO"],
            ["Blind Speculation", "Fast if no aliasing", "High nuke rate on stack spills", "Legacy cores"],
            ["Store-Set / Hybrid Predictor", "Near-oracle IPC", "Minimal (<0.1% nukes)", "Zen, Golden Cove, Apple M-series"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Confirm Store-Queue CAM masks out stores *younger* than the probing load using ROB wrap-bit age comparison.",
            "Verify external coherence snoops invalidate/replay uncommitted completed loads in the LQ under TSO.",
            "Check that replay queues never livelock when two mutually dependent loads keep waking and replaying.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic34() {
  return (
    <Chapter
      id="t34"
      n={34}
      title="Cache stalls and pipeline hazards"
      kicker="SRAM port structural hazards, bank conflicts, and RAW/WAR memory disambiguation stalls."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          An execution engine with 3 AGUs can launch three memory instructions every cycle, yet L1D only has finite SRAM ports, banks, MSHRs, and Store Buffer drain slots. Whenever hardware demand exceeds physical macro resources—or an unresolved address dependency blocks speculation—the pipeline stalls or replays.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Three Primary Structural &amp; Data Hazards:</strong><br />
          1. <strong>Port Structural Hazard:</strong> Two loads + one LFB refill commit + one snoop probe all need Tag/Data RAM on Cycle T. Arbiter rejects the lowest-priority demand load into the Replay Queue.<br />
          2. <strong>Bank Conflict:</strong> In an 8-bank interleaved L1D (<code className="font-mono text-[0.88em]">PA[5:3]</code>), two loads accessing <code className="font-mono text-[0.88em]">0x1000</code> and <code className="font-mono text-[0.88em]">0x1040</code> both map to Bank 0 (<code className="font-mono text-[0.88em]">PA[5:3] = 3'b000</code>). Only one wins Bank 0 on Cycle T; the loser stalls 1 cycle.<br />
          3. <strong>4K Aliasing False-Positive Hazard (Intel/x86 classic):</strong> To begin Store-Queue forwarding checks before the TLB finishes translating upper physical bits, hardware often checks only <code className="font-mono text-[0.88em]">VA[11:0]</code> (the 12-bit page offset)! If an older store writes <code className="font-mono text-[0.88em]">0x1000</code> and a younger load reads <code className="font-mono text-[0.88em]">0x2000</code>, <code className="font-mono text-[0.88em]">VA[11:0]</code> matches (<code className="font-mono text-[0.88em]">0x000 == 0x000</code>)! Hardware falsely stalls the load thinking it depends on the store until physical bits resolve—creating a notorious 4–5 cycle performance cliff known as the <strong>4K Aliasing Penalty</strong>!
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>WAR (Write-After-Read) and WAW Hazards.</strong> In caches, register renaming does not eliminate memory address aliases, yet SQ separation protects against WAR/WAW: younger stores never write into L1D until ROB commit (retirement), strictly <em>after</em> all older loads have completed reading. Thus WAR/WAW never corrupt L1D—only RAW (older store → younger load) needs forwarding and replay!
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.34 — Two-Load Bank Conflict Probability (Uniform Random)"
          expr="P_conflict = 1 / N_banks   (for 2 simultaneous loads)"
          note="With N_banks = 8, two random loads collide 12.5% of cycles; stride-64B loads collide 100% unless bank-hashed!"
        />
        <p>
          <strong>Worked 4K Aliasing Stall:</strong> Two buffers <code className="font-mono text-[0.88em]">src</code> and <code className="font-mono text-[0.88em]">dst</code> allocated 4096 bytes apart (<code className="font-mono text-[0.88em]">0x7000_0000</code> and <code className="font-mono text-[0.88em]">0x7000_1000</code>) execute <code className="font-mono text-[0.88em]">ST [dst+i]; LD [src+i]</code> in a <code className="font-mono text-[0.88em]">memcpy</code> loop. Every iteration trips the 12-bit SQ partial-address match, adding ~5 stall cycles per 8-byte copy—slashing throughput by 3× unless software or partial-tag checks (e.g. <code className="font-mono text-[0.88em]">VA[15:0]</code> or predicted PFN) disambiguate them!
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Bank Conflict vs. 4K Partial-Address Aliasing Stall">
          <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Cache bank conflicts and 4K aliasing">
            <rect x="20" y="20" width="280" height="80" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
            <text x="160" y="42" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="10" fontFamily="IBM Plex Mono, monospace">8-Bank Collision (PA[5:3] == 0)</text>
            <text x="160" y="64" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">LD0 (0x1000) + LD1 (0x1040) → Bank 0</text>
            <text x="160" y="82" textAnchor="middle" fill="var(--color-bad)" fontSize="9" fontFamily="IBM Plex Mono, monospace">LD1 loses arbiter → +1 cycle replay</text>

            <rect x="340" y="20" width="280" height="80" rx="4" fill="var(--color-surface-2)" stroke="var(--color-bad)" />
            <text x="480" y="42" textAnchor="middle" fill="var(--color-bad)" fontSize="10" fontFamily="IBM Plex Mono, monospace">4K Aliasing (VA[11:0] == 0x000)</text>
            <text x="480" y="64" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">ST 0x7000_1000 vs LD 0x7000_0000</text>
            <text x="480" y="82" textAnchor="middle" fill="var(--color-bad)" fontSize="9" fontFamily="IBM Plex Mono, monospace">False RAW match → +4-5 cyc stall</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Mitigating L1D hazards"
          headers={["Hazard", "Hardware Mitigation", "Cost", "Example"]}
          rows={[
            ["Port Conflict", "Dedicated refill/snoop cycle steal + WBB", "Low", "All OoO L1Ds"],
            ["Bank Conflict", "16–32 banks or dual-port 8T macros", "+Wire/area overhead", "Apple M-series / Zen 5 dual-port/banked"],
            ["4K Aliasing", "Compare VA[15:0] or hashed VA bits before TLB", "Extra 4b CAM wires", "Intel Sunny Cove+ / AMD Zen 3+"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify bank-conflict replay preserves age priority so older loads win Bank 0 over younger loads.",
            "Confirm Store-Queue partial-address checks never falsely *forward* data on a 4K alias (only stall until full PA resolves!).",
            "Check stride-64B / stride-4KB microbenchmarks in RTL perf regressions to measure banking efficiency.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic35() {
  return (
    <Chapter
      id="t35"
      n={35}
      title="Fill buffers and write buffers"
      kicker="Line Fill Buffers (LFB), Write Combining Buffers, and store-to-load forwarding byte-mask matching."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Committed stores cannot write straight into L1D on the exact cycle they retire if an L1D port is busy serving loads—nor can speculative stores touch L1D before ROB commit. Meanwhile, loads issued shortly after a store <em>must</em> see that store’s newest bytes immediately, even if the line hasn’t reached L1D yet (or missed L1D altogether!).
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Store Buffer (SB) Byte-Mask Forwarding.</strong> Each SB entry stores <code className="font-mono text-[0.88em]">&lbrace;PA, byte_mask[7:0], data[63:0], committed&rbrace;</code>. When a load executes, its PA and <code className="font-mono text-[0.88em]">load_byte_mask</code> CAM-search every older valid entry in the SB. Crucially, if multiple older stores wrote overlapping bytes (e.g., <code className="font-mono text-[0.88em]">ST1</code> wrote bytes <code className="font-mono text-[0.88em]">0..3</code> and younger <code className="font-mono text-[0.88em]">ST2</code> wrote byte <code className="font-mono text-[0.88em]">1</code>), hardware uses a <strong>youngest-older-store priority picker per byte</strong>—or stalls if the load’s byte mask isn’t a strict subset of a single matching SB entry (partial store-forwarding failure, costing 10–15 cycles to drain!).
        </p>
        <p>
          <strong>Write Combining (WC) Buffers.</strong> For Non-Temporal stores or <code className="font-mono text-[0.88em]">WC</code> MMIO regions (GPU framebuffers), hardware holds 4–8 full 64-byte buffers that accumulate scattered 4-byte/8-byte writes into one single 64 B burst before flushing over PCIe/NoC.
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Store-to-Load Forwarding Failure (Size/Alignment Mismatch).</strong> Suppose code writes two 32-bit stores (<code className="font-mono text-[0.88em]">ST.W 0x100</code> and <code className="font-mono text-[0.88em]">ST.W 0x104</code>) and immediately executes one 64-bit load (<code className="font-mono text-[0.88em]">LD.D 0x100</code>). Most Store Buffers only forward when a <em>single</em> older store covers all bytes of the load! Because neither 32-bit store alone covers all 8 bytes, hardware cannot forward from a single SB entry—it must stall the load until both stores commit and drain into L1D!
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.35 — Exact Forwarding Eligibility Condition"
          expr="CanForward = (PA_load_word == PA_store_word) && ((Mask_load & ~Mask_store) == 0)"
          note="The store’s valid byte mask must be a superset of the load’s requested byte mask."
        />
        <p>
          <strong>Worked Example:</strong><br />
          • Older Store: <code className="font-mono text-[0.88em]">ST.Q 0x2000</code> (<code className="font-mono text-[0.88em]">Mask_store = 8'b1111_1111</code>, <code className="font-mono text-[0.88em]">Data = 0x11223344_55667788</code>).<br />
          • Younger Load: <code className="font-mono text-[0.88em]">LD.W 0x2004</code> (<code className="font-mono text-[0.88em]">Mask_load = 8'b1111_0000</code>).<br />
          • Check: <code className="font-mono text-[0.88em]">Mask_load &amp; ~Mask_store = 8'b1111_0000 &amp; 8'b0000_0000 = 0</code> → <strong>Forwarding succeeds!</strong> Load receives <code className="font-mono text-[0.88em]">0x11223344</code> directly from SB in 0 extra cycles, even if <code className="font-mono text-[0.88em]">0x2000</code> missed in L1D!
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <p>
          Step through the <strong>Non-Blocking Cache, MSHR &amp; Store-Buffer Lab</strong> below to observe primary miss allocation, hit-under-miss, secondary miss coalescing, and byte-masked Store-to-Load Forwarding live!
        </p>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Store-to-load forwarding implementations"
          headers={["Forwarding Capability", "CAM / Mux Area", "Performance", "Core Examples"]}
          rows={[
            ["Single-Entry Exact Superset", "Moderate", "Fast on matched size/align; stalls on split", "Most x86 / ARM cores"],
            ["Per-Byte Age-Ordered Merge", "High (byte-level priority mux)", "Handles multi-store byte assembly seamlessly", "Apple M-series / latest Zen"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify byte-mask subset check rejects unaligned cross-entry loads cleanly to stall-and-drain.",
            "Confirm WC buffers flush unconditionally on `SFENCE`, `MFENCE`, UC accesses, and interrupts.",
            "Check that Store Buffer drain strictly preserves TSO program order unless coalescing WB memory.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic36() {
  return (
    <Chapter
      id="t36"
      n={36}
      title="Cache banking and multiport access"
      kicker="True multi-ported SRAM vs. multi-banked interleaving vs. double-pumping, and modulo-bank mapping."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Modern superscalar CPUs issue 2–3 loads and 1–2 stores per cycle. Building a true 3R1W multi-ported 6T/10T SRAM cell doubles bitcell area (~2× wire tracks, 4× capacitance per node), blowing up L1D physical dimensions and stretching wordlines until latency rises! Architects need multi-access bandwidth at near-1R1W single-port area.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Three Silicon Multiport Strategies:</strong><br />
          1. <strong>True Multi-Ported Cells (8T/10T):</strong> Adds extra access transistors and wordlines/bitlines to every bitcell. Used in register files and tiny 16 KB L1s, rarely for 48 KB+ L1D.<br />
          2. <strong>Multi-Banked Interleaving (Most Common):</strong> Split a 32 KB L1D into 8 independent single-port 4 KB banks interleaved on word bits <code className="font-mono text-[0.88em]">PA[5:3]</code> (every 8 bytes steps to the next bank!). As long as two simultaneous loads hit different 8-byte banks, both run at 100% speed with 6T single-port area.<br />
          3. <strong>Double-Pumping (2× Clock):</strong> Run a single-port SRAM array at 2× the core clock frequency (e.g., array runs at 8 GHz inside a 4 GHz core, serving two reads back-to-back per core cycle). Burns huge clock-tree power and hits hard physical f<sub>max</sub> walls above ~3 GHz.
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Banking vs. Line Replication (Dual-Copy L1D).</strong> Classic Intel Sandy Bridge/Haswell and early Zen banked L1D; AMD Zen 2/3/4 used 8-bank or dual-ported banks, while older Alpha 21264 literally duplicated the entire 64 KB L1D into two identical 1R1W copies (writes hit both copies; reads split 1 per copy) to deliver conflict-free 2R throughput!
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.36 — Multi-Bank Conflict Rate for K Simultaneous Requests"
          expr="E[Success] = B · (1 - (1 - 1/B)^K)"
          note="For K=3 requests across B=16 banks: 16 · (1 - (15/16)^3) = 2.82 ops/cycle (94% efficiency) at 1R1W cell area!"
        />
        <p>
          <strong>Worked Silicon Area Check (48 KB L1D):</strong><br />
          • True 2R1W 10T SRAM: ~1.85× cell area → macro occupies ~89 KB-equivalent area.<br />
          • 16-bank 1R1W 6T SRAM: ~1.18× area (periphery/routing overhead) → saves ~36% L1D core area while delivering 2.8+ ops/cycle average throughput.
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="8-Bank Interleaved L1D Crossbar (PA[5:3])">
          <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Multi-bank interleaved cache">
            <rect x="20" y="20" width="90" height="34" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="65" y="41" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Load Port 0</text>
            <rect x="20" y="66" width="90" height="34" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
            <text x="65" y="87" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Load Port 1</text>

            <rect x="145" y="20" width="90" height="80" rx="4" fill="var(--color-bg)" stroke="var(--color-border)" />
            <text x="190" y="56" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">PA[5:3]</text>
            <text x="190" y="72" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Crossbar</text>

            {Array.from({ length: 8 }, (_, b) => (
              <g key={b}>
                <rect x={270 + b * 44} y="24" width="38" height="72" rx="3" fill={b === 1 ? "var(--color-accent)" : b === 5 ? "var(--color-trace-bl)" : "var(--color-surface-2)"} opacity={b === 1 || b === 5 ? 0.3 : 1} stroke="var(--color-border)" />
                <text x={289 + b * 44} y="64" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">B{b}</text>
              </g>
            ))}
          </svg>
        </DiagramFrame>
        <DiagramFrame title="Stride-8B Parallel Dual Issue vs. Stride-64B Gather Bank-1 Collision Replay">
          <svg viewBox="0 0 640 105" className="h-auto w-full" role="img" aria-label="Stride-64B bank conflict stall">
            <rect x="20" y="16" width="290" height="72" rx="5" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="165" y="36" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Distinct Banks (0x1008 → B1, 0x1028 → B5)</text>
            <text x="165" y="56" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Cycle N: Port 0 + Port 1 retire 2 loads</text>
            <text x="165" y="74" textAnchor="middle" fill="var(--color-good)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">2.0 Loads / Cycle Peak Bandwidth</text>

            <rect x="330" y="16" width="290" height="72" rx="5" fill="var(--color-surface-2)" stroke="var(--color-bad)" />
            <text x="475" y="36" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Stride-64B Gather (0x1008 &amp; 0x1048 → B1)</text>
            <text x="475" y="56" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Cycle N: LD0 wins B1 · LD1 loses → Replay!</text>
            <text x="475" y="74" textAnchor="middle" fill="var(--color-bad)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Halves throughput to 1.0 Load / Cycle</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Multiporting methods"
          headers={["Approach", "Area", "Bank Conflicts?", "Clock / Power"]}
          rows={[
            ["True 8T/10T Multiport", "1.7–2.2×", "Zero", "High bitline C"],
            ["8–16 Bank 6T Interleave", "1.15–1.25×", "Rare (unless stride-64B)", "Lowest power per access"],
            ["Double-Pumping", "1.05×", "Zero (up to 2 ops)", "Brutal 2× clock power & f_max cap"],
            ["Array Duplication", "2.0×", "Zero read conflicts", "2× write power"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify crossbar arbiter grants deterministic priority (e.g., older ROB seq_id) when two ports collide on the same bank.",
            "Confirm wide vector loads (e.g., 512-bit AVX-512) lock all 8 banks atomically without partial-bank tearing.",
            "Test stride-64B and stride-8B loops in RTL simulation to measure bank-conflict stall percentages.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic37() {
  return (
    <Chapter
      id="t37"
      n={37}
      title="Cache arbitration"
      kicker="Strict priority arbiters: Snoop requests > Demand loads > Store buffer drains > Hardware prefetches, and starvation prevention."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          In any given cycle, five internal clients compete for the single Tag/Data port of a cache bank: an incoming coherence snoop, a returning L2 refill beat, a critical CPU demand load, a Store Buffer drain, and a speculative hardware prefetch. Choosing the wrong winner can either stall the OoO execution engine or deadlock the entire system-wide coherence fabric.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Canonical Priority Ladder (Highest → Lowest):</strong><br />
          1. <strong>External Snoops / Back-Invalidations:</strong> MUST win first! Snoops consume shared NoC credits; blocking snoops backs up the Home Node and causes system-wide coherence deadlock.<br />
          2. <strong>Refill / LFB Commits:</strong> Frees precious MSHRs and retires blocked loads.<br />
          3. <strong>Demand CPU Loads:</strong> Directly on the OoO critical path.<br />
          4. <strong>Store Buffer Drains:</strong> Urgent only when SB hits high-watermark (<code className="font-mono text-[0.88em]">≥75% full</code>).<br />
          5. <strong>Hardware Prefetches:</strong> Lowest priority—never allowed to delay a demand load.
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Starvation Inversion &amp; High-Watermark Boosting.</strong> If a tight vector loop keeps issuing 2 demand loads every cycle (<code className="font-mono text-[0.88em]">Priority 3</code>), Store Buffer drains (<code className="font-mono text-[0.88em]">Priority 4</code>) could starve indefinitely! Once the Store Buffer fills up, the entire core stalls at Dispatch! Thus, arbiters include an <strong>aging / high-watermark override</strong>: when SB occupancy crosses e.g. 80%, SB drains dynamically jump <em>above</em> Demand Loads (<code className="font-mono text-[0.88em]">Priority 2.5</code>) until SB drains back down to 50%.
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.37 — Starvation-Free Priority Escalation"
          expr="Prio_effective(client) = Prio_base(client) + (Occ ≥ HighWater ? Boost : 0)"
          note="Dynamic priority promotion prevents fixed-priority starvation under 100% load-port saturation."
        />
        <p>
          <strong>Worked Example:</strong> Assume a 32-entry Store Buffer drains 1 entry/cycle when idle, and a streaming loop generates 1 store + 2 loads/cycle on a 2-port L1D. Without high-watermark boosting, loads win both ports every cycle → SB hits 32/32 in 32 cycles and freezes Dispatch. With a boost threshold at 24 entries (drain 4 entries per burst), Dispatch never stalls!
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Cache Bank Priority Arbiter with High-Watermark Boost">
          <svg viewBox="0 0 640 130" className="h-auto w-full" role="img" aria-label="Cache arbiter priority">
            {[
              ["1. Snoops", "var(--color-bad)", 20],
              ["2. LFB Fill", "var(--color-good)", 140],
              ["3. Demand LD", "var(--color-accent)", 260],
              ["4. SB Drain*", "var(--color-trace-bl)", 380],
              ["5. Prefetch", "var(--color-muted)", 500],
            ].map(([lbl, col, x]) => (
              <g key={String(lbl)}>
                <rect x={Number(x)} y="30" width="110" height="44" rx="4" fill="var(--color-surface-2)" stroke={String(col)} />
                <text x={Number(x) + 55} y="56" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">{lbl}</text>
              </g>
            ))}
            <path d="M435 74 V98 H315 V74" fill="none" stroke="var(--color-bad)" strokeWidth="1.6" strokeDasharray="3 2" />
            <text x="375" y="112" textAnchor="middle" fill="var(--color-bad)" fontSize="9" fontFamily="IBM Plex Mono, monospace">*Boosts above Demand LD when SB ≥ 75% full</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Arbiter design choices"
          headers={["Arbiter Type", "Latency", "Starvation Safe?", "Usage"]}
          rows={[
            ["Strict Fixed Priority", "1 gate level", "No (starves SB/Prefetch)", "Only with watermark overrides"],
            ["Priority + Watermark Boost", "2 gate levels", "Yes", "Production L1D / L2 controllers"],
            ["Round-Robin", "Fair", "Hurts demand load latency!", "Never on demand L1 path"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Prove Snoops always clear within bounded cycles even under 100% sustained CPU load/store saturation.",
            "Verify SB high-watermark escalation triggers before Dispatch stalls.",
            "Confirm Prefetch requests drop gracefully (not stall-backed) if MSHRs exceed 75% occupancy.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic38() {
  return (
    <Chapter
      id="t38"
      n={38}
      title="Cache prefetching – hardware and software"
      kicker="Next-line, stride, stream buffers, spatial/temporal correlation prefetchers, PREFETCH instructions, and accuracy/timeliness/pollution."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Even with 16 MSHRs, a loop stepping sequentially through a 100 MB array still suffers a 160-cycle DRAM cold-miss stall on every first touch of a 64 B line unless hardware predicts the future address <em>160 cycles before the CPU asks for it</em>.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Hardware Prefetcher Ladder:</strong><br />
          • <strong>Next-Line Prefetcher:</strong> On accessing line <code className="font-mono text-[0.88em]">A</code>, speculatively prefetch <code className="font-mono text-[0.88em]">A + 1</code>. Cheap, great for L1I sequential code, dangerous on random pointers.<br />
          • <strong>IP-Indexed Stride Prefetcher (RPT):</strong> Tracks <code className="font-mono text-[0.88em]">[PC → LastAddr, Stride, Confidence(2b)]</code>. When <code className="font-mono text-[0.88em]">PC</code> visits <code className="font-mono text-[0.88em]">A</code>, <code className="font-mono text-[0.88em]">A+Δ</code>, <code className="font-mono text-[0.88em]">A+2Δ</code> twice, confidence saturates and it prefetches <code className="font-mono text-[0.88em]">A + k·Δ</code> (handling 2D matrix column strides!).<br />
          • <strong>Stream Buffer (L2):</strong> Detects monotonic ascending/descending sequences across a 4 KB page and streams lines ahead at tunable prefetch degree (d=4..16) into L2/L1.<br />
          • <strong>Spatial / Temporal Correlation (SMS / Bingo / BOP):</strong> Records bitmasks of touched offsets inside a 2 KB spatial region, or pointer-chase replay histories in DRAM metadata, to prefetch irregular graph/pointer patterns.
        </p>
        <p>
          <strong>Software Prefetch (<code className="font-mono text-[0.88em]">PREFETCHT0/T1/NTA</code> / <code className="font-mono text-[0.88em]">PRFM</code>).</strong> Compiler-inserted non-faulting hint loads. Because they sit in the instruction stream, they consume decode/issue slots and often misfire if loop timing shifts across CPU microarchitectures.
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Three Axes of Prefetch Quality &amp; Page-Boundary Traps.</strong><br />
          1. <strong>Accuracy:</strong> <code className="font-mono text-[0.88em]">% of prefetched lines actually used</code>. Low accuracy wastes DRAM bandwidth and causes <strong>Cache Pollution</strong> (evicting useful lines!).<br />
          2. <strong>Timeliness:</strong> Arriving too late = still stalls; arriving too early = gets evicted before use.<br />
          3. <strong>Page-Boundary Stop:</strong> A hardware prefetcher running on Physical Addresses MUST stop at 4 KB page boundaries (<code className="font-mono text-[0.88em]">addr[11:0]</code> wrap)! Physically contiguous <code className="font-mono text-[0.88em]">PFN+1</code> does <em>not</em> belong to the same virtual array—crossing a page boundary without consulting the dTLB leaks speculative access into arbitrary OS/kernel memory or MMIO space!
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.38 — Required Prefetch Lookahead Distance"
          expr="Distance_lines ≥ ceil(T_mem / T_loop_iter)"
          note="If DRAM takes 180 cycles and each loop iteration consumes 1 line every 15 cycles, you must prefetch at least 12 lines ahead."
        />
        <p>
          <strong>Worked Bandwidth vs. Pollution Check:</strong> On a memory-saturated 8-core server where DRAM bandwidth is 95% utilized, an aggressive prefetcher with 50% accuracy doubles DRAM requests and <em>increases</em> queuing latency for demand loads—making the chip slower! Modern cores use <strong>Feedback-Directed Prefetching (FDP)</strong> to throttle prefetch degree down from <code className="font-mono text-[0.88em]">d=8</code> to <code className="font-mono text-[0.88em]">d=1</code> whenever accuracy drops or DRAM controller queue depth spikes.
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="IP-Indexed Stride Prefetcher (RPT) & 4 KB Page Guard">
          <svg viewBox="0 0 640 125" className="h-auto w-full" role="img" aria-label="Stride prefetcher pipeline">
            <rect x="20" y="24" width="140" height="68" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="90" y="46" textAnchor="middle" fill="var(--color-accent)" fontSize="10" fontFamily="IBM Plex Mono, monospace">RPT Table [PC]</text>
            <text x="90" y="64" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">LastVA | Δ | Conf</text>
            <text x="90" y="80" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Δ = VA - LastVA</text>
            <line x1="160" y1="58" x2="215" y2="58" stroke="var(--color-good)" strokeWidth="2" />
            <rect x="215" y="24" width="190" height="68" rx="4" fill="var(--color-bg)" stroke="var(--color-good)" />
            <text x="310" y="48" textAnchor="middle" fill="var(--color-good)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Conf == 3 → Emit VA+k·Δ</text>
            <text x="310" y="66" textAnchor="middle" fill="var(--color-bad)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Guard: Stop at 4KB Page Edge!</text>
            <line x1="405" y1="58" x2="460" y2="58" stroke="var(--color-trace-bl)" strokeWidth="2" />
            <rect x="460" y="24" width="160" height="68" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
            <text x="540" y="48" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">L1/L2 Prefetch Q</text>
            <text x="540" y="66" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Drop if MSHR &gt; 75%</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Prefetcher family comparison"
          headers={["Prefetcher", "Patterns Caught", "Accuracy", "Where Placed"]}
          rows={[
            ["Next-Line", "Sequential +1", "Medium", "L1I / L1D (throttled)"],
            ["IP Stride (RPT)", "Fixed ±Δ array strides", "High (90%+)", "L1D"],
            ["Stream Buffer", "Multi-page linear streams", "High", "L2"],
            ["Spatial / Temporal (SMS/BOP)", "Struct offsets / pointer graphs", "Medium (needs throttling)", "L2 / L3"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify physical-address prefetchers strictly halt at 4 KB page boundaries (no cross-page PA speculation without TLB).",
            "Confirm prefetches never raise page faults, alignment traps, or machine checks.",
            "Check that prefetch insertions drop silently if target line already exists in L1/L2/MSHR/WBB.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic39() {
  return (
    <Chapter
      id="t39"
      n={39}
      title="Cacheable and non-cacheable memory"
      kicker="MMIO, Device-nGnRnE, Write-Combining (WC), WT, WB; x86 MTRR/PAT and ARM MAIR attributes."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Reading a NIC doorbell register or a UART status FIFO twice in a row MUST touch the actual hardware pins twice—caching it in L1D would freeze the driver in an infinite loop reading stale SRAM! Conversely, writing pixels to a PCIe GPU VRAM BAR needs high-throughput bursting without triggering speculative reads. Memory attributes bind every physical page to hardware caching and ordering rules.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Core Memory Types:</strong><br />
          • <strong>Write-Back (WB):</strong> Full caching, speculative reads, store-buffer coalescing, out-of-order execution.<br />
          • <strong>Write-Through (WT):</strong> Cached reads, synchronous/buffered write propagation to memory.<br />
          • <strong>Write-Combining (WC / ARM Normal-NC):</strong> Non-cacheable, no speculative reads, stores merge in 64 B WC buffers and drain out-of-order.<br />
          • <strong>Uncacheable / Device (<code className="font-mono text-[0.88em]">UC</code> on x86, <code className="font-mono text-[0.88em]">Device-nGnRnE</code> on ARM):</strong> Strictly non-cacheable, non-speculative (wait until ROB head commit before hitting bus!), non-gathering (two 32-bit writes stay two 32-bit bus beats), non-reordering, no early write acknowledgement (<code className="font-mono text-[0.88em]">nE</code>).
        </p>
        <p>
          <strong>x86 MTRR/PAT &amp; ARM MAIR Lookup.</strong> On every TLB translation, the PTE indexes either x86’s 8-entry <strong>PAT</strong> MSR (combined with legacy range-based <strong>MTRRs</strong>) or ARM’s 8-byte <strong>MAIR_ELx</strong> register (<code className="font-mono text-[0.88em]">AttrIndx[2:0]</code>). The resulting 3-bit memory type travels alongside the PA down the Load/Store pipeline!
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Memory Type Aliasing (The Deadly OS Bug).</strong> If two virtual mappings in page tables map the <em>exact same physical frame</em>—one marked <code className="font-mono text-[0.88em]">WB</code> and one marked <code className="font-mono text-[0.88em]">UC</code>—the CPU may speculatively pull that PA into L1D through the <code className="font-mono text-[0.88em]">WB</code> alias, causing subsequent <code className="font-mono text-[0.88em]">UC</code> accesses to read stale cache data or crash the coherence fabric! Hardware architectures forbid mismatched cacheability synonyms; OS kernels (<code className="font-mono text-[0.88em]">ioremap_wc</code> vs <code className="font-mono text-[0.88em]">kmap</code>) must flush and match attributes.
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.39 — x86 Effective Memory Type Resolution"
          expr="MemType = Resolve(MTRR(PA), PAT(PTE.PAT, PTE.PCD, PTE.PWT))"
          note="When MTRR and PAT disagree, strict UC overrides WB to protect hardware MMIO windows."
        />
        <p>
          <strong>Worked MMIO Latency Reality:</strong> Because <code className="font-mono text-[0.88em]">UC / Device-nGnRnE</code> loads cannot execute speculatively before ROB commit (reading an MMIO status register can have destructive hardware side effects like clearing an interrupt!), a single <code className="font-mono text-[0.88em]">UC</code> read stalls the entire ROB head for the full PCIe/APB round-trip (~300–1,000 cycles) with MLP = 1.
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Memory Attribute Enforcement Across the LSQ & Cache Pipe">
          <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Memory type routing">
            <rect x="20" y="24" width="130" height="68" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="85" y="50" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">dTLB + PAT/MAIR</text>
            <text x="85" y="68" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Outputs MemType</text>

            <line x1="150" y1="38" x2="230" y2="32" stroke="var(--color-good)" strokeWidth="1.8" />
            <rect x="230" y="16" width="380" height="26" rx="3" fill="var(--color-bg)" stroke="var(--color-good)" />
            <text x="420" y="33" textAnchor="middle" fill="var(--color-good)" fontSize="9" fontFamily="IBM Plex Mono, monospace">WB: Speculative L1D Lookup + OoO + Store Buffer</text>

            <line x1="150" y1="58" x2="230" y2="58" stroke="var(--color-trace-bl)" strokeWidth="1.8" />
            <rect x="230" y="46" width="380" height="26" rx="3" fill="var(--color-bg)" stroke="var(--color-trace-bl)" />
            <text x="420" y="63" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="9" fontFamily="IBM Plex Mono, monospace">WC: Bypass L1D → Coalesce in 64B WC Buffer</text>

            <line x1="150" y1="78" x2="230" y2="88" stroke="var(--color-bad)" strokeWidth="1.8" />
            <rect x="230" y="76" width="380" height="26" rx="3" fill="var(--color-bg)" stroke="var(--color-bad)" />
            <text x="420" y="93" textAnchor="middle" fill="var(--color-bad)" fontSize="9" fontFamily="IBM Plex Mono, monospace">UC / nGnRnE: Wait ROB Head → Strict Serial Bus Read/Write</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="x86 & ARM memory attribute summary"
          headers={["Type", "Speculative?", "Cached?", "Store Gathering?", "Use Case"]}
          rows={[
            ["WB (Normal WB)", "Yes", "Yes", "Yes", "System RAM (code, stack, heap)"],
            ["WC (Normal NC)", "No (reads)", "No", "Yes (64 B burst)", "GPU framebuffers, ring buffers"],
            ["UC (Device-nGnRnE)", "NEVER", "No", "NEVER", "PCIe / SoC control registers"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify `UC / Device` loads NEVER execute speculatively before reaching the ROB head (non-speculative).",
            "Confirm hardware prefetchers and speculative table walks drop/suppress accesses hitting `UC` MTRRs/regions.",
            "Check that `WC` buffers drain cleanly on any `SFENCE`, `MFENCE`, or `UC` access.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic40() {
  return (
    <Chapter
      id="t40"
      n={40}
      title="Cache parity and SECDED ECC"
      kicker="Tag parity, Hsiao SECDED codes on dirty data, read-modify-write sub-word ECC, and background scrubbing."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          High-energy cosmic neutrons and alpha particles from solder bumps flip SRAM cross-coupled nodes at measurable FIT (Failures In Time) rates—roughly 10<sup>2</sup>–10<sup>3</sup> FIT/Mb at sea level. In a server with 256 MB of on-die L2/L3 SRAM, a bit flips somewhere every few days! Without error detection and correction, silent data corruption (SDC) wrecks databases and kernel pointers.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Parity vs. Hsiao SECDED.</strong> Clean arrays (L1I, clean Tags) often use <strong>1-bit Even/Odd Parity</strong>: 1 extra bit detects any 1-bit flip; on error, hardware invalidates the line and refetches from L2. Dirty arrays (Write-Back L1D/L2/L3) cannot simply refetch—they use <strong>SECDED (Single Error Correct, Double Error Detect)</strong> codes, almost universally <strong>Hsiao (72, 64)</strong> matrices (balanced odd-weight columns minimizing XOR gate depth!).
        </p>
        <p>
          <strong>Sub-Word Store RMW &amp; Background Scrubbing.</strong> Because 8 ECC check bits protect a 64-bit word, a 1-byte store cannot blindly write 1 byte without invalidating the 8 ECC check bits! Hardware must Read-Modify-Write (RMW) the 72-bit granule (or maintain dirty byte ECC at 32-bit/64-bit chunks). Meanwhile, a <strong>background scrubber</strong> periodically reads dormant L2/L3 lines to fix 1-bit soft errors <em>before</em> a second cosmic strike turns them into an uncorrectable 2-bit error!
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Multi-Bit Upset (MBU) &amp; Column Bit-Interleaving.</strong> A single neutron strike can flip <em>two physically adjacent</em> SRAM bitcells! If bits <code className="font-mono text-[0.88em]">0</code> and <code className="font-mono text-[0.88em]">1</code> of the same 64-bit word sit next to each other in physical layout, a single strike creates an uncorrectable Double-Bit Error! Foundry cache compilers defeat MBUs using <strong>Column Mux Bit-Interleaving (4:1 or 8:1)</strong>: bit <code className="font-mono text-[0.88em]">0</code> of word <code className="font-mono text-[0.88em]">A</code> sits physically next to bit <code className="font-mono text-[0.88em]">0</code> of words <code className="font-mono text-[0.88em]">B, C, D</code>—so one physical particle upset becomes four separate 1-bit SECDED-correctable errors across four distinct ECC codewords!
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.40 — Hamming / Hsiao SECDED Check-Bit Floor"
          expr="2^r ≥ k + r + 1   (SEC)   + 1 overall parity bit (DED)"
          note="For k = 64 data bits: r = 7 gives 128 ≥ 72, plus 1 DED parity bit = 8 check bits → (72, 64) SECDED (12.5% overhead)."
        />
        <p>
          <strong>Worked Pipeline Impact:</strong> Evaluating 8 syndrome XOR trees on a 72-bit word adds ~120 ps. In L1D, computing ECC <em>before</em> forwarding to the ALU would add a cycle! Therefore, high-speed cores bypass data optimistically while checking ECC syndrome in parallel; if syndrome ≠ 0, hardware triggers a 1-cycle replay, runs the 72-bit decoder correction XOR, writes back the fixed word, and logs a corrected-error MCA bank entry.
        </p>
        <DiagramFrame title="Zero-Cycle Speculative ECC Bypass + Parallel Syndrome Replay Pipe">
          <svg viewBox="0 0 640 105" className="h-auto w-full" role="img" aria-label="Speculative ECC bypass and replay">
            <rect x="20" y="20" width="160" height="62" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="100" y="45" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">C3: Spec 64b → ALU</text>
            <text x="100" y="64" textAnchor="middle" fill="var(--color-muted)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">(0-cycle ECC latency)</text>

            <rect x="210" y="20" width="180" height="62" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="300" y="45" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">C4∥: 8b Hsiao XOR</text>
            <text x="300" y="64" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Syndrome == 0 → Done</text>

            <rect x="420" y="20" width="200" height="62" rx="4" fill="var(--color-bad)" fillOpacity="0.14" stroke="var(--color-bad)" />
            <text x="520" y="45" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Syndrome ≠ 0 → Replay</text>
            <text x="520" y="64" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Flip bad bit + Writeback + MCA</text>

            <line x1="180" y1="51" x2="210" y2="51" stroke="var(--color-good)" strokeWidth="2" />
            <line x1="390" y1="51" x2="420" y2="51" stroke="var(--color-bad)" strokeWidth="2" />
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Physical 4-Way Bit-Interleaving Defeating Multi-Bit Upsets (MBU)">
          <svg viewBox="0 0 640 115" className="h-auto w-full" role="img" aria-label="Bit interleaving for MBU resilience">
            {["W0[b0]", "W1[b0]", "W2[b0]", "W3[b0]", "W0[b1]", "W1[b1]", "W2[b1]", "W3[b1]"].map((cell, i) => {
              const hit = i === 1 || i === 2;
              return (
                <g key={cell}>
                  <rect x={24 + i * 74} y="30" width="68" height="44" rx="4" fill={hit ? "var(--color-bad)" : "var(--color-surface-2)"} opacity={hit ? 0.25 : 1} stroke={hit ? "var(--color-bad)" : "var(--color-border)"} />
                  <text x={58 + i * 74} y="56" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">{cell}</text>
                </g>
              );
            })}
            <text x="320" y="96" textAnchor="middle" fill="var(--color-good)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              1 neutron strike hits W1[b0] &amp; W2[b0] → 1-bit error in Word 1 + 1-bit error in Word 2 (BOTH SECDED-correctable!)
            </text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="RAS (Reliability, Availability, Serviceability) choices"
          headers={["Array", "Protection", "Overhead", "Error Action"]}
          rows={[
            ["L1I / Clean Tag", "1-bit Parity", "~1.5–3%", "Invalidate + refetch from L2"],
            ["L1D (Write-Back)", "SECDED (72,64) or clean-inval", "12.5%", "Correct via replay; poison/MCA on DED"],
            ["L2 / L3 Data", "Hsiao SECDED + Scrubbing", "12.5% (or 6.25% on 128b)", "Hardware correct + background scrub"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify physical SRAM column-mux factor (≥4) interleaves ECC words to turn adjacent MBUs into single-bit errors.",
            "Confirm sub-word stores perform atomic ECC RMW without dropping adjacent concurrent stores.",
            "Test fault-injection across every syndrome bit (1-bit correctable vs 2-bit uncorrectable poison propagation).",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic41() {
  return (
    <Chapter
      id="t41"
      n={41}
      title="Cache scrambling and security"
      kicker="Address/data scrambling, Prime+Probe, Flush+Reload, Spectre/Meltdown transient leakage, and Intel CAT / way partitioning."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Caches convert slow DRAM misses (160 cycles) into fast hits (4 cycles). That timing gap is an explicit <strong>microarchitectural side channel</strong>: any attacker sharing a core (SMT) or sharing L3 across cores can measure its own access latency to spy on what set indexes a victim touched—extracting AES keys, RSA exponents, or secret kernel bytes across privilege boundaries!
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Three Canonical Cache Attacks:</strong><br />
          • <strong>Prime+Probe:</strong> Attacker fills every way of Set <code className="font-mono text-[0.88em]">S</code> with its own lines (“Prime”), waits for the victim to run, then reloads its lines (“Probe”). Slow reloads expose which sets the victim touched—works even without shared memory!<br />
          • <strong>Flush+Reload:</strong> Uses shared read-only pages (e.g. <code className="font-mono text-[0.88em]">libc</code>) + <code className="font-mono text-[0.88em]">CLFLUSH</code>. Attacker flushes line <code className="font-mono text-[0.88em]">X</code>, waits, reloads <code className="font-mono text-[0.88em]">X</code>. A 4-cycle hit proves the victim executed/loaded <code className="font-mono text-[0.88em]">X</code>!<br />
          • <strong>Spectre / Meltdown (Transient Execution):</strong> Tricks the branch predictor into speculatively reading a secret byte <code className="font-mono text-[0.88em]">secret = kernel[addr]</code> and indexing a probe array <code className="font-mono text-[0.88em]">probe[secret * 4096]</code>. Even when the CPU squashes the wrong-path instruction, the side effect remains cached in L1D!
        </p>
        <p>
          <strong>Hardware Defenses.</strong> (1) <em>Keyed Address Scrambling (CEASER/ScatterCache)</em> hashes Set Index with a per-epoch random key so attackers cannot construct eviction sets; (2) <em>Intel CAT / ARM MPAM</em> partitions L3 ways strictly by VM/process ID; (3) <em>Spectre-safe Delay-on-Miss / InvisiSpec</em> buffers speculative loads until branch resolution before mutating L1/L2 state.
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>SMT Cross-Thread Contention &amp; Speculative Store Bypass (Spectre v4).</strong> Even with Meltdown fixed via KPTI/hardware privilege checks before L1D forward, two threads sharing L1D on SMT cores observe each other’s L1D bank conflicts and set evictions. High-security cloud workloads disable SMT (<code className="font-mono text-[0.88em]">nosmt</code>) and flush L1D (<code className="font-mono text-[0.88em]">IA32_FLUSH_CMD</code>) on VM-exit/context switch.
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.41 — Eviction Set Discovery Complexity"
          expr="T_evict_find = O(W · S)   (unrandomized)   vs.   O(e^{key})   (keyed re-randomization)"
          note="Re-keying an L3 scramble cipher faster than an attacker can build a minimal eviction set collapses Prime+Probe."
        />
        <p>
          <strong>Worked Meltdown/Spectre Signal-to-Noise Gap:</strong> Probing <code className="font-mono text-[0.88em]">probe[secret * 4096]</code> moves one 64 B line into L1D/L3. On probe phase, 255 indices miss to DRAM (~180 cycles), while the single secret index hits in L1D (~4 cycles)—a <strong>45× timing contrast</strong> easily resolved with <code className="font-mono text-[0.88em]">RDTSC</code> even from unprivileged user space or JavaScript timers.
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Prime+Probe & Transient Covert Channel vs. Way Partitioning">
          <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Cache side channel and partitioning">
            <rect x="20" y="20" width="280" height="80" rx="4" fill="var(--color-surface-2)" stroke="var(--color-bad)" />
            <text x="160" y="42" textAnchor="middle" fill="var(--color-bad)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Shared Unpartitioned L3 Set</text>
            <text x="160" y="64" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Attacker Primes W0..W15 → Victim evicts W3</text>
            <text x="160" y="82" textAnchor="middle" fill="var(--color-bad)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Attacker Probes W3 = 180 cyc (Secret Bit!)</text>

            <rect x="340" y="20" width="280" height="80" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="480" y="42" textAnchor="middle" fill="var(--color-good)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Intel CAT / ARM MPAM Isolation</text>
            <text x="480" y="64" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Attacker CLOS0: Ways 0..7 ONLY</text>
            <text x="480" y="82" textAnchor="middle" fill="var(--color-good)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Victim CLOS1: Ways 8..15 (Zero cross-evict)</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Cache security mitigation trade-offs"
          headers={["Defense", "Blocks Attack Class", "Performance / Area Cost", "Deployment"]}
          rows={[
            ["HW Privilege Check (Meltdown fix)", "Meltdown (user reading kernel)", "Zero (fixes illegal speculative bypass)", "All post-2018 CPUs"],
            ["Intel CAT / ARM MPAM", "Cross-VM L3 Prime+Probe", "Shrinks effective ways per tenant", "Cloud multi-tenant servers"],
            ["L1D Flush on VM-Exit + nosmt", "L1D cross-context & SMT timing", "High on frequent context switches", "Confidential compute / VMs"],
            ["Index Scrambling (CEASER)", "Eviction-set construction", "Extra cipher latency + re-key drains", "Research / emerging secure enclaves"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify faulting/unprivileged speculative loads NEVER allocate lines into L1D/L2 or mutate PLRU state.",
            "Confirm way-partitioning masks (CAT/MPAM) strictly constrain victim selection and never silently fall back to unmasked ways.",
            "Ensure `L1D_FLUSH` clears both Data, Tags, and predictors/fill-buffers cleanly on enclave/VM boundaries.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}
