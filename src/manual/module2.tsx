import { Callout, Chapter, Checklist, DiagramFrame, Equation, Layer, Matrix } from "@/manual/ui";
import { AddrSlicerLab } from "@/manual/AddrSlicerLab";

export function Module2() {
  return (
    <>
      <header id="m2" className="scroll-mt-24 mt-14 mb-8 max-w-3xl">
        <p className="font-mono text-xs tracking-[0.14em] text-accent uppercase">Module 2 · Topics 08–17 · How Caches Store Data</p>
        <h2 className="mt-1 text-3xl font-semibold tracking-tight">Cache Fundamentals</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Learn how a CPU turns raw memory into an organized lookup table. You will see how caches slice binary addresses into Tag, Index, and Offset bits, track data with Valid and Dirty bits, and choose between direct-mapped, fully associative, and set-associative layouts.
        </p>
      </header>
      <Topic8 />
      <Topic9 />
      <Topic10 />
      <Topic11 />
      <Topic12 />
      <AddrSlicerLab />
      <Topic13 />
      <Topic14 />
      <Topic15 />
      <Topic16 />
      <Topic17 />
    </>
  );
}

function Topic8() {
  return (
    <Chapter
      id="t08"
      n={8}
      title="Cache architecture"
      kicker="Control path vs. Data path, Tag RAM, Data RAM, Status arrays, Sense amps, and Way-select MUXes."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          An SRAM macro only answers to a physical row and column number; it has no idea what a 40-bit physical address means. A cache wraps SRAM macros inside a hardware associative lookup machine so that a sparse 1 TB physical address space can dynamically inhabit 32 KB of fast on-die storage without software intervention on every load.
        </p>
        <p>
          To hit in 3–4 clock cycles at 4+ GHz, the microarchitecture splits cleanly into a <strong>control path</strong> (deciding <em>whether</em> and <em>where</em> a line lives) and a <strong>data path</strong> (delivering the aligned 64-bit or 512-bit operand to the execution cluster). Putting those two paths on unequal critical-path budgets is the core physical design problem of L1 caches.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Tag RAM &amp; Status Array.</strong> Indexed by the set bits on the rising edge of clock cycle T0, the Tag RAM wordline activates N ways simultaneously (e.g., 8 ways). Each way outputs a physical tag plus status bits (Valid, Dirty, Coherence State, Tag Parity). Sense amps resolve the small-signal bitline delta into full-rail CMOS levels in T1, feeding N parallel multi-bit XOR comparator trees against the incoming address tag.
        </p>
        <p>
          <strong>Data RAM &amp; Way-Select MUX.</strong> In a speculative parallel L1, the Data RAM fires at the same clock edge as the Tag RAM across all N ways (or predicted way). Each way drives its sense-amp output onto an internal 64-byte or 32-byte bus feeding an N:1 transmission-gate or tri-state way-select MUX. The one-hot hit vector from the Tag comparators arrives at the MUX select pins just as the Data sense amps finish resolving.
        </p>
        <p>
          <strong>Control FSM &amp; Replacement Array.</strong> A separate state array holds PLRU/SRRIP age bits, updated on hits and read on misses. When all comparators output zero (HitVec = 8’b0), the control path suppresses register writeback, cancels dependent speculative instructions via the replay queue, and allocates an MSHR.
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>One-hot hit invariant.</strong> Under normal operation, at most one comparator may assert for a given lookup. If a soft error or stale alias causes two ways in the same set to hold identical valid tags (a “multi-hit” fault), a transmission-gate way-MUX shorts two opposing drivers together, causing crowbar current and corrupt data. Production L1 caches include an OR-reduction/multi-hit parity detector that traps to machine-check or invalidates the set.
        </p>
        <p>
          <strong>Timing alignment between Tag and Data.</strong> Tag macros are narrower (e.g., 28 bits × 8 ways = 224 bits/row) than Data macros (512 bits × 8 ways = 4096 bits/row), so Tag sense amps often finish earlier—giving the XOR comparator tree ~120 ps to compute the one-hot select before the Data sense amps settle at the MUX.
        </p>
        <Callout kind="warning" title="Multi-hit MUX contention">
          <p>
            Never use unguarded tri-state or pass-gate MUXes driven directly by raw comparator outputs without a priority or one-hot qualification gate—an X-state or dual-tag bug on reset will burn metal.
          </p>
        </Callout>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.8 — Critical Hit Path Delay"
          expr="t_hit = t_dec + max(t_tag_arr + t_cmp, t_data_arr) + t_way_mux + t_align"
          note="In a balanced parallel L1D, Tag read + XOR compare is timed to match Data array access so the way-MUX sees zero setup stall."
        />
        <p>
          <strong>Worked 3 nm 32 KB 8-way L1D budget (4.0 GHz = 250 ps/cycle):</strong> Address Gen completes in cycle 0; Set Decode (6-to-64 predecode + WL RC) = 85 ps; Tag Array read = 135 ps; 28-bit XOR + AND tree = 75 ps (total control = 295 ps); Data Array read = 270 ps; 8:1 Way-MUX + byte-rotate aligner = 110 ps; Bypass to ALU = 80 ps. Total AGU-to-ALU load-use = 3–4 cycles (~750–1000 ps).
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Parallel Tag/Data Lookup & One-Hot Way-Select MUX">
          <svg viewBox="0 0 640 210" className="h-auto w-full" role="img" aria-label="Cache datapath and control path">
            <rect x="20" y="20" width="120" height="44" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="80" y="46" textAnchor="middle" fill="var(--color-fg)" fontSize="11" fontFamily="IBM Plex Mono, monospace">PA [39:0]</text>
            <path d="M140 34 H210" stroke="var(--color-trace-q)" strokeWidth="2" />
            <path d="M140 50 H180 V135 H210" stroke="var(--color-trace-bl)" strokeWidth="2" fill="none" />
            <rect x="210" y="16" width="140" height="58" rx="4" fill="var(--color-bg)" stroke="var(--color-trace-q)" />
            <text x="280" y="42" textAnchor="middle" fill="var(--color-fg)" fontSize="11" fontFamily="IBM Plex Mono, monospace">Tag + Status RAM</text>
            <text x="280" y="58" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">8 ways × 28b</text>
            <rect x="210" y="106" width="140" height="68" rx="4" fill="var(--color-bg)" stroke="var(--color-trace-bl)" />
            <text x="280" y="136" textAnchor="middle" fill="var(--color-fg)" fontSize="11" fontFamily="IBM Plex Mono, monospace">Data RAM</text>
            <text x="280" y="152" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">8 ways × 64 B</text>
            <rect x="390" y="20" width="100" height="50" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="440" y="49" textAnchor="middle" fill="var(--color-good)" fontSize="11" fontFamily="IBM Plex Mono, monospace">8× XOR Cmp</text>
            <line x1="350" y1="45" x2="390" y2="45" stroke="var(--color-trace-q)" strokeWidth="2" />
            <polygon points="410,108 470,120 470,160 410,172" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="440" y="144" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">8:1 MUX</text>
            <line x1="350" y1="140" x2="410" y2="140" stroke="var(--color-trace-bl)" strokeWidth="2" />
            <line x1="440" y1="70" x2="440" y2="114" stroke="var(--color-good)" strokeWidth="2" />
            <line x1="470" y1="140" x2="540" y2="140" stroke="var(--color-accent)" strokeWidth="2" />
            <rect x="540" y="118" width="84" height="44" rx="4" fill="var(--color-bg)" stroke="var(--color-border)" />
            <text x="582" y="144" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Aligner→RF</text>
            <text x="440" y="196" textAnchor="middle" fill="var(--color-muted)" fontSize="10" fontFamily="IBM Plex Mono, monospace">One-hot HitVec gates Way-MUX; OR(HitVec)=0 triggers Miss/Replay</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Cache lookup datapath topologies"
          headers={["Topology", "Hit latency", "Dynamic energy", "Where used"]}
          rows={[
            ["Parallel Tag + Data", "Lowest (3–4 cyc)", "High (reads N ways of Data)", "High-perf L1D (Zen, Golden Cove)"],
            ["Way-Predicted Parallel", "Lowest on pred hit (+1–2 cyc mispred)", "Low (1 Data way read)", "ARM Cortex-A/X, mobile cores"],
            ["Phased / Serial Tag→Data", "+1–2 cycles", "Lowest (only winning way read)", "L2, L3, low-power microcontrollers"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Assert one-hot property ($onehot0(hit_vec)) on every active Tag lookup cycle in formal/SVA.",
            "Verify Data RAM write-enable and Way-MUX select cannot race during back-to-back store-drain + load cycles.",
            "Confirm miss path cancels speculative load wake-up before the dependent ALU enters Execute.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic9() {
  return (
    <Chapter
      id="t09"
      n={9}
      title="Cache line, block, word and byte"
      kicker="Spatial granularity trade-offs, internal fragmentation, bandwidth waste vs. tag overhead, and critical word."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Tracking validity and tags for every single byte in a 32 KB L1 would require a 4-byte tag per 1 byte of data—400% metadata overhead. Grouping contiguous bytes into a single <strong>cache block (cache line)</strong> amortizes one tag entry across 64 bytes (512 bits) and exploits spatial locality by fetching neighbors in one DRAM burst.
        </p>
        <p>
          Yet making the line too large (256 B or 512 B) triggers <strong>internal fragmentation</strong>: pointer-chasing workloads pull hundreds of untouched bytes across the NoC and DRAM pins, wasting power, polluting capacity, and amplifying false sharing.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Hierarchy of granularities.</strong> A <em>byte</em> (8 bits) is the ISA minimum addressable atom; a <em>word</em> (32-bit or 64-bit) is the natural ALU/register transfer width; a <em>sector</em> or <em>sub-block</em> (16–32 B) is an optional validity sub-unit; and a <em>cache line</em> (64 B on modern x86/ARM/RISC-V, 128 B on Apple Silicon M-series L1/L2) is the coherence and tag-allocation unit.
        </p>
        <p>
          <strong>Byte-enable and rotate networks.</strong> Inside the L1D Data RAM, a 64 B line is typically stored across 8 interleaved 64-bit banks or two 256-bit halves. On a load, the block offset bits [5:0] control a barrel shifter/byte-rotator that places the requested byte, halfword, word, or AVX-512 vector onto LSB-aligned register lanes, followed by sign/zero extension. On a store, byte-offset decoding generates a 64-bit write byte-enable mask (<code className="font-mono text-[0.88em]">wstrb[63:0]</code>) so only the touched bytes flip inside the SRAM macro.
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Unaligned / split-line loads.</strong> A 64-bit load at address <code className="font-mono text-[0.88em]">0x...3D</code> spans bytes <code className="font-mono text-[0.88em]">0x3D..0x44</code>, crossing the 64 B boundary at <code className="font-mono text-[0.88em]">0x40</code>. Hardware must split this into two distinct cache accesses (Line N and Line N+1), merge the two byte slices in a load-merge latch, and handle the nightmare case where Line N hits in L1 while Line N+1 misses in L1 or faults on a 4 KB page boundary!
        </p>
        <p>
          <strong>Sectoring vs. full lines.</strong> Some GPUs and older CPUs attach 4 valid bits to a 128 B tag (four 32 B sectors) to cut tag SRAM area while avoiding 128 B DRAM over-fetch on sparse accesses.
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.9 — Tag Metadata Overhead Ratio"
          expr="Overhead = (T_bits + S_bits) / (8 · B)"
          note="Where B is line size in bytes, T_bits is tag width, and S_bits is status/ECC bits per tag."
        />
        <p>
          <strong>Worked comparison (40-bit PA, 32 KB 8-way L1D, 4 status bits + 1 parity bit):</strong><br />
          • At <strong>B = 16 B</strong>: 256 sets × 8 ways = 2048 lines. Index = 8b, Offset = 4b, Tag = 28b. Metadata/line = 33b / 128b = <strong>25.8%</strong>.<br />
          • At <strong>B = 64 B</strong>: 64 sets × 8 ways = 512 lines. Index = 6b, Offset = 6b, Tag = 28b. Metadata/line = 33b / 512b = <strong>6.45%</strong>.<br />
          • At <strong>B = 256 B</strong>: Metadata drops to 1.6%, but an 8-byte random pointer read wastes <strong>96.9%</strong> of refill bus bandwidth (248 wasted bytes).
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="64-Byte Cache Line Sub-Structure & Critical-Word Slice">
          <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="64-byte cache line breakdown">
            {Array.from({ length: 8 }, (_, i) => {
              const x = 16 + i * 76;
              const isCrit = i === 3;
              return (
                <g key={i}>
                  <rect
                    x={x}
                    y={26}
                    width="72"
                    height="46"
                    rx="4"
                    fill={isCrit ? "var(--color-accent)" : "var(--color-surface-2)"}
                    stroke={isCrit ? "var(--color-accent)" : "var(--color-border)"}
                  />
                  <text
                    x={x + 36}
                    y={48}
                    textAnchor="middle"
                    fill={isCrit ? "var(--color-accent-fg)" : "var(--color-fg)"}
                    fontSize="10"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    DW{i} (8B)
                  </text>
                  <text
                    x={x + 36}
                    y={64}
                    textAnchor="middle"
                    fill={isCrit ? "var(--color-accent-fg)" : "var(--color-muted)"}
                    fontSize="8"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    +{i * 8}..+{i * 8 + 7}
                  </text>
                </g>
              );
            })}
            <text x="280" y="96" textAnchor="middle" fill="var(--color-accent)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              ↑ Critical Doubleword (+0x18) delivered first on refill beat 0
            </text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Cache line size across industry cores"
          headers={["Line Size", "Pros", "Cons", "Real Silicon"]}
          rows={[
            ["32 B", "Low false sharing, tight sparse streaming", "2× tag area, misses spatial bursts", "Embedded Cortex-M, older GPUs"],
            ["64 B", "Matches DDR5 BL16 (8B×8=64B) burst natively", "Moderate false sharing on unpadded structs", "x86 Zen/Golden Cove, ARM Neoverse"],
            ["128 B", "Halves tag SRAM & coherence directory size", "Higher miss traffic on random graphs", "Apple M-series (L1/L2), IBM POWER"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify split-line unaligned loads lock or track both Line N and Line N+1 cleanly across page boundaries.",
            "Confirm byte-enable write masks align accurately for 1B, 2B, 4B, 8B, 16B, 32B, and 64B stores.",
            "Check that cache-line size aligns cleanly with memory controller burst length (BL × bus_width).",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic10() {
  return (
    <Chapter
      id="t10"
      n={10}
      title="Tag RAM and Data RAM"
      kicker="Physical SRAM macro aspect ratios, parallel tag-data lookup vs. phased/serial access for low power."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          In RTL, a cache looks like a neat array of structs (<code>&lbrace;tag, valid, dirty, data[511:0]&rbrace;</code>). On a real silicon floorplan, putting Tag and Data inside one monolithic SRAM macro is physically disastrous: the wordlines become too long (huge RC delay), the aspect ratio becomes an unroutable ribbon, and you cannot separately optimize Tag comparators right at the sense-amp outputs.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Physical Macro Aspect Ratios.</strong> A foundry SRAM compiler builds rectangular sub-arrays (typical column heights 64–256 rows to bound bitline capacitance). For a 32 KB 8-way L1D (64 sets, 512 B/set), the Data RAM is split into e.g. 4 or 8 banked macros with column muxing (<code className="font-mono text-[0.88em]">col_mux = 4</code> or <code className="font-mono text-[0.88em]">8</code>), yielding ~128 rows × 256 columns per macro. Meanwhile, the Tag RAM holds 64 sets × 8 ways × ~30 bits = 15,360 bits—small enough to sit in a tight macro right next to the XOR comparator logic and TLB.
        </p>
        <p>
          <strong>Parallel vs. Phased Lookup.</strong> In <em>parallel lookup</em>, both Tag RAM and Data RAM assert wordlines at cycle 0. Data sense amps fire across all 8 ways even though 7 of those ways belong to unrelated addresses—burning 87.5% of Data array dynamic power on reads. In <em>phased (serial) lookup</em> (standard in L2 and L3), cycle 0 reads only the Tag RAM; only the single winning way’s Data bank receives a wordline/column-select pulse in cycle 1–2.
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Tag-Data write skew on stores.</strong> A store instruction cannot safely write Data RAM in the same cycle it checks the Tag RAM unless it has already confirmed hit ownership! Otherwise, a store miss would overwrite an innocent victim way’s data. Therefore, stores execute in two phases: Tag lookup (probe) in Execute/Commit, followed by Data RAM write in a buffered drain slot after the Tag hit is confirmed.
        </p>
        <p>
          <strong>Read-modify-write for ECC on sub-line stores.</strong> If Data RAM uses 64-bit SECDED ECC words, an 8-bit byte store must either read the old 64-bit word, merge 1 byte, recompute 8 ECC check bits, and write back—or wait in a Write-Combining Buffer.
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.10 — Parallel vs. Phased Dynamic Read Energy"
          expr="E_parallel = E_tag + N · E_data_way   vs.   E_phased = E_tag + (1 · E_data_way if hit else 0)"
          note="Phased lookup cuts Data RAM dynamic energy by roughly N× (and saves 100% on misses) at the cost of Tag-to-Data serial latency."
        />
        <p>
          <strong>Worked 8-way L2 example (512 KB, 64 B line, 1024 sets):</strong> Suppose one Tag probe costs 6 pJ and reading one 64 B way of Data RAM costs 18 pJ. Parallel lookup burns 6 + 8×18 = <strong>150 pJ</strong> per access. Phased lookup burns 6 + 18 = <strong>24 pJ</strong> on a hit (6.25× energy reduction) and only 6 pJ on a miss—which is why no principal architect ever runs an 8-way or 16-way L2/L3 with parallel Data activation.
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Parallel L1 Timing vs. Phased L2/L3 Timing">
          <svg viewBox="0 0 640 150" className="h-auto w-full" role="img" aria-label="Parallel vs phased lookup timing">
            <text x="16" y="28" fill="var(--color-accent)" fontSize="11" fontFamily="IBM Plex Mono, monospace">L1D (Parallel)</text>
            <rect x="140" y="14" width="120" height="22" rx="3" fill="var(--color-surface-2)" stroke="var(--color-trace-q)" />
            <text x="200" y="29" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Tag Read + XOR</text>
            <rect x="140" y="40" width="120" height="22" rx="3" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
            <text x="200" y="55" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">All N Data Ways</text>
            <rect x="266" y="26" width="90" height="24" rx="3" fill="var(--color-good)" opacity="0.2" stroke="var(--color-good)" />
            <text x="311" y="42" textAnchor="middle" fill="var(--color-good)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Way MUX</text>

            <text x="16" y="106" fill="var(--color-trace-bl)" fontSize="11" fontFamily="IBM Plex Mono, monospace">L2/L3 (Phased)</text>
            <rect x="140" y="90" width="120" height="22" rx="3" fill="var(--color-surface-2)" stroke="var(--color-trace-q)" />
            <text x="200" y="105" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Tag Read + XOR</text>
            <rect x="268" y="90" width="130" height="22" rx="3" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
            <text x="333" y="105" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">1 Winning Data Way</text>
            <rect x="406" y="90" width="90" height="22" rx="3" fill="var(--color-good)" opacity="0.2" stroke="var(--color-good)" />
            <text x="451" y="105" textAnchor="middle" fill="var(--color-good)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Drive NoC</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Tag/Data macro floorplan trade-offs"
          headers={["Design Choice", "Area / Wire Impact", "Power Impact", "Timing Impact"]}
          rows={[
            ["Dedicated Tag Macro", "Extra macro periphery & guard ring", "Lowers Tag bitline C", "Fastest XOR setup margin"],
            ["Unified Tag+Data Macro", "Higher density for tiny caches", "Forces parallel activation", "Longer wordline RC"],
            ["Banked Data Macros", "More routing channels", "Only 1 bank wakes per word load", "Allows 2R/1W banking without 8T cells"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Ensure Tag and Data macros share identical set-index decode polarity and reset state.",
            "Verify store probes never assert Data RAM write-enable before Tag hit + coherence permission settle.",
            "Check physical clock-tree skew between Tag macro and Data macro launch flops.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic11() {
  return (
    <Chapter
      id="t11"
      n={11}
      title="Valid bit and dirty bit"
      kicker="Cold-start initialization, flash-clear circuits, coherence invalidations, and write-back tracking."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          When silicon powers up, cross-coupled 6T SRAM cells settle into random garbage states driven by local threshold voltage mismatch (V<sub>th</sub>). Even if the Tag bits happen by sheer coincidence to match a boot address <code className="font-mono text-[0.88em]">0x0000_0000</code>, the Data array holds electrical noise. A <strong>Valid bit</strong> (<code className="font-mono text-[0.88em]">V</code>) separates initialized architectural state from power-on entropy, while a <strong>Dirty bit</strong> (<code className="font-mono text-[0.88em]">D</code>) separates lines that match lower memory from lines modified solely inside this cache.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Flash-clear &amp; Reset Scrubbing.</strong> Large Tag SRAM arrays do not have an asynchronous <code className="font-mono text-[0.88em]">reset</code> transistor on every 6T bitcell—adding a reset FET to every cell bloats area by ~20%. Instead, Valid bits often live in either (a) a small custom <strong>flash-clear SRAM</strong> with a shared <code className="font-mono text-[0.88em]">FLASH_CLR</code> wordline pulling all <code className="font-mono text-[0.88em]">V</code> nodes to <code className="font-mono text-[0.88em]">VSS</code> in 1–4 cycles, or (b) standard flip-flop arrays / finite-state reset walk where an initialization counter steps through sets <code className="font-mono text-[0.88em]">0..S-1</code> writing <code className="font-mono text-[0.88em]">V=0</code> before releasing the core from reset.
        </p>
        <p>
          <strong>Dirty Bit Separation.</strong> In modern multi-ported caches, <code className="font-mono text-[0.88em]">V</code> and <code className="font-mono text-[0.88em]">D</code> are frequently stored in separate arrays or flops from the immutable <code className="font-mono text-[0.88em]">Tag</code> bits! Why? Because a store hit updates <code className="font-mono text-[0.88em]">D=1</code> without rewriting the 28-bit Tag, and an external coherence snoop invalidation must clear <code className="font-mono text-[0.88em]">V=0</code> without disturbing <code className="font-mono text-[0.88em]">D</code> while a dirty eviction is draining.
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Invalidation of a Dirty Line.</strong> If a snoop (<code className="font-mono text-[0.88em]">SnpUnique</code> or <code className="font-mono text-[0.88em]">CLFLUSH</code>) hits a line with <code className="font-mono text-[0.88em]">V=1, D=1</code>, clearing <code className="font-mono text-[0.88em]">V=0</code> without writing the dirty data back to memory/requestor destroys committed program state! The cache controller must atomically transition <code className="font-mono text-[0.88em]">(V=1, D=1) → (V=0, D=0)</code> while transferring the 64 B payload into a Snoop/Writeback buffer.
        </p>
        <p>
          <strong>Parity/ECC on Status Bits.</strong> A single alpha-particle flip turning <code className="font-mono text-[0.88em]">V: 0 → 1</code> causes a false hit on uninitialized tag garbage; flipping <code className="font-mono text-[0.88em]">D: 1 → 0</code> silently loses a store on eviction. Therefore, Valid and Dirty bits are protected by Tag parity or dedicated duplication.
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.11 — Reset Walk Latency vs. Flash Clear"
          expr="T_walk = N_sets / N_ports_init   cycles"
          note="A 64-set L1D clears in 64 cycles (negligible at boot); a 65,536-set 32 MB L3 takes 65K cycles unless multi-banked or banked-parallel."
        />
        <p>
          <strong>Worked 32 MB L3 Reset Walk:</strong> 32 MB / 64 B = 524,288 lines across 16 ways = 32,768 sets, split across 8 slices (4,096 sets/slice). If each slice walks its sets at 1 set/cycle after <code className="font-mono text-[0.88em]">PLL_LOCK</code>, all 8 slices finish in <strong>4,096 cycles (~1.3 µs at 3 GHz)</strong>—zero custom flash-clear bitcell needed.
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="(V, D) State Lifecycle & Snoop Hazard">
          <svg viewBox="0 0 640 130" className="h-auto w-full" role="img" aria-label="Valid and Dirty state transitions">
            <rect x="24" y="40" width="120" height="48" rx="6" fill="var(--color-bg)" stroke="var(--color-border)" />
            <text x="84" y="62" textAnchor="middle" fill="var(--color-muted)" fontSize="11" fontFamily="IBM Plex Mono, monospace">V=0, D=0</text>
            <text x="84" y="78" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Invalid</text>

            <rect x="248" y="40" width="130" height="48" rx="6" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="313" y="62" textAnchor="middle" fill="var(--color-good)" fontSize="11" fontFamily="IBM Plex Mono, monospace">V=1, D=0</text>
            <text x="313" y="78" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Valid Clean</text>

            <rect x="484" y="40" width="130" height="48" rx="6" fill="var(--color-surface-2)" stroke="var(--color-bad)" />
            <text x="549" y="62" textAnchor="middle" fill="var(--color-bad)" fontSize="11" fontFamily="IBM Plex Mono, monospace">V=1, D=1</text>
            <text x="549" y="78" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Valid Dirty</text>

            <path d="M144 56 H248" stroke="var(--color-good)" strokeWidth="1.8" />
            <text x="196" y="50" textAnchor="middle" fill="var(--color-good)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Read Fill</text>
            <path d="M378 56 H484" stroke="var(--color-bad)" strokeWidth="1.8" />
            <text x="431" y="50" textAnchor="middle" fill="var(--color-bad)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Store Hit</text>
            <path d="M549 88 V112 H84 V88" fill="none" stroke="var(--color-accent)" strokeWidth="1.6" strokeDasharray="4 2" />
            <text x="316" y="106" textAnchor="middle" fill="var(--color-accent)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Evict / SnpUnique → MUST Writeback 64B before V←0</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Valid/Dirty implementation choices"
          headers={["Mechanism", "Area Cost", "Reset Latency", "Power / Verification"]}
          rows={[
            ["Flop Array (V, D)", "High (~10× SRAM area)", "1 cycle async reset", "Fastest reset, great for small L1 tags"],
            ["Custom Flash-Clear SRAM", "Medium (+15–20% cell area)", "1–2 cycles", "Requires custom foundry bitcell DRC sign-off"],
            ["Standard 6T + Reset FSM Walk", "Lowest (standard compiler)", "O(N_sets) cycles", "Zero custom cell risk; blocks core boot briefly"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify cache controller blocks all CPU/snoop requests until reset-walk completion flag asserts.",
            "Confirm an invalidation or eviction of a (V=1, D=1) line never drops the payload without a WriteBack or forward.",
            "Check that Valid=0 suppresses all tag matches even if Tag bits match by coincidence.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic12() {
  return (
    <Chapter
      id="t12"
      n={12}
      title="Tag, index and offset"
      kicker="Byte offset, word/bank offset, set index, and tag bits — exact bit-slice partitioning."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          An address is a flat 40-bit or 48-bit integer. To locate a line without searching every entry in the cache, hardware slices that integer into three non-overlapping bit fields—with the critical spatial-locality bits placed in the middle (Set Index) rather than the top, so sequential addresses walk smoothly across sets instead of thrashing one single set.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Bit-Slice Partitioning (LSB → MSB):</strong><br />
          1. <strong>Block Offset [<code className="font-mono text-[0.88em]">b-1 : 0</code>]:</strong> Selects the byte within the B-byte cache line (b = log₂ B). Often subdivided into <em>Word/Bank Offset</em> [<code className="font-mono text-[0.88em]">b-1 : 3</code>] (selecting the 64-bit word/bank) and <em>Byte-in-Word Offset</em> [<code className="font-mono text-[0.88em]">2 : 0</code>] (controlling byte-lane rotators and store byte-masks).<br />
          2. <strong>Set Index [<code className="font-mono text-[0.88em]">b+s-1 : b</code>]:</strong> Feeds the row predecoder (s = log₂ S, where S = Capacity / (B · W)). Placing Index immediately above Block Offset ensures that consecutive 64 B lines map to consecutive sets <code className="font-mono text-[0.88em]">0, 1, 2, ..., S-1</code>.<br />
          3. <strong>Tag [<code className="font-mono text-[0.88em]">P-1 : b+s</code>]:</strong> The upper P - (b + s) bits that disambiguate which of the 2<sup>P - (b+s)</sup> aliases currently owns that slot. Stored in Tag RAM and wired to XOR comparators.
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Non-power-of-two caches &amp; XOR hashing.</strong> What if an L3 slice is 3 MB or 12-way? 3 MB / 12 ways = 256 KB per way = 4096 sets (still a power of two!). But if S is non-power-of-two (rare, e.g. 6 MB 16-way = 6144 sets), you need modulo-3 arithmetic—costing precious gate delays. For power-of-two sets, stride-2<sup>k</sup> access patterns (e.g. stepping a matrix column by 4096 B) still map every access to Set 0! High-end L2/L3 caches defeat this via <strong>XOR index hashing</strong> (XORing upper tag bits into the set index) and slice-hash functions.
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.12 — Exact Bit-Field Widths"
          expr="b = log2(LineBytes)   |   s = log2(Capacity / (LineBytes · Ways))   |   t = PA_bits - s - b"
          note="Every bit of the physical address belongs to exactly one field: t + s + b = PA_bits."
        />
        <p>
          <strong>Worked Silicon Example:</strong> PA = <code className="font-mono text-[0.88em]">0x00_004F_A128</code> (40-bit PA), 32 KB 8-way L1D, 64 B line.<br />
          • b = log₂(64) = 6 bits → <code className="font-mono text-[0.88em]">PA[5:0]</code> = <code className="font-mono text-[0.88em]">101000</code> (<code className="font-mono text-[0.88em]">0x28</code> = byte 40, Doubleword 5 +0B).<br />
          • S = 32768 / (64 × 8) = 64 sets → s = log₂(64) = 6 bits → <code className="font-mono text-[0.88em]">PA[11:6]</code> = <code className="font-mono text-[0.88em]">000100</code> (Set #4).<br />
          • t = 40 - 6 - 6 = 28 bits → <code className="font-mono text-[0.88em]">PA[39:12]</code> = <code className="font-mono text-[0.88em]">0x00004FA</code>.<br />
          • Notice that <code className="font-mono text-[0.88em]">b + s = 12</code> bits—matching a 4 KB page offset (<code className="font-mono text-[0.88em]">4096 B = 2^12</code>). That exact equality is why 32 KB 8-way is the classic VIPT L1 sweet spot!
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <p>
          Use the <strong>Address Bit-Slicer &amp; Tag Matcher Lab</strong> immediately below to test 40-bit hex addresses across 16–128 KB caches, 32–128 B lines, and 1-way through Fully Associative configurations.
        </p>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Indexing scheme comparison"
          headers={["Indexing Method", "Latency", "Conflict Resistance", "Silicon Notes"]}
          rows={[
            ["Direct Bit-Slice PA[b+s-1:b]", "0 gate delays", "Vulnerable to 2^k stride thrash", "Standard for L1 (VIPT timing budget)"],
            ["XOR-Folded Set Index", "+1–2 XOR gates", "Breaks power-of-2 stride conflicts", "Common in L2 and shared L3 slices"],
            ["Polynomial Slice Hash", "+4–6 XOR gates", "Uniform distribution across mesh stops", "Intel/AMD L3 ring/mesh slice hashing"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify t + s + b == PA_WIDTH with zero bit gaps or overlaps.",
            "Confirm zero-bit index case (s = 0) works cleanly when switching a macro to Fully Associative.",
            "Check that XOR index hashing is bijective per tag-set pair so two distinct lines never lose uniqueness.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic13() {
  return (
    <Chapter
      id="t13"
      n={13}
      title="Cache size and address calculations"
      kicker="Data capacity vs. total physical SRAM bit overhead including Tag, Valid, Dirty, ECC, and LRU bits."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Marketing calls a cache “32 KB” or “2 MB,” counting only the architectural Data RAM payload. In physical layout, every line carries Tag, Valid, Dirty, coherence state, replacement age bits, and SECDED ECC bits. Ignoring metadata causes floorplan overruns of 12–25% and blows SRAM compiler area budgets.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Exact Bit Accounting per Way vs. per Set.</strong> Per-way bits are multiplied by S × W: Data bits (8B), Tag bits (t), Valid (1), Dirty (1, or encoded into a 3-bit MOESI state), Tag Parity (1), and Data ECC (typically 8 bits per 64-bit word = 8 × (B/8) = B bits, i.e., 12.5% Data overhead!). Per-set bits are multiplied only by S: Tree-PLRU requires W - 1 bits per set, while true LRU requires W log₂ W or W(W-1)/2 matrix bits per set.
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Way-Count vs. Metadata Explosion.</strong> Doubling associativity while holding capacity constant halves S and adds 1 bit to every single Tag in the cache! For a 32 KB 64 B cache: going from 1-way to 8-way increases every tag by 3 bits (512 lines × 3 = 1,536 extra tag bits) and adds 7 PLRU bits/set, while shrinking the decoder height by 8×.
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.13 — Total Physical SRAM Bits"
          expr="Bits_total = S · [ W · (8B + t + V + D + Coh + ECC_data + ECC_tag) + Repl_set ]"
          note="Never confuse architectural capacity (S · W · B bytes) with physical SRAM compiler macro bits."
        />
        <p>
          <strong>Worked Silicon Example: 64 KB, 8-way, 64 B line, 44-bit PA, SECDED ECC (8b per 64b word), 3b MOESI state, 1b Tag Parity, Tree-PLRU:</strong><br />
          • S = 65536 / (64 × 8) = 128 sets; b = 6, s = 7, t = 44 - 7 - 6 = 31 bits.<br />
          • Data per line = 64 × 8 = 512 bits. Data ECC = 8 × 8 = 64 bits.<br />
          • Tag + Status per line = 31 (Tag) + 3 (MOESI) + 1 (TagPar) = 35 bits.<br />
          • Per-set PLRU = W - 1 = 7 bits.<br />
          • Total bits = 128 × [8 × (512 + 64 + 35) + 7] = 128 × 4895 = <strong>626,560 bits</strong> (~76.48 KB physical SRAM for a “64 KB” cache = <strong>19.5% physical overhead</strong>).
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Physical Bit Anatomy of One 8-Way Set (4,895 bits total)">
          <svg viewBox="0 0 640 110" className="h-auto w-full" role="img" aria-label="Physical SRAM bit budget per set">
            <rect x="16" y="30" width="410" height="44" rx="4" fill="var(--color-trace-bl)" opacity="0.22" stroke="var(--color-trace-bl)" />
            <text x="221" y="56" textAnchor="middle" fill="var(--color-fg)" fontSize="11" fontFamily="IBM Plex Mono, monospace">Data Payload (4096b · 83.7%)</text>
            <rect x="430" y="30" width="84" height="44" rx="4" fill="var(--color-bad)" opacity="0.2" stroke="var(--color-bad)" />
            <text x="472" y="56" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">ECC (512b)</text>
            <rect x="518" y="30" width="82" height="44" rx="4" fill="var(--color-accent)" opacity="0.25" stroke="var(--color-accent)" />
            <text x="559" y="56" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Tag+St (280b)</text>
            <rect x="604" y="30" width="22" height="44" rx="4" fill="var(--color-good)" opacity="0.3" stroke="var(--color-good)" />
            <text x="615" y="92" textAnchor="end" fill="var(--color-good)" fontSize="9" fontFamily="IBM Plex Mono, monospace">PLRU (7b)</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Metadata overhead levers"
          headers={["Lever", "Bit Savings", "Penalty", "Verdict"]}
          rows={[
            ["Parity instead of SECDED on Clean L1", "Saves 56b/line (11%)", "Must invalidate & refetch on error", "Used in L1I and write-through L1D"],
            ["128 B line instead of 64 B", "Halves Tag+Status bits", "Higher miss fill bytes", "Worth it in high-capacity L2/L3"],
            ["64-bit ECC granule vs 32-bit", "Cuts ECC from 22% to 12.5%", "Sub-64b stores require RMW", "Standard 64-bit ECC on L2/L3"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Include ECC, Tag parity, coherence bits, and replacement bits in early SRAM macro area estimates.",
            "Verify per-set bits (PLRU/SRRIP) scale with S, not S × W, in floorplan spreadsheets.",
            "Confirm macro width aligns cleanly with foundry SRAM compiler word-width increments.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic14() {
  return (
    <Chapter
      id="t14"
      n={14}
      title="Direct-mapped cache"
      kicker="1-way direct indexing, zero way-mux delay, and pathological conflict misses / thrashing."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Every additional way in a set-associative cache demands extra tag comparators and a wide way-select MUX directly in the load-use critical path. What if you strip associativity down to W=1? With one candidate slot per set, Data RAM drives the output bus without waiting for tag comparison—achieving the theoretical minimum SRAM hit latency and lowest read energy.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Zero Way-MUX Speculative Delivery.</strong> In a 1-way cache, the Tag compare is purely a validation signal (<code className="font-mono text-[0.88em]">HIT_OK</code>), not a MUX selector! The Data RAM reads one 64 B line and forwards the requested doubleword to the ALU pipeline immediately while the single XOR comparator finishes in parallel. If the comparator reports mismatch, the core flushes/replays the speculative consumer.
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Pathological Thrashing (Ping-Pong Conflict).</strong> Consider a tight loop summing two arrays <code className="font-mono text-[0.88em]">A[i] + B[i]</code> whose base addresses happen to differ by a multiple of the cache size (e.g. 32 KB apart). Every <code className="font-mono text-[0.88em]">A[i]</code> load evicts <code className="font-mono text-[0.88em]">B[i]</code> from Set <code className="font-mono text-[0.88em]">k</code>, and every <code className="font-mono text-[0.88em]">B[i]</code> load immediately evicts <code className="font-mono text-[0.88em]">A[i]</code> from Set <code className="font-mono text-[0.88em]">k</code>. Hit rate collapses from 99% to 0% even though 99.8% of the cache sits untouched. That 2-line ping-pong is why direct-mapped L1 data caches died in general-purpose CPUs—except in niche structures like branch target buffers, tiny victim buffers, or DRAM-backed L4 caches (where Tag+Data live in one DRAM row).
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.14 — Direct-Mapped Conflict Probability"
          expr="P_conflict(k streams mod S) = 1 - Π_{i=0}^{k-1} (1 - i / S)"
          note="Birthday-paradox collision on active addresses modulo S."
        />
        <p>
          <strong>Worked 32 KB 1-way L1D (512 sets, 64 B line):</strong> With only 2 hot arrays strided by 32 KB (<code className="font-mono text-[0.88em]">0x0000_1000</code> and <code className="font-mono text-[0.88em]">0x0000_9000</code>), both map to Set <code className="font-mono text-[0.88em]">64</code>. Every single iteration pays 2 L2 refills (128 B bus traffic) instead of 0 refills after cold start—inflating loop IPC by 5–10× worse than a 2-way cache of the exact same 32 KB size.
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Direct-Mapped Zero-MUX Hit Path vs. Conflict Thrash">
          <svg viewBox="0 0 640 125" className="h-auto w-full" role="img" aria-label="Direct mapped cache">
            <rect x="20" y="24" width="120" height="72" rx="4" fill="var(--color-surface-2)" stroke="var(--color-border)" />
            <text x="80" y="55" textAnchor="middle" fill="var(--color-fg)" fontSize="11" fontFamily="IBM Plex Mono, monospace">Set 64 (1 slot)</text>
            <text x="80" y="74" textAnchor="middle" fill="var(--color-bad)" fontSize="9" fontFamily="IBM Plex Mono, monospace">A[i] ↔ B[i] thrash</text>
            <line x1="140" y1="45" x2="290" y2="45" stroke="var(--color-trace-bl)" strokeWidth="2" />
            <text x="215" y="38" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Data straight to Aligner (0 MUX)</text>
            <rect x="290" y="24" width="130" height="38" rx="4" fill="var(--color-bg)" stroke="var(--color-trace-bl)" />
            <text x="355" y="47" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Speculative Bypass</text>
            <line x1="140" y1="80" x2="290" y2="80" stroke="var(--color-trace-q)" strokeWidth="2" />
            <rect x="290" y="68" width="130" height="34" rx="4" fill="var(--color-bg)" stroke="var(--color-good)" />
            <text x="355" y="89" textAnchor="middle" fill="var(--color-good)" fontSize="10" fontFamily="IBM Plex Mono, monospace">1× XOR Validate</text>
            <line x1="420" y1="85" x2="500" y2="85" stroke="var(--color-bad)" strokeWidth="1.6" />
            <text x="510" y="89" fill="var(--color-bad)" fontSize="10" fontFamily="IBM Plex Mono, monospace">0 → Squash/Replay</text>
          </svg>
        </DiagramFrame>
        <DiagramFrame title="Stride-32 KB Conflict Relief: 1-Way Ping-Pong vs. 2-Way Set Coexistence">
          <svg viewBox="0 0 640 112" className="h-auto w-full" role="img" aria-label="1-way vs 2-way conflict elimination">
            <rect x="20" y="18" width="280" height="76" rx="5" fill="var(--color-surface-2)" stroke="var(--color-bad)" />
            <text x="160" y="38" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">1-Way Set #64 (1 Slot)</text>
            <text x="160" y="58" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">A[0x1000] evicts B[0x9000] every iter</text>
            <text x="160" y="76" textAnchor="middle" fill="var(--color-bad)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">100% Conflict Miss Rate</text>

            <rect x="340" y="18" width="280" height="76" rx="5" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="480" y="38" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">2-Way Set #32 (Way 0 + Way 1)</text>
            <text x="480" y="58" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Way 0: A[0x1000] | Way 1: B[0x9000]</text>
            <text x="480" y="76" textAnchor="middle" fill="var(--color-good)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">0% Conflict Misses After Cold Fill</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Direct-mapped vs. 2-way baseline"
          headers={["Metric", "Direct-Mapped (1-way)", "2-Way Set-Associative"]}
          rows={[
            ["Hit Latency", "Fastest (no way-MUX)", "+1 MUX level (~40–60 ps)"],
            ["Read Energy", "1× Tag + 1× Data", "2× Tag + 2× Data (if parallel)"],
            ["Conflict Misses", "Severe (2-stream 2^k aliasing)", "Drops conflict misses ~70% (2:1 rule)"],
            ["Modern Silicon Use", "DRAM L4 caches, micro-op caches", "Minimum floor for modern L1s"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify speculative Data forwarding cleanly squashes downstream dependents if the single tag comparator misses.",
            "Check stride-2^k conflict behavior on target kernels before choosing 1-way for any SRAM structure.",
            "Ensure Victim Cache pairing (if used) handles simultaneous hit-in-victim + evict-to-victim swap atomically.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic15() {
  return (
    <Chapter
      id="t15"
      n={15}
      title="Fully associative cache"
      kicker="CAM matchlines, parallel search power explosion, and TLB / victim cache usage."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Direct-mapped caches suffer conflict misses because a line is chained to one set. Removing the set index entirely—letting any memory line sit in any slot—eliminates <strong>all conflict misses</strong>. The catch: without an index, hardware must compare the incoming address against <em>every single entry simultaneously</em> in a single cycle.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Content Addressable Memory (CAM) Cell.</strong> A standard 6T SRAM cell cannot compare itself against a search bus. A NOR-type CAM cell adds 4 extra transistors (10T total): two cross-coupled match pull-down stacks connected to a shared horizontal <strong>Matchline (ML)</strong> running across all 34 tag bits of an entry.
        </p>
        <p>
          <strong>Precharge &amp; Match Evaluation.</strong> On clock phase 0, every entry’s Matchline is precharged to V<sub>DD</sub>. On phase 1, the Searchlines (<code className="font-mono text-[0.88em]">SL</code>, <code className="font-mono text-[0.88em]">SLb</code>) broadcast the incoming tag across all entries vertically. If even 1 bit out of 34 mismatches, its pull-down path turns ON and discharges that row’s Matchline toward <code className="font-mono text-[0.88em]">VSS</code>. Only the matching entry keeps its Matchline at V<sub>DD</sub>, which drives a Wordline into the Data RAM!
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Why 32 KB Fully Associative L1Ds Don’t Exist.</strong> A 32 KB 64 B cache has 512 entries. Driving 512 rows of Searchlines (<code className="font-mono text-[0.88em]">34 × 2 = 68</code> vertical wires spanning 512 cells) plus precharging 512 Matchlines where 511 discharge to <code className="font-mono text-[0.88em]">VSS</code> <em>every single clock cycle</em> melts the power envelope and slows searchlines down via RC delay. Thus, pure CAMs are strictly confined to small, conflict-sensitive structures: 32–128 entry L1 TLBs, 8–16 entry Victim Caches, MSHRs, and Store Buffer CAMs.
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.15 — CAM Search Dynamic Energy"
          expr="E_CAM ≈ N_entries · C_ML · V_DD² + N_tag_bits · C_SL · V_DD²"
          note="Nearly 100% of Matchlines discharge on every search (511 of 512 in a 512-entry CAM), unlike SRAM where only 1 wordline activates."
        />
        <p>
          <strong>Worked Comparison (64-entry L1 dTLB CAM vs. 512-entry L1D):</strong> A 64-entry dTLB CAM has ~36 VPN bits + 16 ASID bits = 52 search bits. With C<sub>ML</sub> ≈ 25 fF at V<sub>DD</sub>=0.75 V, Matchline switching is 63 × 25 fF × 0.75<sup>2</sup> ≈ 0.89 pJ—totally manageable for 64 entries, yet scaling to 512 entries × 2 ports would burn ~15× more power and double cell area (10T vs 6T).
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="10T NOR-Type CAM Bitcell & Matchline Discharge">
          <svg viewBox="0 0 640 155" className="h-auto w-full" role="img" aria-label="10T CAM cell and matchline">
            <line x1="60" y1="36" x2="580" y2="36" stroke="var(--color-accent)" strokeWidth="2.5" />
            <text x="16" y="40" fill="var(--color-accent)" fontSize="10" fontFamily="IBM Plex Mono, monospace">ML</text>
            {[0, 1, 2, 3].map((b) => {
              const x = 110 + b * 120;
              const mis = b === 2;
              return (
                <g key={b}>
                  <rect x={x - 36} y={56} width="72" height="58" rx="4" fill="var(--color-surface-2)" stroke={mis ? "var(--color-bad)" : "var(--color-border)"} />
                  <text x={x} y={80} textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">6T Bit {b}</text>
                  <text x={x} y={98} textAnchor="middle" fill={mis ? "var(--color-bad)" : "var(--color-good)"} fontSize="9" fontFamily="IBM Plex Mono, monospace">
                    {mis ? "MISMATCH→GND" : "MATCH (OFF)"}
                  </text>
                  <line x1={x} y1={36} x2={x} y2={56} stroke={mis ? "var(--color-bad)" : "var(--color-muted)"} strokeWidth="2" />
                </g>
              );
            })}
            <text x="320" y="140" textAnchor="middle" fill="var(--color-muted)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              Any 1 mismatching bit pulls ML low; only 0 mismatches leaves ML high to assert Data Wordline
            </text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="CAM vs. Set-Associative SRAM"
          headers={["Structure", "Cell Area", "Search Energy", "Conflict Misses", "Typical Entry Cap"]}
          rows={[
            ["Fully Assoc. CAM", "10T (~1.7× 6T)", "O(Entries) Matchlines", "Zero", "16–128 entries (L1 TLB, MSHR)"],
            ["Set-Assoc. SRAM", "6T (1× baseline)", "O(Ways) comparators", "Near-zero at ≥8 ways", "512–524,288 entries (L1–L3)"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify CAM matchline precharge never overlaps with searchline evaluation (race causes false misses).",
            "Check multi-hit protection on CAM priority encoders in case two entries hold matching masked/global pages.",
            "Validate replacement state (PLRU/FIFO) updates cleanly when CAM entries lock (e.g., pinned TLB pages).",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic16() {
  return (
    <Chapter
      id="t16"
      n={16}
      title="Set-associative cache"
      kicker="N-way set structure, parallel tag comparators, and hit-rate diminishing returns beyond 8–16 ways."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Direct-mapped (1-way) thrashes on 2-stream strides; Fully Associative (N-way = all lines) burns CAM power. <strong>N-way set-associative</strong> caches strike the sweet spot: use the Set Index to narrow the search to one bucket of N slots (typically N = 4, 8, 12, 16), then search only those N tags in parallel with standard 6T SRAM macros and CMOS XOR gates.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Comparator Tree &amp; One-Hot Encoding.</strong> Each of the N ways outputs a t-bit tag from Tag RAM. Each comparator executes <code className="font-mono text-[0.88em]">~(tag_in ^ tag_way)</code> bitwise XNOR followed by a dynamic or static wide-AND reduction tree (<code className="font-mono text-[0.88em]">&amp;</code>) gated by <code className="font-mono text-[0.88em]">valid_way</code>. Those N boolean outputs form a one-hot <code className="font-mono text-[0.88em]">hit[N-1:0]</code> bus wired straight to the Data MUX.
        </p>
        <p>
          <strong>Diminishing Returns Above 8–16 Ways.</strong> Going from 1→2 ways slashes conflict misses dramatically; 2→4 ways cuts them again; 4→8 ways captures almost all real-world working-set collisions; above 16 ways, hit rate curves flatten while comparator count, replacement state complexity, and way-MUX capacitance climb linearly.
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>2:1 Cache Rule of Thumb (and where it breaks).</strong> Historically, a direct-mapped cache of size 2C has roughly the miss rate of a 2-way cache of size C. In modern multi-core workloads with OS page-table walks, vector gathers, and multi-threaded strided arrays, a 32 KB 8-way L1D consistently beats a 64 KB 2-way L1D—especially because VIPT limits 4 KB-page L1D way size to 4 KB (<code className="font-mono text-[0.88em]">32 KB / 8 ways = 4 KB</code>)!
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.16 — VIPT-Driven Associativity Floor"
          expr="W_min = L1_Capacity / Page_Size"
          note="To keep Set Index inside the 12-bit 4 KB page offset, increasing L1D capacity beyond 32 KB forces associativity up or introduces aliasing."
        />
        <p>
          <strong>Worked Silicon Example:</strong> Apple Firestorm/Avalanche uses 16 KB pages, so a 128 KB 8-way L1D gives 128 / 8 = 16 KB ≤ 16 KB (aliasing-free!). On x86 with 4 KB pages, Intel Golden Cove’s 48 KB 12-way L1D gives 48 / 12 = 4 KB ≤ 4 KB (also aliasing-free!). Notice how 12 ways was specifically engineered to push L1D from 32 KB to 48 KB without breaking 4 KB VIPT!
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Miss Rate vs. Associativity Diminishing Returns (32 KB L1D)">
          <svg viewBox="0 0 640 140" className="h-auto w-full" role="img" aria-label="Miss rate vs associativity curve">
            <line x1="60" y1="110" x2="580" y2="110" stroke="var(--color-border)" />
            <line x1="60" y1="20" x2="60" y2="110" stroke="var(--color-border)" />
            <polyline fill="none" stroke="var(--color-accent)" strokeWidth="2.5" points="80,28 170,62 280,82 400,91 530,93" />
            {[
              [80, 28, "1-way (thrash)"],
              [170, 62, "2-way"],
              [280, 82, "4-way"],
              [400, 91, "8-way (sweet spot)"],
              [530, 93, "16-way (flat)"],
            ].map(([x, y, lbl]) => (
              <g key={String(lbl)}>
                <circle cx={Number(x)} cy={Number(y)} r="4" fill="var(--color-accent)" />
                <text x={Number(x)} y={Number(y) - 8} textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
                  {lbl}
                </text>
              </g>
            ))}
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Associativity across modern cores"
          headers={["Core", "L1D Geometry", "Way Size", "Why that W?"]}
          rows={[
            ["AMD Zen 4/5", "32 KB / 48 KB, 8-way / 12-way", "4 KB", "Zero-alias 4 KB VIPT sweet spot"],
            ["Intel Golden Cove", "48 KB, 12-way", "4 KB", "50% more L1D capacity within 4 KB VIPT"],
            ["ARM Neoverse V2", "64 KB, 4-way", "16 KB", "Hardware synonym anti-aliasing on 4 KB pages"],
            ["Shared L3 Slices", "12-way to 20-way", "Multi-MB", "Absorbs multi-core & directory conflicts"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify comparator fan-in timing across all N ways meets single-cycle Tag check at worst-case PVT.",
            "Confirm way-select MUX load capacitance scales within L1 load-use budget.",
            "Check whether Way Size > Page Size requires synonym handling when N is reduced.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic17() {
  return (
    <Chapter
      id="t17"
      n={17}
      title="Cache sets, ways and associativity"
      kicker="Way prediction, way halting, pseudo-associative caches, and skew-associative indexing."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          An 8-way parallel L1D wastes 87.5% of its Data RAM read energy reading 7 wrong ways, while an 8-way phased L2 pays extra cycles waiting for the Tag check. Architects invented <strong>way prediction</strong>, <strong>way halting</strong>, <strong>pseudo-associativity</strong>, and <strong>skew-associativity</strong> to buy high-associativity hit rates at near-direct-mapped energy or latency.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Way Prediction.</strong> Before accessing Data RAM, a small predictor table (indexed by PC + base reg or MRU bit per set) guesses which of the N ways holds the target line. Only that single Data way fires on cycle 0, while all N Tag ways still check in parallel. On a predictor hit (~85–95%), latency and energy equal a 1-way cache! On a predictor mispredict (Tag hit in a <em>different</em> way), the controller stalls 1–2 cycles and re-reads the true winning Data way.
        </p>
        <p>
          <strong>Way Halting.</strong> Stores the lowest 4 bits of each way’s tag in a tiny high-speed CAM evaluated during wordline decode. Any way whose low 4 bits mismatch has its Tag and Data wordlines <em>halted</em> before firing—cutting ~90% of unnecessary bitline discharge with zero misprediction penalty!
        </p>
        <p>
          <strong>Skew-Associative Caches.</strong> Instead of all N ways using the same set index <code className="font-mono text-[0.88em]">idx = f(addr)</code>, Way 0 uses <code className="font-mono text-[0.88em]">f0(addr)</code> and Way 1 uses a different hash <code className="font-mono text-[0.88em]">f1(addr)</code>. Two addresses that collide in Way 0 scatter to completely different sets in Way 1—achieving 4-way conflict resistance with 2-way hardware (used in some branch predictors and high-end L2/snoop filters).
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Way-Prediction Replay Hazards.</strong> On an out-of-order core, if a load mispredicts the way, the core must not wake up dependent ALU instructions with garbage Data from the wrong way! Either wake-up is delayed until Tag confirm, or a load-replay queue re-issues the consumer chain.
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.17 — Way-Predicted Effective Latency & Energy"
          expr="L_eff = P_pred · L_fast + (1 - P_pred) · (L_fast + L_reaccess)"
          note="With P_pred = 0.90 and L_reaccess = 2 cycles, effective penalty is only +0.20 cycles while Data RAM energy drops by ~80%."
        />
        <p>
          <strong>Worked Way-Halting Power Calculation (8-way L1D):</strong> A 4-bit partial tag match has 1/16 = 6.25% false-positive rate per non-matching way. Out of 7 non-matching ways, on average 7 × 0.0625 = 0.44 wrong ways fire alongside the 1 matching way. Total activated ways = 1.44 instead of 8.0—an <strong>82% Data+Tag bitline power cut</strong> with zero cycle penalty!
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Way Halting via 4-Bit Pre-Match Guard">
          <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Way halting mechanism">
            <rect x="20" y="34" width="130" height="48" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="85" y="56" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Tag[3:0] Pre-CAM</text>
            <text x="85" y="72" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">during WL decode</text>
            <line x1="150" y1="46" x2="260" y2="46" stroke="var(--color-good)" strokeWidth="2" />
            <text x="205" y="40" textAnchor="middle" fill="var(--color-good)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Match → Fire WL</text>
            <line x1="150" y1="70" x2="260" y2="70" stroke="var(--color-bad)" strokeWidth="2" strokeDasharray="3 2" />
            <text x="205" y="86" textAnchor="middle" fill="var(--color-bad)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Mismatch → Halt WL</text>
            <rect x="260" y="24" width="170" height="72" rx="4" fill="var(--color-bg)" stroke="var(--color-border)" />
            <text x="345" y="54" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">1–2 Ways Active</text>
            <text x="345" y="72" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">(6–7 ways save 100% E_BL)</text>
          </svg>
        </DiagramFrame>
        <DiagramFrame title="Way Prediction: 1-Way Fast Hit (~90%) vs. Mispredict 2-Cycle Secondary Read">
          <svg viewBox="0 0 640 110" className="h-auto w-full" role="img" aria-label="Way prediction fast hit vs mispredict replay">
            <rect x="20" y="18" width="290" height="34" rx="4" fill="var(--color-good)" fillOpacity="0.16" stroke="var(--color-good)" />
            <text x="165" y="39" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Pred Hit: Read Way k Only (1× E_data, 4 cyc)</text>
            <rect x="20" y="62" width="210" height="34" rx="4" fill="var(--color-bad)" fillOpacity="0.16" stroke="var(--color-bad)" />
            <text x="125" y="83" textAnchor="middle" fill="var(--color-bad)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Pred Miss on Way k</text>
            <path d="M 230 79 L 270 79" stroke="var(--color-bad)" strokeWidth="2" />
            <rect x="270" y="62" width="340" height="34" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="440" y="83" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Squash → Re-read True Winning Way j (+2 cyc)</text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Associativity optimization techniques"
          headers={["Technique", "Latency", "Power", "Complexity / Silicon Risk"]}
          rows={[
            ["Way Prediction", "1-way fast on hit", "~80% Data savings", "Mispredict replay complicates OoO scheduler"],
            ["Way Halting", "0-cycle penalty", "~82% array savings", "Small 4-bit CAM timing criticality"],
            ["Pseudo-Associative", "+1–2 cyc secondary probe", "Low", "Swapping primary/secondary lines creates hazards"],
            ["Skew-Associative", "+2 XOR gates on index", "Same as N-way", "Breaks linear set-walk for flush/debug"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Prove way-halting partial tag array stays strictly coherent with main Tag RAM on every fill/invalidate.",
            "Verify way-prediction mispredict path does not corrupt load-use wakeup or forward wrong data.",
            "Confirm skew-associative index hashes never prevent complete set-way flushing during WBINVD.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}
