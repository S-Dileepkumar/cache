import { Chapter, Checklist, DiagramFrame, Equation, Layer, Matrix } from "@/manual/ui";
import { PolicyEngineLab } from "@/manual/PolicyEngineLab";

export function Module3() {
  return (
    <>
      <header id="m3" className="scroll-mt-24 mt-14 mb-8 max-w-3xl">
        <p className="font-mono text-xs tracking-[0.14em] text-accent uppercase">Module 3 · Topics 18–28 · Hits, Misses &amp; Rules</p>
        <h2 className="mt-1 text-3xl font-semibold tracking-tight">Cache Operations and Policies</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Follow what happens step by step when the CPU reads or writes memory: fast hits, slow misses, picking which old item to replace (LRU, FIFO, SRRIP), deciding when writes reach RAM (write-through vs. write-back), and calculating average speed with AMAT.
        </p>
      </header>
      <Topic18 />
      <Topic19 />
      <Topic20 />
      <Topic21 />
      <Topic22 />
      <Topic23 />
      <PolicyEngineLab />
      <Topic24 />
      <Topic25 />
      <Topic26 />
      <Topic27 />
      <Topic28 />
    </>
  );
}

function Topic18() {
  return (
    <Chapter
      id="t18"
      n={18}
      title="Cache lookup and tag comparison"
      kicker="Row decode, parallel tag read, multi-bit XOR comparator trees, one-hot hit vector, and data MUXing."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Comparing eight 28-bit tags against an incoming 28-bit tag inside ~75 ps at 4 GHz cannot be done with a naive ripple carry or software loop. Every gate level (~12–15 ps in 3 nm FinFET/GAA) matters, because the comparator output directly drives the Data way-select MUX before the register bypass latches.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Bitwise XNOR + Dynamic/Static Reduction Tree.</strong> Each bit i ∈ [0..27] runs through a 2-input XNOR gate (<code className="font-mono text-[0.88em]">a == b</code>). Rather than chaining 28 inputs serially, the XNOR outputs feed a balanced tree of 4-input NAND / 3-input NOR gates (DeMorgan alternating domino or static CMOS), reducing 28 bits + Valid bit in just 3–4 gate stages: <code className="font-mono text-[0.88em]">29 → 8 → 2 → 1</code>.
        </p>
        <p>
          <strong>Zero-Latency Tag-Compare Optimization (Sum-Addressed Memory).</strong> In L1D, the effective address <code className="font-mono text-[0.88em]">Base + Offset</code> itself takes a 64-bit carry-propagate adder (~120 ps). High-end cores overlap the adder with cache decode via a fast <code className="font-mono text-[0.88em]">A + B</code> speculate-index circuit (<code className="font-mono text-[0.88em]">Sum-Addressed Decoder</code>) that computes <code className="font-mono text-[0.88em]">A[11:6] + B[11:6] + carry_in</code> without waiting for the upper 52-bit carry chain!
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Coherence state qualification.</strong> A Load only requires <code className="font-mono text-[0.88em]">Valid &amp;&amp; (State != I)</code>. A Store requires <code className="font-mono text-[0.88em]">Valid &amp;&amp; (State == M || State == E)</code>. Thus, the comparator tree computes <code className="font-mono text-[0.88em]">tag_match[way]</code> identically, then forks into <code className="font-mono text-[0.88em]">load_hit[way]</code> and <code className="font-mono text-[0.88em]">store_hit[way]</code> at the final AND gate.
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.18 — Comparator Tree Depth"
          expr="Levels = ceil(log_k(TagBits + 1))"
          note="With max fan-in k = 4 per CMOS gate, 29 bits collapses in ceil(log_4(29)) = 3 reduction levels after the initial XNOR."
        />
        <p>
          <strong>Worked 3 nm Timing Check:</strong> 1 XNOR stage (16 ps) + 3 reduction stages (3 × 18 ps = 54 ps) + wire RC (12 ps) = <strong>82 ps total</strong> to generate <code className="font-mono text-[0.88em]">hit_vec[7:0]</code> across all 8 ways.
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="4-Stage Balanced Tag Comparator Tree (28b Tag + Valid)">
          <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Tag comparator gate tree">
            <rect x="20" y="34" width="110" height="46" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-q)" />
            <text x="75" y="61" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">28× XNOR2</text>
            <line x1="130" y1="57" x2="180" y2="57" stroke="var(--color-fg)" />
            <rect x="180" y="34" width="110" height="46" rx="4" fill="var(--color-surface-2)" stroke="var(--color-border)" />
            <text x="235" y="61" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">8× NAND4</text>
            <line x1="290" y1="57" x2="340" y2="57" stroke="var(--color-fg)" />
            <rect x="340" y="34" width="110" height="46" rx="4" fill="var(--color-surface-2)" stroke="var(--color-border)" />
            <text x="395" y="61" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">2× NOR4</text>
            <line x1="450" y1="57" x2="500" y2="57" stroke="var(--color-good)" strokeWidth="2" />
            <rect x="500" y="34" width="115" height="46" rx="4" fill="var(--color-good)" opacity="0.18" stroke="var(--color-good)" />
            <text x="557" y="54" textAnchor="middle" fill="var(--color-good)" fontSize="10" fontFamily="IBM Plex Mono, monospace">NAND2 + V/S</text>
            <text x="557" y="70" textAnchor="middle" fill="var(--color-good)" fontSize="9" fontFamily="IBM Plex Mono, monospace">→ hit_vec[w]</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Comparator circuit families"
          headers={["Comparator Style", "Delay", "Noise Margin / Power", "Usage"]}
          rows={[
            ["Static CMOS XNOR + NAND/NOR Tree", "Medium-Fast (~80 ps)", "Highest noise margin, zero precharge clk", "Modern FinFET/GAA L1D"],
            ["Dynamic Domino Matchline", "Fastest (~55 ps)", "High clk power, noise sensitive", "Legacy ultra-high-freq NetBurst / custom macros"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify comparator gates zero out when `Valid == 0` or `State == I` without glitching the Way-MUX.",
            "Confirm Store hit qualification checks write-ownership (`M` or `E`), never `S` or `O`.",
            "Run static timing analysis across slow-slow (SS) corner with worst-case wordline RC.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic19() {
  return (
    <Chapter
      id="t19"
      n={19}
      title="Cache hit and miss"
      kicker="Single-cycle vs. multi-cycle hit paths, speculative load wake-up, and miss detection signaling."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          In an out-of-order CPU, the instruction scheduler issues dependent ALU instructions <em>before</em> the preceding load’s tag comparison has even finished—assuming an L1 hit! If the load misses, the scheduler’s optimism collapses and the pipeline must recover cleanly without corrupting architectural state.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Speculative Wake-up &amp; Bypass.</strong> For a 4-cycle load-use L1D: Cycle 0 = AGU (<code className="font-mono text-[0.88em]">Base+Disp</code>); Cycle 1 = TLB + Tag/Data SRAM; Cycle 2 = Tag Compare + Way-MUX; Cycle 3 = Aligner + Bypass onto ALU forwarding bus. Because the ALU needs 1 cycle to pick up the bypassed operand, the OoO scheduler wakes up <code className="font-mono text-[0.88em]">ADD r2, r1, 1</code> in Cycle 2—the exact instant <code className="font-mono text-[0.88em]">hit_or</code> is still settling!
        </p>
        <p>
          <strong>Miss Signaling &amp; Replay.</strong> When <code className="font-mono text-[0.88em]">|hit_vec == 0</code>, the cache asserts <code className="font-mono text-[0.88em]">miss_cancel</code> late in Cycle 2. The speculative <code className="font-mono text-[0.88em]">ADD</code> in the execution cluster is killed before its result writes back or forwards, and marked “replay” in the Issue Queue / Load Queue until the MSHR refill signal arrives later.
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Replay Storms.</strong> If 12 dependent instructions wake up behind a load that misses, canceling and replaying all 12 wastes issue bandwidth and risks livelock if younger independent ops starve. Modern cores use a <em>selective replay</em> mask (only killing dependents of the missing load, not the whole pipe) and back-off timers on repeated bank/MSHR stalls.
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.19 — Effective Load-Use Latency"
          expr="L_eff = L_hit + P_miss · (L_miss_penalty) + P_replay_bubble · L_bubble"
          note="Aggressive speculative wake-up saves 1–2 cycles on every L1 hit (95% of loads) at the cost of a replay bubble on the 5% misses."
        />
        <p>
          <strong>Worked Example (1000 loads, 95% L1 hit, 4-cycle speculative vs. 5-cycle non-speculative):</strong><br />
          • Non-speculative (wait for tag confirm): 950 × 5 = 4,750 hit cycles.<br />
          • Speculative (4-cycle hit, 2-cycle replay penalty on 50 misses): 950 × 4 + 50 × 2 = 3,900 cycles (saves <strong>850 cycles</strong> across 1000 loads!).
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="4-Cycle Speculative Hit vs. Miss Replay Cancel">
          <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Speculative load wakeup">
            {["C0: AGU", "C1: RAM", "C2: CMP+MUX", "C3: Bypass→ALU"].map((lbl, i) => (
              <g key={lbl}>
                <rect x={20 + i * 145} y="24" width="132" height="32" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
                <text x={86 + i * 145} y="44" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">{lbl}</text>
              </g>
            ))}
            <rect x="310" y="72" width="132" height="30" rx="4" fill="var(--color-good)" opacity="0.18" stroke="var(--color-good)" />
            <text x="376" y="91" textAnchor="middle" fill="var(--color-good)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Wakeup Dep. ADD</text>
            <rect x="455" y="72" width="150" height="30" rx="4" fill="var(--color-bad)" opacity="0.18" stroke="var(--color-bad)" />
            <text x="530" y="91" textAnchor="middle" fill="var(--color-bad)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Miss → Kill &amp; Replay</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Load wake-up strategies"
          headers={["Strategy", "Hit Latency", "Miss Power / Replay", "Core Example"]}
          rows={[
            ["Speculative Wake-up", "Optimal (3–4 cyc)", "Burns 1 replay wave on miss", "Intel Golden Cove, AMD Zen"],
            ["Non-Speculative Wake-up", "+1–2 cycles slower", "Zero wasted ALU issue", "In-order / power-constrained cores"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Prove a cancelled speculative consumer never commits to the ROB or writes to the physical register file.",
            "Verify selective replay cannot deadlock when MSHRs are full and older loads need to drain.",
            "Confirm miss_cancel timing reaches the scheduler before the ALU executes with stale/X data.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic20() {
  return (
    <Chapter
      id="t20"
      n={20}
      title="Cache line allocation and refill"
      kicker="Line Fill Buffers, burst beat assembly, wrapping vs. linear burst order, and hazard prevention during refill."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          An L1D line is 64 bytes wide, yet the L2/NoC fill bus is commonly 16 bytes or 32 bytes wide per cycle—meaning a refill arrives across 2 to 4 separate clock beats. Writing partial beats straight into the L1D Data RAM while other loads are reading that set would expose half-stale, half-new garbage lines (a torn-line hazard) and stall the L1 ports across multiple cycles.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Line Fill Buffer (LFB) Assembly.</strong> Incoming refill beats stream into a dedicated 64-byte staging register inside the MSHR/LFB, accompanied by a 4-bit or 8-bit <code className="font-mono text-[0.88em]">beat_valid</code> mask. On the critical beat (Beat 0, carrying the requested word), hardware immediately bypasses the doubleword to the waiting CPU register file (<code className="font-mono text-[0.88em]">critical-word-first</code>) while continuing to assemble the remaining beats in the LFB. Only when all beats arrive (<code className="font-mono text-[0.88em]">&amp;beat_valid == 1</code>) does the cache arbiter grant a single wide 512-bit write port cycle to commit the complete line atomically into L1D Tag+Data RAM!
        </p>
        <p>
          <strong>Wrapping vs. Linear Burst Order.</strong> For a 64 B line split into four 16 B chunks (<code className="font-mono text-[0.88em]">0, 1, 2, 3</code>), if the miss requested chunk <code className="font-mono text-[0.88em]">2</code>, <em>wrapping order</em> delivers <code className="font-mono text-[0.88em]">2 → 3 → 0 → 1</code> (critical chunk first), whereas <em>linear</em> delivers <code className="font-mono text-[0.88em]">0 → 1 → 2 → 3</code>.
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Store-while-refilling hazard.</strong> What if a committed store writes 4 bytes into line <code className="font-mono text-[0.88em]">0x1000</code> <em>while</em> the 64 B refill is halfway through assembling in the LFB? If the LFB later blindly overwrites L1D with the L2 data, the store is lost! Solution: the LFB maintains a 64-bit <code className="font-mono text-[0.88em]">store_merged_mask</code>; any store hitting an inflight LFB merges directly into the LFB bytes and sets <code className="font-mono text-[0.88em]">store_merged_mask</code> so incoming L2 refill beats never overwrite those merged bytes, and marks the final line <code className="font-mono text-[0.88em]">Dirty=1</code> upon L1D commit.
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.20 — Refill Assembly & Critical-Word Gain"
          expr="T_assembly = LineBytes / BusWidthBytes   beats"
          note="Critical-word-first hides (T_assembly - 1) beats of bus serialization from the stalling load."
        />
        <p>
          <strong>Worked Example (64 B line over 16 B/cycle NoC):</strong> 64 / 16 = 4 beats. If the CPU misses on offset <code className="font-mono text-[0.88em]">+0x34</code> (Beat 3 in linear order), wrapping order delivers Beat 3 at cycle T<sub>L2</sub>, saving <strong>3 full clock cycles</strong> of load-use latency before the remaining 48 bytes finish assembling in the LFB.
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Line Fill Buffer (LFB) Beat Assembly & Store Merge Guard">
          <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Line fill buffer assembly">
            <rect x="20" y="24" width="150" height="66" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
            <text x="95" y="48" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">L2 / NoC Bus</text>
            <text x="95" y="66" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Beat 2,3,0,1 (16B)</text>
            <line x1="170" y1="56" x2="220" y2="56" stroke="var(--color-trace-bl)" strokeWidth="2" />
            <rect x="220" y="20" width="210" height="74" rx="4" fill="var(--color-bg)" stroke="var(--color-accent)" />
            <text x="325" y="42" textAnchor="middle" fill="var(--color-accent)" fontSize="10" fontFamily="IBM Plex Mono, monospace">LFB [64B + StoreMask]</text>
            <text x="325" y="60" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Bypass beat 0 → CPU Reg</text>
            <text x="325" y="76" textAnchor="middle" fill="var(--color-good)" fontSize="9" fontFamily="IBM Plex Mono, monospace">All beats valid → Commit</text>
            <line x1="430" y1="56" x2="480" y2="56" stroke="var(--color-good)" strokeWidth="2" />
            <rect x="480" y="24" width="140" height="66" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="550" y="54" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Atomic 512b Write</text>
            <text x="550" y="70" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">into L1D Way</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Refill assembly trade-offs"
          headers={["Design Choice", "Performance", "Complexity", "Usage"]}
          rows={[
            ["Wrapping Burst + CWF Bypass", "Saves 1–3 cyc on miss", "Needs beat-to-offset muxing", "Universal in modern L1/L2"],
            ["Linear Burst + Wait-for-Full", "Slower by up to 3 cyc", "Trivial control", "DMA engines, low-cost MCUs"],
            ["512-bit Full-Line L2→L1 Bus", "1-beat fill (no LFB wrap needed)", "512 wires per core", "Apple M-series / Zen L2→L1D"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Confirm LFB never writes a partially assembled line into L1D Tag/Data arrays.",
            "Verify inflight store merges set byte-valid masks so late L2 beats never clobber newer store bytes.",
            "Check snoop requests hitting an inflight LFB wait or receive updated LFB state cleanly.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic21() {
  return (
    <Chapter
      id="t21"
      n={21}
      title="Cache eviction and victim selection"
      kicker="Clean discard vs. dirty writeback, Victim Buffers, and non-blocking writeback queues."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          When a miss allocates into a full set, one existing line must die. If that victim is <strong>Dirty</strong> (<code className="font-mono text-[0.88em]">D=1</code>), overwriting it immediately destroys committed stores—yet stalling the incoming refill until a slow L2/DRAM writeback finishes would double the miss penalty on the critical load path.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Victim Selection &amp; Swap Timing.</strong> On miss allocation (or during LFB commit), the replacement policy selects <code className="font-mono text-[0.88em]">victim_way</code>. If <code className="font-mono text-[0.88em]">Valid == 0</code>, allocate immediately with zero eviction. If <code className="font-mono text-[0.88em]">Valid == 1 &amp;&amp; Dirty == 0</code>, silently discard the clean line (or send an optional <code className="font-mono text-[0.88em]">Evict</code> hint in inclusive/directory fabrics).
        </p>
        <p>
          <strong>Non-Blocking Writeback Buffer (WBB).</strong> If <code className="font-mono text-[0.88em]">Valid == 1 &amp;&amp; Dirty == 1</code>, hardware reads the 64 B victim out of Data RAM into an 8–16 entry <strong>Writeback Buffer</strong> in 1 cycle, allowing the new refill line to take its slot right away! The WBB then drains asynchronously to L2/L3 in the background—and acts as a tiny fully-associative snoopable/lookup cache while waiting!
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Victim Buffer (Jouppi) vs. Writeback Buffer.</strong> A pure Victim Cache holds <em>recently evicted clean AND dirty lines</em> (4–16 fully-associative entries) behind a low-associativity L1, catching capacity/conflict ping-pongs by swapping the victim back into L1 on a hit. Meanwhile, a Writeback Buffer holds only dirty evictions awaiting L2 acceptance. Crucially, both must answer snoops and subsequent CPU loads (if a load hits a dirty line sitting inside the WBB before L2 accepts it, the WBB must forward or re-allocate it!).
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.21 — Dirty Eviction Writeback Overhead"
          expr="BW_total = BW_refill · (1 + P_dirty_evict)"
          note="At 50% dirty eviction rate, a 64 B refill triggers 96 B average L1↔L2 traffic."
        />
        <p>
          <strong>Worked Example:</strong> Consider a streaming write-heavy kernel (<code className="font-mono text-[0.88em]">memset</code> / matrix transpose) hitting 100% misses in a Write-Back L1D with 100% dirty lines. Every 64 B refill evicts a 64 B dirty victim (<code className="font-mono text-[0.88em]">P_dirty_evict = 1.0</code>). Without an 8-entry WBB, every fill stalls waiting for the writeback ack (~14 cycles). With an 8-entry WBB, the refill commits in 1 cycle while the WBB hides writebacks beneath subsequent loop iterations.
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Non-Blocking Dirty Eviction via Writeback Buffer">
          <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Writeback buffer eviction flow">
            <rect x="20" y="28" width="140" height="58" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="90" y="54" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">L1D Set (Full)</text>
            <text x="90" y="70" textAnchor="middle" fill="var(--color-bad)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Victim D=1</text>
            <path d="M160 44 H260" stroke="var(--color-bad)" strokeWidth="2" />
            <text x="210" y="38" textAnchor="middle" fill="var(--color-bad)" fontSize="9" fontFamily="IBM Plex Mono, monospace">1. Pop to WBB</text>
            <rect x="260" y="24" width="160" height="44" rx="4" fill="var(--color-bg)" stroke="var(--color-bad)" />
            <text x="340" y="44" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Writeback Buffer</text>
            <text x="340" y="59" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">(CAM snoopable)</text>
            <path d="M420 44 H510" stroke="var(--color-muted)" strokeWidth="1.8" />
            <text x="465" y="38" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Async Drain</text>
            <rect x="510" y="24" width="110" height="44" rx="4" fill="var(--color-surface-2)" stroke="var(--color-border)" />
            <text x="565" y="50" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">L2 / NoC</text>
            <text x="220" y="106" textAnchor="middle" fill="var(--color-good)" fontSize="9" fontFamily="IBM Plex Mono, monospace">2. LFB writes new line into vacated slot in parallel (0 stall)</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Eviction handling architectures"
          headers={["Structure", "Miss Stall Impact", "CAM / Coherence Cost", "Silicon Role"]}
          rows={[
            ["Blocking Eviction", "Stalls refill +10–15 cyc", "Minimal", "Never used in OoO CPUs"],
            ["Non-Blocking Writeback Buffer", "0-cycle refill (until WBB full)", "Needs WBB CAM vs loads & snoops", "Standard in L1D / L2"],
            ["Victim Cache (4–16 entries)", "Turns conflict miss into 2-cyc hit", "High CAM + swap datapath", "Used behind 1-way/2-way L1s"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify WBB CAM matches all incoming demand loads, stores, and coherence snoops until L2 acks the writeback.",
            "Confirm back-pressure stalls new dirty victim evictions cleanly if WBB reaches 100% occupancy.",
            "Check that a line cannot exist simultaneously as Valid in L1D and Valid in WBB.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic22() {
  return (
    <Chapter
      id="t22"
      n={22}
      title="Compulsory, capacity and conflict misses"
      kicker="Hill’s 3Cs taxonomy, infinite-cache vs. fully-associative baseline comparisons, plus Coherence (4th C) misses."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          A 10% L1 miss rate tells you nothing about <em>how to fix it</em>. Adding associativity will not fix a cold start or an oversized working set; increasing cache size will not fix two arrays aliasing onto Set 0. Mark Hill’s <strong>3Cs taxonomy</strong> (plus multi-core <strong>Coherence misses</strong> as the 4th C) gives architects an exact causal decomposition.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Exact Operational Definitions (via baseline trace simulations):</strong><br />
          1. <strong>Compulsory (Cold) Misses:</strong> Misses that occur even in an <em>infinite-capacity, fully-associative</em> cache—the very first touch of each unique 64 B line. Solved only by larger lines or hardware/software prefetching.<br />
          2. <strong>Capacity Misses:</strong> Excess misses of a finite <em>C-byte fully-associative</em> cache (true LRU) over an infinite cache—because the active working set exceeds C. Solved only by increasing capacity or loop tiling.<br />
          3. <strong>Conflict (Collision) Misses:</strong> Excess misses of a finite <em>C-byte N-way set-associative</em> cache over a C-byte fully-associative cache. Solved by higher associativity, XOR index hashing, or victim caches.<br />
          4. <strong>Coherence (Communication) Misses:</strong> Extra invalidation misses injected when another core writes to the same 64 B line (true sharing or false sharing).
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Negative Conflict Misses (Belady/LRU anomaly edge case).</strong> Surprisingly, on rare periodic scans slightly larger than the cache, an N-way cache or FIFO policy can occasionally exhibit <em>fewer</em> misses on specific sets than a single monolithic LRU fully-associative cache—showing that "conflict misses" defined by difference can technically turn negative under non-stack policies!
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.22 — 4Cs Decomposition Identity"
          expr="Misses(C, W) = Compulsory + Capacity(C) + Conflict(C, W) + Coherence"
          note="Capacity(C) = Misses_FA(C) - Misses_Inf; Conflict(C, W) = Misses_SA(C, W) - Misses_FA(C)."
        />
        <p>
          <strong>Worked Trace Diagnosis (1M accesses):</strong><br />
          • Infinite FA cache: 1,200 misses → <strong>Compulsory = 1,200</strong>.<br />
          • 32 KB FA cache: 4,800 misses → <strong>Capacity = 4,800 - 1,200 = 3,600</strong>.<br />
          • 32 KB 2-way cache: 9,100 misses → <strong>Conflict = 9,100 - 4,800 = 4,300</strong>.<br />
          • 32 KB 8-way cache: 5,050 misses → <strong>Conflict drops to 250</strong>! Moving 2→8 way eliminates 94% of conflict misses without touching capacity.
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Baseline Ladder for Isolating the 4Cs">
          <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Hill 3Cs miss taxonomy">
            {[
              ["Infinite FA", "Compulsory only", 20, "var(--color-trace-bl)"],
              ["Finite C FA", "+ Capacity", 180, "var(--color-accent)"],
              ["Finite C N-way", "+ Conflict", 340, "var(--color-good)"],
              ["Multi-Core SMP", "+ Coherence (4th C)", 500, "var(--color-bad)"],
            ].map(([name, sub, x, col]) => (
              <g key={String(name)}>
                <rect x={Number(x)} y="28" width="126" height="58" rx="4" fill="var(--color-surface-2)" stroke={String(col)} />
                <text x={Number(x) + 63} y="52" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">{name}</text>
                <text x={Number(x) + 63} y="70" textAnchor="middle" fill={String(col)} fontSize="9" fontFamily="IBM Plex Mono, monospace">{sub}</text>
              </g>
            ))}
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Targeted fixes by miss class"
          headers={["Miss Class", "Hardware Fix", "Software Fix", "Ineffective Fix"]}
          rows={[
            ["Compulsory", "Hardware prefetcher, 64B→128B line", "__builtin_prefetch, struct packing", "Bigger cache or more ways"],
            ["Capacity", "Larger L2/L3 capacity, victim cache", "Loop tiling / cache blocking", "Higher associativity alone"],
            ["Conflict", "8–16 ways, XOR set hashing", "Array padding off 2^k strides", "Prefetching alone"],
            ["Coherence", "Directory / MOESI dirty sharing", "alignas(64) against false sharing", "Bigger private L1 capacity"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Always run an infinite-cache and FA baseline in trace-driven architectural modeling before resizing arrays.",
            "Distinguish true sharing from false sharing in multi-core profiling counters (`HITM` vs `MEM_LOAD_RETIRED`).",
            "Verify prefetcher aggressiveness does not convert compulsory misses into capacity evictions.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic23() {
  return (
    <Chapter
      id="t23"
      n={23}
      title="Replacement policies – FIFO, LRU, PLRU, random"
      kicker="True LRU age matrices, Tree-PLRU binary trees, Bit-PLRU, and scan-resistant SRRIP/DRRIP."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Belady’s optimal <code className="font-mono text-[0.88em]">MIN</code> algorithm evicts the line needed farthest in the future—impossible without a crystal ball. Hardware must predict future reuse from past access history using the fewest flip-flops per set and zero critical-path delay on hits.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>True LRU Age Matrix.</strong> For W ways, maintain an W × W bit matrix (actually W(W-1)/2 upper-triangular bits). Touching way k sets row k to 1 and clears column k to 0; the row of all zeros is the LRU victim. At W=16, that requires 120 state bits per set plus 16-input zero-detectors—way too fat for L3!
        </p>
        <p>
          <strong>Tree-PLRU.</strong> Uses just W-1 bits per set (e.g., 7 bits for 8 ways) arranged as a binary decision tree. On every hit, walk down to the accessed way flipping each node bit to point <em>away</em> from that half. On miss, follow the arrows to the victim. Fast, tiny, and dominates L1D.
        </p>
        <p>
          <strong>SRRIP / DRRIP (Scan Resistance).</strong> Suppose an L3 receives a sequential 100 MB video scan (<code className="font-mono text-[0.88em]">memcpy</code>). Under LRU or PLRU, every newly streamed line marks itself MRU and flushes the hot 8 MB working set out of L3! <strong>SRRIP</strong> (Static Re-Reference Interval Prediction) attaches a 2-bit <code className="font-mono text-[0.88em]">RRPV</code> counter (<code className="font-mono text-[0.88em]">0..3</code>) per line: new fills insert at <code className="font-mono text-[0.88em]">RRPV=2</code> (near-evict!), only promoting to <code className="font-mono text-[0.88em]">0</code> if touched a second time. Streaming scans stay at <code className="font-mono text-[0.88em]">2→3</code> and self-evict without killing hot data! <strong>DRRIP</strong> uses set-dueling (32 sample sets) to dynamically switch between SRRIP and BRRIP (Bimodal) on thrashing loops.
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>FIFO &amp; Belady’s Anomaly.</strong> FIFO updates only on allocation, never on hits—so a hot line loaded at time 0 gets evicted even if accessed every cycle! Worse, FIFO suffers Belady’s Anomaly (giving it more ways can paradoxically <em>increase</em> misses on certain streams). True LRU and Tree-PLRU do not suffer this, though Tree-PLRU can occasionally evict the second-most-recent line if an adversarial sequence toggles sibling subtrees.
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.23 — Replacement State Bits per Set"
          expr="LRU_matrix = W(W-1)/2   |   Tree-PLRU = W - 1   |   SRRIP = 2 · W"
          note="For W=16 ways: True LRU = 120b/set, SRRIP = 32b/set, Tree-PLRU = 15b/set."
        />
        <p>
          <strong>Worked Thrash Example (4-way L3, 5-line repeating scan <code className="font-mono text-[0.88em]">A, B, C, D, E, A, B, C, D, E</code>):</strong><br />
          • <strong>True LRU / Tree-PLRU:</strong> <strong>0% hit rate</strong>! Every single access misses and evicts the very next element needed.<br />
          • <strong>SRRIP / BRRIP (with bimodal insert at RRPV=3):</strong> Lines <code className="font-mono text-[0.88em]">A, B, C</code> settle at <code className="font-mono text-[0.88em]">RRPV=0</code>, while <code className="font-mono text-[0.88em]">D, E</code> churn in the remaining slot → <strong>60% hit rate</strong> on a loop strictly larger than cache capacity!
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <p>
          Step through the <strong>Replacement &amp; Write-Policy Engine Lab</strong> below to watch LRU, Tree-PLRU (with live 3-bit binary tree), FIFO, and SRRIP RRPV aging side-by-side on custom traces.
        </p>
        <DiagramFrame title="5-Line Cyclic Thrash (A, B, C, D, E in 4 Ways): True LRU 0% vs. SRRIP 60% Hit Rate">
          <svg viewBox="0 0 640 116" className="h-auto w-full" role="img" aria-label="SRRIP scan resistance comparison">
            <rect x="20" y="16" width="285" height="82" rx="5" fill="var(--color-surface-2)" stroke="var(--color-bad)" />
            <text x="162" y="36" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">True LRU / Tree-PLRU (0% Hit Rate)</text>
            <text x="162" y="56" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">E evicts A → A evicts B → B evicts C</text>
            <text x="162" y="76" textAnchor="middle" fill="var(--color-bad)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Every access chases the evicted tail</text>

            <rect x="335" y="16" width="285" height="82" rx="5" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="477" y="36" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">SRRIP / BRRIP (60% Hit Rate)</text>
            <text x="477" y="56" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">A,B,C stay at RRPV=0 · D,E churn in W3</text>
            <text x="477" y="76" textAnchor="middle" fill="var(--color-good)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Scan lines self-evict before touching hot ways</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Replacement policies in silicon"
          headers={["Policy", "Bits / 8-way Set", "Scan Resistant?", "Typical Cache Level"]}
          rows={[
            ["FIFO", "3b pointer", "No (Belady anomaly)", "Rarely used for caches; simple FIFOs only"],
            ["True LRU", "28b matrix", "No", "Small 4-way TLBs / L1I"],
            ["Tree-PLRU", "7b binary tree", "No", "L1D, L2 (Zen, ARM, Intel L1)"],
            ["SRRIP / DRRIP", "16b (2b/way)", "Yes (blocks streaming pollution)", "Modern L2/L3 (Intel, ARM Neoverse)"],
            ["Random / LFSR", "0b per set (global LFSR)", "Partially (probabilistic)", "Very high-way CAMs / legacy L3"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify replacement state prefers Invalid (`V=0`) ways unconditionally before running age/PLRU/RRPV victim logic.",
            "Confirm SRRIP aging loop terminates cleanly when all ways hold RRPV < 3.",
            "Ensure locked/pinned ways (e.g. cache-as-RAM or CAT partitions) are masked out of victim selection.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic24() {
  return (
    <Chapter
      id="t24"
      n={24}
      title="Write-through and write-back"
      kicker="Memory bus saturation, write buffers, error resilience, and power consumption trade-offs."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Reads never modify memory state, so dropping a clean line costs nothing. Writes mutate architectural state: either you push every single store immediately down to the next level (<strong>Write-Through</strong>) or you trap stores inside the cache using a Dirty bit and coalesce thousands of hits before writing back once on eviction (<strong>Write-Back</strong>).
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Write-Through + Merging Write Buffer.</strong> Every store (1–8 bytes) writes to L1 (if hit) AND enters a FIFO/coalescing Write Buffer bound for L2. Because L2 is 10–14 cycles away, a tight loop storing 4 bytes/cycle would flood the L1→L2 bus unless the Write Buffer coalesces adjacent stores within the same 64 B line.
        </p>
        <p>
          <strong>Write-Back.</strong> Only L1D takes the store hit and flips <code className="font-mono text-[0.88em]">D=1</code>. Repeated counter increments (<code className="font-mono text-[0.88em]">count++</code> a million times) generate <strong>zero L2 traffic</strong>! L2 only sees one 64 B writeback when the line is evicted or snooped.
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Error Resilience (Why some GPUs and CPUs used Write-Through L1D!).</strong> If an alpha particle flips a bit in a Write-Through L1D, L2 still holds the exact authoritative copy—simple 1-bit parity detects the fault, invalidates the L1 line, and refetches cleanly! In a Write-Back L1D, a dirty line is the <em>only</em> up-to-date copy in the entire computer—forcing full SECDED ECC on L1D Data RAM (adding 12.5% area and RMW sub-word complexity).
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.24 — Write Traffic Amplification Factor"
          expr="BW_WT = f_store · W_store   vs.   BW_WB = f_miss · P_dirty_evict · 64 B"
          note="Write-Through scales with store frequency; Write-Back scales only with dirty eviction rate."
        />
        <p>
          <strong>Worked Example (4 GHz core, 25% of instructions are 8 B stores, IPC=2 → 2×10⁹ stores/s):</strong><br />
          • <strong>Unbuffered Write-Through:</strong> 2×10⁹ × 8 B = <strong>16 GB/s per core</strong> pinned onto the L2 port nonstop!<br />
          • <strong>Write-Back (98% L1 hit rate, 50% dirty evicts):</strong> 2% misses × 0.5 × 64 B = 0.64 B/access → <strong>~2.5 GB/s</strong>, cutting L1→L2 write energy and bus contention by ~6×.
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Write-Through vs. Write-Back Data Flow">
          <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Write through vs write back">
            <rect x="20" y="18" width="280" height="84" rx="6" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
            <text x="160" y="38" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Write-Through (Clean L1, Parity OK)</text>
            <text x="160" y="60" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Store → L1 (D=0) + WriteBuf → L2 every time</text>
            <text x="160" y="80" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">L2 always authoritative copy</text>

            <rect x="340" y="18" width="280" height="84" rx="6" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="480" y="38" textAnchor="middle" fill="var(--color-accent)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Write-Back (Dirty L1, Needs ECC)</text>
            <text x="480" y="60" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Store → L1 (D=1) ONLY; 0 L2 traffic on hits</text>
            <text x="480" y="80" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">L2 updated once on eviction/snoop</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Write policy trade-off matrix"
          headers={["Policy", "Bus Traffic", "Fault Tolerance", "Silicon Complexity", "Modern Usage"]}
          rows={[
            ["Write-Through", "High (every store)", "Parity-only sufficient", "No Dirty bit or WBB needed", "GPU L1s, safety MCUs, early Sun/ARM"],
            ["Write-Back", "Minimal (coalesced)", "Requires full SECDED ECC", "Needs Dirty bit, WBB, M/O states", "All modern OoO CPUs (L1D/L2/L3)"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify Write-Through buffers maintain store-to-load ordering before draining to L2.",
            "Confirm Write-Back dirty L1D arrays enforce SECDED ECC or verified parity-free protection.",
            "Check that WT Write Buffers cannot overflow and deadlock when L2 is congested.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic25() {
  return (
    <Chapter
      id="t25"
      n={25}
      title="Write-allocate and no-write-allocate"
      kicker="Fetch-on-write vs. write-around, optimal pairings with WT/WB, and streaming store optimizations."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          When a 4-byte store misses in the cache, should hardware pull the missing 64-byte line up from L2 first (<strong>Write-Allocate / Fetch-on-Write</strong>), or shoot the 4 bytes straight past the cache to L2 without allocating a slot (<strong>No-Write-Allocate / Write-Around</strong>)?
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Optimal Pairings: WB+WA vs. WT+NWA.</strong> Write-Back pairs naturally with <strong>Write-Allocate</strong>: fetching the 64 B line via Read-For-Ownership (<code className="font-mono text-[0.88em]">RFO</code>) lets all subsequent writes (e.g., filling the remaining 60 bytes of a struct or array) hit locally at L1 speed. Conversely, Write-Through pairs with <strong>No-Write-Allocate</strong>: since every store already travels to L2 anyway, pulling 64 B into L1 only to never exploit dirty coalescing wastes both fill bandwidth and L1 capacity.
        </p>
        <p>
          <strong>The <code className="font-mono text-[0.88em]">memset</code> / Streaming Store Exception (Write-Around / Full-Line Zeroing).</strong> Suppose software zeroes a 100 MB buffer (<code className="font-mono text-[0.88em]">memset</code>). Under strict WB+WA, every untouched 64 B line triggers a wasteful 64 B DRAM read (<code className="font-mono text-[0.88em]">RFO</code>) just so the CPU can immediately overwrite all 64 bytes with zeros! Modern CPUs fix this two ways: (1) ISA non-temporal stores (<code className="font-mono text-[0.88em]">MOVNTDQ</code>, <code className="font-mono text-[0.88em]">STNP</code>) that bypass caches via Write-Combining Buffers, and (2) hardware <em>Full-Line Write / No-Read-Allocate</em> detection that recognizes all 64 bytes are overwritten in the Store Buffer and claims ownership (<code className="font-mono text-[0.88em]">DC ZVA</code> / <code className="font-mono text-[0.88em]">WriteUniqueZero</code>) without reading old DRAM bytes!
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Partial-line Write-Allocate without Read?</strong> You cannot allocate a valid cache line with only 4 written bytes and 60 garbage bytes unless you keep per-byte valid masks (sector/byte-valid bits). Because standard caches carry only 1 Valid bit per 64 B, Write-Allocate MUST fetch the remaining 60 unmodified bytes from L2/DRAM first.
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.25 — Bandwidth of 64 MB memset() under RFO vs. Non-Temporal"
          expr="Traffic_RFO = 2 · BufferSize (64MB read + 64MB write)   vs.   Traffic_NT = 1 · BufferSize"
          note="Avoiding RFO fetch-on-write on full-line initialization literally cuts DRAM traffic in half."
        />
        <p>
          <strong>Worked 64 MB <code className="font-mono text-[0.88em]">memset</code> on DDR5-6400 (51.2 GB/s peak):</strong><br />
          • Standard WB+WA (RFO): Reads 64 MB of dead garbage from DRAM + writes 64 MB back = <strong>128 MB DRAM traffic</strong> (~2.5 ms minimum).<br />
          • Non-Temporal (<code className="font-mono text-[0.88em]">MOVNTI</code> / <code className="font-mono text-[0.88em]">DC ZVA</code>): 0 MB read + 64 MB write = <strong>64 MB DRAM traffic</strong> (~1.25 ms, plus zero L1/L2/L3 cache pollution!).
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Write Miss Paths: Fetch-on-Write (RFO) vs. Write-Around (NWA / NT)">
          <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Write allocate vs no write allocate">
            <rect x="20" y="20" width="280" height="80" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="160" y="42" textAnchor="middle" fill="var(--color-accent)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Write-Allocate (WB+WA)</text>
            <text x="160" y="62" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">1. RFO fetches 64B line from L2</text>
            <text x="160" y="80" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">2. Merge store bytes → L1 (M)</text>

            <rect x="340" y="20" width="280" height="80" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
            <text x="480" y="42" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="10" fontFamily="IBM Plex Mono, monospace">No-Write-Allocate / NT Store</text>
            <text x="480" y="62" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">1. Bypass L1D completely</text>
            <text x="480" y="80" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">2. Coalesce in WC Buffer → L2/DRAM</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Allocation policy matrix"
          headers={["Pairing", "Write-Miss Latency", "Pollutes Cache?", "Best Workload"]}
          rows={[
            ["WB + Write-Allocate", "1 RFO miss, then 0-miss hits", "Yes (unless dynamic NWA kicks in)", "General stack/heap/struct mutations"],
            ["WT + No-Write-Allocate", "Bypassed to Write Buffer", "No", "Streaming/GPU write-mostly surfaces"],
            ["WB + Dynamic No-Allocate", "Switches to WC after N streaming misses", "Protected during memcpy", "AMD Zen / Intel adaptive streaming"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify non-temporal / streaming stores snoop and invalidate any stale L1/L2 copy to preserve coherence.",
            "Confirm dynamic no-write-allocate heuristics flush pending WC entries on memory fences (`SFENCE`).",
            "Check that `WriteUniqueZero` (`DC ZVA`) zeros all 64 bytes cleanly without leaking prior physical data.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic26() {
  return (
    <Chapter
      id="t26"
      n={26}
      title="Cache cleaning, flushing and invalidation"
      kicker="Clean vs. Invalidate vs. Clean+Invalidate, ARM PoU/PoC hierarchy, and x86 CLFLUSH / CLWB / WBINVD."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Non-coherent DMA engines, self-modifying JIT code, persistent memory (PMEM), and OS page-table edits break the illusion of automatic coherence. Software needs explicit ISA primitives to force dirty data out of caches (<strong>Clean</strong>), drop stale copies (<strong>Invalidate</strong>), or do both (<strong>Flush = Clean+Invalidate</strong>) down to a well-defined visibility point.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Exact Semantic Distinction:</strong><br />
          • <strong>Invalidate (<code className="font-mono text-[0.88em]">DC IVAC</code> / <code className="font-mono text-[0.88em]">INVD</code>):</strong> Sets <code className="font-mono text-[0.88em]">V=0</code> without writing back dirty data! Destroys dirty modifications—used when discarding scratch DMA buffers or resetting uninitialized memory.<br />
          • <strong>Clean (<code className="font-mono text-[0.88em]">DC CVAC</code> / <code className="font-mono text-[0.88em]">CLWB</code>):</strong> If <code className="font-mono text-[0.88em]">D=1</code>, writes the 64 B line back to the target point and transitions <code className="font-mono text-[0.88em]">D ← 0</code>, while keeping <code className="font-mono text-[0.88em]">V=1</code> (Clean)! Subsequent reads still hit in L1.<br />
          • <strong>Clean + Invalidate (<code className="font-mono text-[0.88em]">DC CIVAC</code> / <code className="font-mono text-[0.88em]">CLFLUSH</code> / <code className="font-mono text-[0.88em]">WBINVD</code>):</strong> Writes dirty data back AND sets <code className="font-mono text-[0.88em]">V ← 0</code>.
        </p>
        <p>
          <strong>ARM PoU vs. PoC vs. PoP.</strong> ARM defines two architectural horizons: <strong>Point of Unification (PoU)</strong>—where a core’s I-cache, D-cache, and MMU table walker see the same data (usually L2, critical for JIT self-modifying code)—and <strong>Point of Coherence (PoC)</strong>—where every agent in the SoC including non-coherent DMA sees the same memory (usually DRAM/L3 boundary).
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>x86 <code className="font-mono text-[0.88em]">CLFLUSH</code> vs. <code className="font-mono text-[0.88em]">CLFLUSHOPT</code> vs. <code className="font-mono text-[0.88em]">CLWB</code>.</strong> Legacy <code className="font-mono text-[0.88em]">CLFLUSH</code> is strongly serialized against everything and evicts the line (<code className="font-mono text-[0.88em]">V=0</code>), stalling persistent-memory loops. <code className="font-mono text-[0.88em]">CLFLUSHOPT</code> allows weak ordering across distinct lines (<code className="font-mono text-[0.88em]">SFENCE</code> orders them). <code className="font-mono text-[0.88em]">CLWB</code> (Cache Line Write Back) pushes the dirty line to the persistence domain while <em>retaining</em> it clean (<code className="font-mono text-[0.88em]">V=1</code>) in cache so hot reads don’t suffer a cold miss! Meanwhile, <code className="font-mono text-[0.88em]">WBINVD</code> walks every single set and way of L1/L2/L3 (costing hundreds of thousands of cycles and triggering a global SMI/VM-exit storm).
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.26 — Whole-Cache Flush Time"
          expr="T_WBINVD ≈ N_lines · (P_dirty · t_wb + t_walk)"
          note="Flushing a 32 MB L3 line-by-line is orders of magnitude slower than selective VA-range `CLWB`."
        />
        <p>
          <strong>Worked JIT Code Patching Sequence on ARMv9:</strong> Writing 64 B of newly JIT-compiled machine code into data space requires: (1) <code className="font-mono text-[0.88em]">DC CVAU</code> (clean D-cache to PoU), (2) <code className="font-mono text-[0.88em]">DSB ISH</code> (wait for clean to reach PoU), (3) <code className="font-mono text-[0.88em]">IC IVAU</code> (invalidate I-cache to PoU), (4) <code className="font-mono text-[0.88em]">DSB ISH</code> + <code className="font-mono text-[0.88em]">ISB</code> (flush core instruction fetch pipeline). Skipping step 1 leaves the new opcodes trapped in dirty L1D while L1I fetches stale NOPs!
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="ARM Point of Unification (PoU) vs. Point of Coherence (PoC)">
          <svg viewBox="0 0 640 135" className="h-auto w-full" role="img" aria-label="ARM PoU and PoC hierarchy">
            <rect x="20" y="20" width="95" height="36" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
            <text x="67" y="42" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">L1I</text>
            <rect x="20" y="68" width="95" height="36" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="67" y="90" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">L1D</text>
            <line x1="115" y1="38" x2="180" y2="58" stroke="var(--color-fg)" />
            <line x1="115" y1="86" x2="180" y2="66" stroke="var(--color-fg)" />
            <rect x="180" y="36" width="120" height="52" rx="4" fill="var(--color-bg)" stroke="var(--color-good)" />
            <text x="240" y="59" textAnchor="middle" fill="var(--color-good)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Unified L2</text>
            <text x="240" y="75" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">(PoU)</text>
            <line x1="300" y1="62" x2="420" y2="62" stroke="var(--color-fg)" />
            <rect x="420" y="36" width="190" height="52" rx="4" fill="var(--color-bg)" stroke="var(--color-bad)" />
            <text x="515" y="59" textAnchor="middle" fill="var(--color-bad)" fontSize="10" fontFamily="IBM Plex Mono, monospace">System / DRAM</text>
            <text x="515" y="75" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">(PoC · Non-Coherent DMA)</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Cache maintenance operations"
          headers={["Operation", "Dirty Data Saved?", "Remains Valid?", "Primary Use Case"]}
          rows={[
            ["Invalidate (DC IVAC)", "NO (discarded)", "No (V←0)", "Reclaiming non-coherent DMA RX buffer"],
            ["Clean (DC CVAC / CLWB)", "Yes (pushed down)", "Yes (V=1, D←0)", "Persistent memory, DMA TX prep, JIT"],
            ["Clean+Inv (CLFLUSH / CIVAC)", "Yes (pushed down)", "No (V←0)", "MMIO remap, security flush, DMA teardown"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify `DC IVAC` requires write permission in page tables so unprivileged code cannot destroy dirty OS lines.",
            "Confirm `CLWB` retains valid clean state in L1/L2 when hardware supports non-evicting clean.",
            "Check that `CLFLUSHOPT` / `CLWB` are strictly ordered by `SFENCE` / `DSB` before notifying DMA or PMEM commit.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic27() {
  return (
    <Chapter
      id="t27"
      n={27}
      title="Hit rate, miss rate and miss penalty"
      kicker="Local, global, and solo miss rates, MPKI (Misses Per Kilo-Instruction), and cycle penalty breakdown."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Saying “our L3 has a 50% miss rate” sounds terrible—until you realize L1 and L2 already filtered out 98% of all memory references! Raw hit/miss percentages at lower levels are notoriously misleading because their denominator shrinks as upper levels get better. Architects measure <strong>global miss rate</strong> and <strong>MPKI</strong> instead.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Three Distinct Miss Rates:</strong><br />
          • <strong>Local Miss Rate (MR<sub>local, k</sub>):</strong> Misses in level k divided by accesses arriving <em>at</em> level k (<code className="font-mono text-[0.88em]">L2_misses / L1_misses</code>).<br />
          • <strong>Global Miss Rate (MR<sub>global, k</sub>):</strong> Misses in level k divided by <em>total CPU memory accesses</em> (<code className="font-mono text-[0.88em]">L2_misses / L1_accesses = MR_local,1 × MR_local,2</code>).<br />
          • <strong>Solo Miss Rate:</strong> What level k would experience if it sat alone directly behind the CPU (used to evaluate capacity independently of upper-level filtering).
        </p>
        <p>
          <strong>MPKI (Misses Per Kilo-Instruction).</strong> Normalizing misses to committed instructions (<code className="font-mono text-[0.88em]">(Misses / Instructions) × 1000</code>) directly predicts CPI impact: if <code className="font-mono text-[0.88em]">L3_MPKI = 10</code> and an unhidden DRAM miss costs <code className="font-mono text-[0.88em]">150</code> cycles, that single L3 miss rate adds <code className="font-mono text-[0.88em]">10 × 150 / 1000 = +1.50</code> to CPI!
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Speculative Miss Inflation.</strong> Out-of-order CPUs execute loads down wrong branch paths and issue hardware prefetches. PMU counters distinguish <code className="font-mono text-[0.88em]">demand_misses</code> from <code className="font-mono text-[0.88em]">speculative_misses</code> and <code className="font-mono text-[0.88em]">prefetch_misses</code>. Comparing raw SRAM misses against retired instructions without separating wrong-path speculators gives bogus MPKI numbers.
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.27 — Global Miss Rate & CPI Penalty"
          expr="MR_global,L3 = MR_L1 · MR_L2 · MR_L3   |   ΔCPI_mem = (MPKI_L3 / 1000) · Penalty_eff"
          note="Always report MPKI alongside local miss rate."
        />
        <p>
          <strong>Worked Silicon Example (1M retired instructions, 300K L1D accesses):</strong><br />
          • L1 misses = 15,000 → <code className="font-mono text-[0.88em]">MR_local,L1 = 5.0%</code> (<code className="font-mono text-[0.88em]">L1 MPKI = 15.0</code>).<br />
          • L2 misses = 4,500 → <code className="font-mono text-[0.88em]">MR_local,L2 = 30.0%</code>, <code className="font-mono text-[0.88em]">MR_global,L2 = 1.5%</code> (<code className="font-mono text-[0.88em]">L2 MPKI = 4.5</code>).<br />
          • L3 misses = 1,800 → <code className="font-mono text-[0.88em]">MR_local,L3 = 40.0%</code>, <code className="font-mono text-[0.88em]">MR_global,L3 = 0.6%</code> (<code className="font-mono text-[0.88em]">L3 MPKI = 1.8</code>).<br />
          • Notice that L3’s local miss rate looks awful (40%), yet only 0.6% of CPU accesses ever touch DRAM (<code className="font-mono text-[0.88em]">1.8 MPKI</code>).
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Filtering Funnel: 100% CPU Loads → 0.6% DRAM Traffic">
          <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Cache miss filtering funnel">
            <rect x="20" y="24" width="140" height="72" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="90" y="54" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">L1D (300K)</text>
            <text x="90" y="72" textAnchor="middle" fill="var(--color-good)" fontSize="9" fontFamily="IBM Plex Mono, monospace">95% local hit</text>

            <line x1="160" y1="60" x2="210" y2="60" stroke="var(--color-accent)" strokeWidth="2" />
            <rect x="210" y="34" width="140" height="52" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="280" y="56" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">L2 (15K)</text>
            <text x="280" y="72" textAnchor="middle" fill="var(--color-accent)" fontSize="9" fontFamily="IBM Plex Mono, monospace">70% local hit</text>

            <line x1="350" y1="60" x2="400" y2="60" stroke="var(--color-trace-bl)" strokeWidth="2" />
            <rect x="400" y="40" width="130" height="40" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
            <text x="465" y="58" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">L3 (4.5K)</text>
            <text x="465" y="72" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="9" fontFamily="IBM Plex Mono, monospace">60% local hit</text>

            <line x1="530" y1="60" x2="570" y2="60" stroke="var(--color-bad)" strokeWidth="2" />
            <text x="602" y="64" textAnchor="middle" fill="var(--color-bad)" fontSize="10" fontFamily="IBM Plex Mono, monospace">1.8K DRAM</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Performance metrics comparison"
          headers={["Metric", "Formula", "Blind Spot", "When to Use"]}
          rows={[
            ["Local Miss Rate", "Miss_k / Access_k", "Looks worse when upper level improves", "Evaluating level-k sizing"],
            ["Global Miss Rate", "Miss_k / CPU_Access", "Hides instruction-density differences", "End-to-end bus bandwidth budgeting"],
            ["MPKI", "(Miss_k / Retired_Inst) × 1000", "Ignores MLP overlap across misses", "Cross-benchmark CPI attribution"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Always separate demand misses from hardware-prefetch misses and wrong-path speculative misses.",
            "Report MPKI alongside global and local miss rates in every microarchitectural performance review.",
            "Check whether an L1 improvement raised L2 local miss rate solely by removing easy L2 hits.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic28() {
  return (
    <Chapter
      id="t28"
      n={28}
      title="Average Memory Access Time (AMAT)"
      kicker="Recursive multi-level AMAT formula and out-of-order Memory-Level Parallelism (MLP) overlap factor adjustments."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Lowering L1 hit latency from 4 to 3 cycles might force you to halve L1 capacity, bumping miss rate from 3% to 8%. Which design makes the CPU faster? <strong>Average Memory Access Time (AMAT)</strong> collapses hit latency, miss rate, and miss penalty across every level into one scalar cycle figure—though modern out-of-order cores must correct AMAT for <strong>Memory-Level Parallelism (MLP)</strong>!
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Recursive Multi-Level AMAT.</strong> Because L1’s miss penalty <em>is</em> L2’s AMAT, and L2’s miss penalty <em>is</em> L3’s AMAT, the equation nests cleanly down to DRAM.
        </p>
        <p>
          <strong>Why Naive AMAT Overpredicts OoO Stall Cycles.</strong> Naive AMAT assumes every miss freezes the entire processor serially (<code className="font-mono text-[0.88em]">MLP = 1</code>). In a 512-entry ROB out-of-order core with 16 L1 MSHRs, an unrolled array loop launches 8 independent cache misses simultaneously! Those 8 misses overlap in DRAM banks, so the <em>effective</em> wall-clock penalty per miss is divided by <code className="font-mono text-[0.88em]">MLP</code> (often <code className="font-mono text-[0.88em]">2.5–6.0</code> on streaming/vector code, vs <code className="font-mono text-[0.88em]">1.0</code> on linked-list pointer chasing).
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Critical-Word Latency vs. Full-Line Penalty.</strong> In AMAT, <code className="font-mono text-[0.88em]">HitTime</code> and <code className="font-mono text-[0.88em]">MissPenalty</code> must measure <em>demand critical-word latency</em> (load-use arrival at the ALU), not full-line refill occupancy—unless MSHR/port saturation causes queuing delay, which adds a load-dependent W<sub>q</sub> term!
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.28 — Recursive & MLP-Adjusted AMAT"
          expr="AMAT_L1 = t_L1 + MR_L1 · (t_L2 + MR_L2 · (t_L3 + MR_L3 · t_DRAM)) / MLP"
          note="Note: Hit time t_L1 is paid on every access (hits + misses) in parallel lookup caches."
        />
        <p>
          <strong>Worked Silicon Example:</strong> t<sub>L1</sub> = 4 cyc, MR<sub>L1</sub> = 5%; t<sub>L2</sub> = 14 cyc, MR<sub>L2</sub> = 25%; t<sub>L3</sub> = 42 cyc, MR<sub>L3</sub> = 30%; t<sub>DRAM</sub> = 160 cyc.<br />
          • AMAT<sub>L3</sub> = 42 + 0.30 × 160 = <strong>90 cyc</strong>.<br />
          • AMAT<sub>L2</sub> = 14 + 0.25 × 90 = <strong>36.5 cyc</strong>.<br />
          • <strong>Pointer Chase (MLP = 1):</strong> AMAT<sub>L1</sub> = 4 + 0.05 × 36.5 = <strong>5.825 cyc</strong>.<br />
          • <strong>Vector Loop (MLP = 4 on off-core misses):</strong> AMAT<sub>L1</sub> = 4 + 0.05 × (14 + 0.25 × 90 / 4) = <strong>4.98 cyc</strong>.
        </p>
        <DiagramFrame title="Recursive AMAT Waterfall Attribution (5.825 Cycles Total at MLP=1)">
          <svg viewBox="0 0 640 78" className="h-auto w-full" role="img" aria-label="Recursive AMAT attribution bar">
            <rect x="20" y="20" width="380" height="28" rx="3" fill="var(--color-good)" fillOpacity="0.26" stroke="var(--color-good)" />
            <text x="210" y="38" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">L1 Hit Base: 4.00 cyc (68.7%)</text>
            <rect x="404" y="20" width="70" height="28" rx="3" fill="var(--color-trace-bl)" fillOpacity="0.28" stroke="var(--color-trace-bl)" />
            <text x="439" y="38" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">L2: 0.70</text>
            <rect x="478" y="20" width="60" height="28" rx="3" fill="var(--color-accent)" fillOpacity="0.28" stroke="var(--color-accent)" />
            <text x="508" y="38" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">L3: 0.53</text>
            <rect x="542" y="20" width="76" height="28" rx="3" fill="var(--color-bad)" fillOpacity="0.28" stroke="var(--color-bad)" />
            <text x="580" y="38" textAnchor="middle" fill="var(--color-bad)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">DRAM: 0.60</text>
            <text x="320" y="66" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              Only 0.375% global DRAM miss rate (0.05×0.25×0.30) contributes +0.60 cyc to every single load!
            </text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Serial Pointer-Chase AMAT (MLP=1) vs. Overlapped OoO AMAT (MLP=4)">
          <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="AMAT with MLP overlap">
            <text x="16" y="34" fill="var(--color-bad)" fontSize="10" fontFamily="IBM Plex Mono, monospace">MLP=1 (Serial):</text>
            <rect x="130" y="18" width="110" height="22" rx="3" fill="var(--color-bad)" opacity="0.22" stroke="var(--color-bad)" />
            <rect x="244" y="18" width="110" height="22" rx="3" fill="var(--color-bad)" opacity="0.22" stroke="var(--color-bad)" />
            <rect x="358" y="18" width="110" height="22" rx="3" fill="var(--color-bad)" opacity="0.22" stroke="var(--color-bad)" />
            <rect x="472" y="18" width="110" height="22" rx="3" fill="var(--color-bad)" opacity="0.22" stroke="var(--color-bad)" />
            <text x="356" y="33" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">4 × 160 cyc = 640 cyc total</text>

            <text x="16" y="84" fill="var(--color-good)" fontSize="10" fontFamily="IBM Plex Mono, monospace">MLP=4 (OoO):</text>
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} x={130 + i * 10} y={58 + i * 12} width="110" height="10" rx="2" fill="var(--color-good)" opacity="0.3" stroke="var(--color-good)" />
            ))}
            <text x="390" y="84" fill="var(--color-good)" fontSize="10" fontFamily="IBM Plex Mono, monospace">~175 cyc wall time (3.6× speed-up)</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="AMAT optimization levers"
          headers={["Knob", "Target Term", "Side Effect", "Silicon Verdict"]}
          rows={[
            ["Shrink L1 to hit 3 cyc", "t_L1 ↓", "MR_L1 ↑", "Rarely wins above 3.5 GHz; 4-cyc 32–48 KB wins"],
            ["Add L2 + L3", "MissPenalty ↓", "Die area ↑, snoop traffic ↑", "Mandatory in all multi-core processors"],
            ["Deepen ROB + MSHRs", "MLP ↑ (divides penalty)", "Wakeup/CAM power ↑", "Key differentiator of Apple/Zen/Golden Cove"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Never plug local miss rates directly into CPU-level CPI without multiplying by upper-level miss rates.",
            "Measure real MLP using Little’s Law (`avg_active_MSHRs`) rather than assuming MLP=1.",
            "Verify queuing latency under bandwidth saturation is added to bare no-load DRAM latency.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}
