import { Chapter, Checklist, DiagramFrame, Equation, Layer, Matrix } from "@/manual/ui";
import { SecurityLab } from "@/manual/SecurityLab";

export function Module8() {
  return (
    <>
      <header id="m8" className="scroll-mt-24 mt-14 mb-8 max-w-3xl">
        <p className="font-mono text-xs tracking-[0.16em] text-accent uppercase">
          Module 8 · Topics 67–70 · Unlocked Edition
        </p>
        <h2 className="mt-1 text-3xl font-semibold tracking-tight">
          Microarchitectural security &amp; reliability
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Because caches turn nanoseconds into shared microarchitectural state, attackers extract secrets via timing side channels and speculative transient execution, while hardware designers defend both secrecy (CAT, randomized sets, MTE) and silicon integrity (patrol scrubbing, poison bits, SDC containment).
        </p>
      </header>
      <Topic67 />
      <Topic68 />
      <Topic69 />
      <SecurityLab />
      <Topic70 />
    </>
  );
}

function Topic67() {
  return (
    <Chapter
      id="t67"
      n={67}
      title="Cache Timing Side Channels"
      kicker="Flush+Reload, Prime+Probe, Flush+Flush, and Evict+Reload mechanics and how shared sets and lines leak secret state."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Architectural isolation (page tables, privilege rings, VM EPTs) forbids Process A from reading Process B’s bytes—yet both processes share physical cache sets, slice hashes, and shared read-only libraries (<code className="font-mono text-[0.88em]">libc</code>, kernel pages, deduplicated VM memory). Because an L1/L3 cache hit resolves in <strong>4–45 cycles</strong> while a DRAM miss stalls <strong>200+ cycles</strong>, an attacker watching its own memory access timing observes exactly which cache lines or sets a victim touched!
        </p>
      </Layer>

      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>The Four Canonical Attack Primitives:</strong><br />
          • <strong>Flush+Reload (Line-Granular, Shared Page Required):</strong> Attacker executes <code className="font-mono text-[0.88em]">CLFLUSH</code> on a shared read-only probe address (e.g., an AES T-table or RSA branch target), yields CPU so victim runs, then reloads that line while bracketing <code className="font-mono text-[0.88em]">RDTSCP</code>. Fast (~40 cyc) = victim accessed it; slow (~220 cyc) = victim didn’t.<br />
          • <strong>Evict+Reload (No <code className="font-mono text-[0.88em]">CLFLUSH</code> Required):</strong> Replaces <code className="font-mono text-[0.88em]">CLFLUSH</code> with an eviction set of congruent lines when flush instructions are privileged or trapped (e.g., browser JS/WASM sandboxes or unprivileged ARM).<br />
          • <strong>Prime+Probe (Zero Shared Memory Required!):</strong> Works across separate VMs! Attacker fills all <code className="font-mono text-[0.88em]">W</code> ways of target cache set <code className="font-mono text-[0.88em]">S</code> with its own pointer-chasing buffer (<em>Prime</em>), lets victim run, then traverses its own lines again (<em>Probe</em>). If the victim mapped an access to set <code className="font-mono text-[0.88em]">S</code>, one attacker way was evicted into DRAM—triggering a sharp 200+ cycle spike!<br />
          • <strong>Flush+Flush (Stealthy / Zero Cache Misses):</strong> Measures execution latency of <code className="font-mono text-[0.88em]">CLFLUSH</code> itself! Flushing a cached line takes slightly longer (invalidation snoops) than aborting a flush on an absent line—evading PMU miss counters completely.
        </p>
      </Layer>

      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Cross-Core LLC Attacks &amp; Non-Inclusive L3 Complications.</strong> On inclusive Intel LLCs, <code className="font-mono text-[0.88em]">Prime+Probe</code> in L3 even back-invalidates the victim’s private L1/L2—exposing cross-core secrets without sharing an SMT core! On non-inclusive AMD/Intel server LLCs, attackers first target the shared <em>Directory / Snoop Filter</em> (<code className="font-mono text-[0.88em]">Prime+Scope</code>), proving that any shared capacity-bounded structure with set conflicts leaks timing state.
        </p>
      </Layer>

      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.67 — Minimum Eviction Set Size (Congruent Addresses)"
          expr="N_evict ≥ W_ways   (plus slack for PLRU / Tree-PLRU / SRRIP noise)"
          note="Two physical addresses conflict in an S-set, 64B-line cache iff PA1[s+5:6] == PA2[s+5:6] (and match slice hash)."
        />
        <p>
          <strong>Worked Attack Threshold Example (4.0 GHz Core):</strong><br />
          • Suppose L3 hit = <code className="font-mono text-[0.88em]">42 cycles</code> (10.5 ns) and DDR5 miss = <code className="font-mono text-[0.88em]">240 cycles</code> (60 ns).<br />
          • Setting a classifier threshold at <code className="font-mono text-[0.88em]">110 cycles</code> cleanly separates <code className="font-mono text-[0.88em]">Victim Touched Line</code> (≤45 cyc) from <code className="font-mono text-[0.88em]">Victim Idle</code> (≥220 cyc) at &gt;99.5% bit-recovery accuracy across tens of kilobits per second!
        </p>
      </Layer>

      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Flush+Reload Timing Histogram vs. Prime+Probe Set Eviction Matrix">
          <svg viewBox="0 0 640 165" className="h-auto w-full" role="img" aria-label="Flush+Reload histogram and Prime+Probe mechanics">
            {/* Left: Flush+Reload */}
            <rect x="16" y="16" width="292" height="134" rx="5" fill="var(--color-surface-2)" stroke="var(--color-border)" />
            <text x="162" y="34" textAnchor="middle" fill="var(--color-accent)" fontSize="10" fontWeight="600" fontFamily="IBM Plex Mono, monospace">Flush+Reload Cycle Histogram</text>
            <line x1="36" y1="124" x2="290" y2="124" stroke="var(--color-muted)" />
            <rect x="64" y="54" width="38" height="70" fill="var(--color-good)" fillOpacity="0.45" stroke="var(--color-good)" />
            <text x="83" y="49" textAnchor="middle" fill="var(--color-good)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">~40 cyc (HIT)</text>
            <line x1="156" y1="44" x2="156" y2="128" stroke="var(--color-accent)" strokeDasharray="3 3" />
            <text x="156" y="140" textAnchor="middle" fill="var(--color-accent)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Threshold ~110c</text>
            <rect x="214" y="66" width="44" height="58" fill="var(--color-bad)" fillOpacity="0.45" stroke="var(--color-bad)" />
            <text x="236" y="60" textAnchor="middle" fill="var(--color-bad)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">~220 cyc (MISS)</text>

            {/* Right: Prime+Probe */}
            <rect x="332" y="16" width="292" height="134" rx="5" fill="var(--color-surface-2)" stroke="var(--color-border)" />
            <text x="478" y="34" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="10" fontWeight="600" fontFamily="IBM Plex Mono, monospace">Prime+Probe Set S (4-Way)</text>
            {[
              { step: "1. Prime", ways: ["A", "A", "A", "A"], col: "var(--color-trace-bl)", y: 50 },
              { step: "2. Victim", ways: ["A", "V*", "A", "A"], col: "var(--color-bad)", y: 80 },
              { step: "3. Probe", ways: ["4c", "220c!", "4c", "4c"], col: "var(--color-accent)", y: 110 },
            ].map((r) => (
              <g key={r.step}>
                <text x="344" y={r.y + 15} fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">{r.step}</text>
                {r.ways.map((w, wi) => (
                  <g key={wi}>
                    <rect
                      x={412 + wi * 50}
                      y={r.y}
                      width="42"
                      height="22"
                      rx="3"
                      fill={w.includes("V") || w.includes("!") ? "var(--color-bad)" : "var(--color-bg)"}
                      fillOpacity={w.includes("V") || w.includes("!") ? 0.28 : 1}
                      stroke={w.includes("V") || w.includes("!") ? "var(--color-bad)" : r.col}
                    />
                    <text
                      x={433 + wi * 50}
                      y={r.y + 14}
                      textAnchor="middle"
                      fill={w.includes("V") || w.includes("!") ? "var(--color-bad)" : "var(--color-fg)"}
                      fontSize="8.5"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {w}
                    </text>
                  </g>
                ))}
              </g>
            ))}
          </svg>
        </DiagramFrame>

        <DiagramFrame title="Attack Surface &amp; Precondition Taxonomy Across Four Timing Primitives">
          <svg viewBox="0 0 640 100" className="h-auto w-full" role="img" aria-label="Comparison of Flush+Reload, Evict+Reload, Prime+Probe, and Flush+Flush">
            {[
              { name: "Flush+Reload", req: "Shared Mem + CLFLUSH", gran: "64B Line · Stealth Low", col: "var(--color-bad)", x: 16 },
              { name: "Evict+Reload", req: "Shared Mem (JS/WASM)", gran: "64B Line · Needs EvSet", col: "var(--color-accent)", x: 174 },
              { name: "Prime+Probe", req: "Zero Shared Mem!", gran: "Set-Level · Cross-VM", col: "var(--color-trace-blb)", x: 332 },
              { name: "Flush+Flush", req: "Shared Mem + CLFLUSH", gran: "0 Cache Misses (Stealth)", col: "var(--color-good)", x: 490 },
            ].map((card) => (
              <g key={card.name}>
                <rect x={card.x} y="14" width="134" height="72" rx="4" fill="var(--color-surface-2)" stroke={card.col} />
                <text x={card.x + 67} y="34" textAnchor="middle" fill={card.col} fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">{card.name}</text>
                <text x={card.x + 67} y="54" textAnchor="middle" fill="var(--color-fg)" fontSize="8" fontFamily="IBM Plex Mono, monospace">{card.req}</text>
                <text x={card.x + 67} y="72" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">{card.gran}</text>
              </g>
            ))}
          </svg>
        </DiagramFrame>
      </Layer>

      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Cache timing side-channel comparison"
          headers={["Technique", "Shared Page Needed?", "Granularity", "PMU Miss Footprint", "Cross-VM Capable?"]}
          rows={[
            ["Flush+Reload", "Yes", "64 B cacheline", "High (explicit refills)", "Only with page dedup (KSM)"],
            ["Evict+Reload", "Yes", "64 B cacheline", "Very High (evict thrash)", "Only with page dedup"],
            ["Prime+Probe", "No", "Cache Set (e.g. 4 KB)", "High (set probes)", "Yes (cross-VM &amp; SGX)"],
            ["Flush+Flush", "Yes", "64 B cacheline", "Near zero (silent!)", "Only with shared RO page"],
          ]}
        />
      </Layer>

      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Eliminate secret-dependent memory indices (AES T-tables, non-constant-time scatter/gather) in cryptographic code.",
            "Disable cross-tenant page deduplication (KSM) in multi-tenant cloud hypervisors to block Flush+Reload.",
            "Audit shared set-associative snoop filters and LLC slices under Prime+Probe eviction discovery tests.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic68() {
  return (
    <Chapter
      id="t68"
      n={68}
      title="Speculative Execution & Transient Leaks"
      kicker="How speculative loads interact with caches, L1D Line Fill Buffers (LFB), and Store Buffers in Spectre and Meltdown transient execution."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Out-of-order processors speculate dozens of instructions past unresolved branches and fault-checking load exceptions, promising to erase architectural register/memory results if the speculation fails (<code className="font-mono text-[0.88em]">ROB squash</code>). However, <strong>microarchitectural side effects—cache line fills, L1D Fill Buffers, Store Buffers, and branch predictors—are NOT rolled back on a squash</strong>! Transient execution leaks allow unprivileged attackers to read kernel RAM or cross-sandbox secrets by turning a secret byte into a cache footprint before the CPU catches the bad speculation!
        </p>
      </Layer>

      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Spectre v1 (Bounds-Check Bypass):</strong><br />
          <code className="font-mono text-[0.88em]">if (x &lt; array1_size) y = array2[array1[x] * 4096];</code><br />
          1. Attacker trains the branch predictor (<code className="font-mono text-[0.88em]">x &lt; size</code> taken), flushes <code className="font-mono text-[0.88em]">array1_size</code> and <code className="font-mono text-[0.88em]">array2</code>, then passes an out-of-bounds <code className="font-mono text-[0.88em]">x</code>.<br />
          2. While waiting for <code className="font-mono text-[0.88em]">array1_size</code> from DRAM, the OoO engine speculatively executes Load #1 (<code className="font-mono text-[0.88em]">secret = array1[x]</code>) and immediately dispatches dependent Load #2 (<code className="font-mono text-[0.88em]">array2[secret * 4096]</code>), pulling one specific 64 B line of <code className="font-mono text-[0.88em]">array2</code> into L1D!<br />
          3. When <code className="font-mono text-[0.88em]">array1_size</code> arrives, the CPU squashes the ROB—zero architectural trace of <code className="font-mono text-[0.88em]">y</code> remains—yet <code className="font-mono text-[0.88em]">array2[secret * 4096]</code> stays warm in L1D for <code className="font-mono text-[0.88em]">Flush+Reload</code> recovery!
        </p>
        <p>
          <strong>Meltdown (Rogue Data Cache Load) &amp; MDS (L1TF / Zombieload / RIDL / Fallout):</strong><br />
          • <strong>Meltdown:</strong> Older CPUs forwarded cached L1D data to a user-mode instruction <em>in parallel</em> with checking the PTE’s Supervisor (<code className="font-mono text-[0.88em]">U/S=0</code>) permission bit, delaying the <code className="font-mono text-[0.88em]">#PF</code> trap until retirement—giving transient instructions ~50–100 cycles to encode kernel bytes into <code className="font-mono text-[0.88em]">array2</code>!<br />
          • <strong>Microarchitectural Data Sampling (MDS):</strong> Even when L1D permission checks block Meltdown, faulting/assisted loads can transiently read stale data sitting inside <strong>L1D Line Fill Buffers (LFBs)</strong>, <strong>Store Buffers (SB)</strong> (Fallout), or <strong>Load Ports</strong> belonging to sibling SMT threads or prior kernel execution!
        </p>
      </Layer>

      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Spectre v4 (Speculative Store Bypass) &amp; Invisibility Defenses.</strong> If an older store overwrites a secret pointer/key on the stack (<code className="font-mono text-[0.88em]">*p = 0</code>), memory disambiguation may speculate that a younger load from <code className="font-mono text-[0.88em]">*p</code> is independent and bypass the Store Buffer—transiently forwarding the stale pre-overwrite secret! Hardware fixes include <code className="font-mono text-[0.88em]">RDCL_NO</code> (blocking unpermitted L1D data forwarding on fault), <code className="font-mono text-[0.88em]">VERW</code> MDS buffer scrubbing on ring transitions, and <strong>Invisible Speculation</strong> (InvisiSpec / CleanupSpec) that holds speculative fills in a tiny private buffer until branch commit.
        </p>
      </Layer>

      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.68 — Transient Gadget Window Budget"
          expr="W_transient ≈ T_resolve(branch_or_fault) - T_secret_load - T_probe_issue"
          note="A slow DRAM miss on bounds/branch condition opens a 150–250 cycle ROB window for multi-load pointer gadgets."
        />
        <p>
          <strong>Worked Page-Strided Probe Channel Example:</strong><br />
          • Encoding 1 secret byte (<code className="font-mono text-[0.88em]">0..255</code>) via <code className="font-mono text-[0.88em]">array2[secret * 4096]</code> uses a 4,096 B (1 page) stride rather than 64 B so the CPU’s <em>hardware next-line / spatial stream prefetcher</em> inside a 4 KB page doesn’t pre-warm neighbor entries and blur the signal! Recovering 256 probes per secret byte achieves <strong>100–500 KB/s</strong> leakage over a purely transient window.
        </p>
      </Layer>

      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Spectre v1 ROB Squash vs. Persistent L1D / LFB Side Effect">
          <svg viewBox="0 0 640 155" className="h-auto w-full" role="img" aria-label="Spectre transient execution pipeline leak">
            {[
              { title: "1. Mispredict Branch", sub: "x < size (size missed)", col: "var(--color-accent)", x: 18 },
              { title: "2. Transient Load #1", sub: "s = array1[x] (secret)", col: "var(--color-trace-bl)", x: 172 },
              { title: "3. Transient Load #2", sub: "probe[s*4096] -> L1D", col: "var(--color-bad)", x: 326 },
              { title: "4. ROB Squash!", sub: "Regs reset, L1D stays!", col: "var(--color-bad)", x: 480 },
            ].map((b, i) => (
              <g key={b.title}>
                <rect x={b.x} y="18" width="142" height="58" rx="4" fill="var(--color-surface-2)" stroke={b.col} />
                <text x={b.x + 71} y="42" textAnchor="middle" fill={b.col} fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">{b.title}</text>
                <text x={b.x + 71} y="60" textAnchor="middle" fill="var(--color-fg)" fontSize="8" fontFamily="IBM Plex Mono, monospace">{b.sub}</text>
                {i < 3 ? <line x1={b.x + 142} y1="47" x2={b.x + 154} y2="47" stroke="var(--color-fg)" strokeWidth="1.6" /> : null}
              </g>
            ))}
            <rect x="18" y="96" width="604" height="42" rx="4" fill="var(--color-bad)" fillOpacity="0.12" stroke="var(--color-bad)" />
            <text x="320" y="114" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
              Architectural State: Clean (0 Faults)  |  Microarchitectural L1D State: probe[s * 4096] Cached!
            </text>
            <text x="320" y="130" textAnchor="middle" fill="var(--color-muted)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              Attacker probes all 256 pages via RDTSCP; fastest hit reveals secret byte s
            </text>
          </svg>
        </DiagramFrame>

        <DiagramFrame title="MDS Buffer Leakage Surface (L1D Line Fill Buffers, Store Buffer &amp; Load Ports)">
          <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="MDS transient buffers: LFB, Store Buffer, and Load Port">
            <rect x="20" y="18" width="186" height="84" rx="4" fill="var(--color-surface-2)" stroke="var(--color-bad)" />
            <text x="113" y="38" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">L1D Fill Buffers (LFB)</text>
            <text x="113" y="56" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Holds in-flight L2/L3 fills</text>
            <text x="113" y="74" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Zombieload / RIDL (cross-SMT)</text>

            <rect x="227" y="18" width="186" height="84" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="320" y="38" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">Store Buffer (SB)</text>
            <text x="320" y="56" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Partial-PA ST→LD match</text>
            <text x="320" y="74" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Fallout / SSB speculative bypass</text>

            <rect x="434" y="18" width="186" height="84" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="527" y="38" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">Hardware Fix (VERW + RDCL)</text>
            <text x="527" y="56" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Zero-on-fault + VERW scrub</text>
            <text x="527" y="74" textAnchor="middle" fill="var(--color-good)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Blocks cross-domain LFB read</text>
          </svg>
        </DiagramFrame>
      </Layer>

      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Transient execution attack &amp; defense matrix"
          headers={["Vulnerability Class", "Microarchitectural Root", "Software / Compiler Fix", "Silicon Fix"]}
          rows={[
            ["Spectre v1 (BCB)", "Speculative load past conditional branch", "LFENCE / CSDB / index masking", "Bounds-checked speculative gating"],
            ["Spectre v2 (BTI)", "Indirect branch target injection", "Retpoline / eIBRS", "IBRS / BHI_DIS_S / isolated BTB"],
            ["Meltdown (Rogue Load)", "Delayed PTE U/S fault check", "KPTI (unmap kernel in user CR3)", "RDCL_NO (zero data on fault)"],
            ["MDS (LFB / SB Leak)", "Stale LFB/SB forwarding on assist", "VERW flush + disable SMT", "MD_CLEAR / architectural SB/LFB scrub"],
          ]}
        />
      </Layer>

      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify faulting or permission-denied loads return zeroed/masked data rather than cached L1D/LFB bytes into dependent execution.",
            "Confirm Store-to-Load forwarding matches full physical tags (not 12-bit virtual offsets alone) across privilege boundaries.",
            "Test that LFENCE / CSDB barriers halt younger speculative cache fills across security-critical array bounds checks.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic69() {
  return (
    <Chapter
      id="t69"
      n={69}
      title="Hardware Mitigations & Partitioning"
      kicker="Cache way partitioning (Intel CAT / ARM MPAM), index/tag randomization, flush-on-context-switch trade-offs, and pointer/memory tagging (MTE)."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Software patches like constant-time programming and <code className="font-mono text-[0.88em]">LFENCE</code> insertion impose heavy performance overhead and miss unpatched third-party binaries. Hardware defenses attack the root mechanisms directly: <strong>partitioning</strong> shared cache ways so mutually untrusted tenants cannot evict one another, <strong>randomizing</strong> set/tag mappings so eviction sets cannot be discovered, <strong>scrubbing</strong> local buffers on domain switches, and hardware <strong>memory tagging</strong> to stop spatial/temporal memory corruption before secrets leak!
        </p>
      </Layer>

      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Cache Way Partitioning (Intel CAT / ARM MPAM):</strong><br />
          Each hardware thread carries a <strong>Class of Service (<code className="font-mono text-[0.88em]">CLOS</code> / <code className="font-mono text-[0.88em]">PARTID</code>)</strong> MSR mapped to a bitmask of allowed LLC ways (e.g., an 11-way or 16-way L3 where <code className="font-mono text-[0.88em]">CLOS0 = 0x0FF0</code> and <code className="font-mono text-[0.88em]">CLOS1 = 0x000F</code>). On a refill, the replacement policy (PLRU/SRRIP) is masked strictly to the requester’s allowed bits—guaranteeing Tenant B can never evict Tenant A’s lines via <code className="font-mono text-[0.88em]">Prime+Probe</code>! (Note: CAT restricts <em>allocation</em> only; read hits still hit any way unless pages are strictly unshared.)
        </p>
        <p>
          <strong>Index/Tag Randomization (CEASER / ScatterCache / Mirage):</strong><br />
          Instead of deterministic bits <code className="font-mono text-[0.88em]">PA[s+5:6]</code> indexing the cache, hardware encrypts the physical address with a per-domain/per-epoch secret key using a low-latency <strong>QARMA / PRINCE</strong> block cipher (adding ~2–3 cycles in L3, hidden behind hit latency). In <strong>ScatterCache</strong>, every cache way uses a <em>different keyed index function</em>—making minimal eviction-set construction exponentially harder!
        </p>
        <p>
          <strong>ARM Memory Tagging Extension (MTE):</strong><br />
          Stores a <strong>4-bit allocation tag</strong> in pointer top bits (<code className="font-mono text-[0.88em]">VA[59:56]</code> via TBI) and a matching 4-bit tag in hidden DRAM/ECC metadata per 16-byte granule. Every load/store checks <code className="font-mono text-[0.88em]">ptr_tag == mem_tag</code> in hardware—catching buffer overflows and use-after-free bugs in real time!
        </p>
      </Layer>

      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Flush-on-Context-Switch &amp; Key-Epoch Re-Randomization Trade-offs.</strong> Flushing L1D (<code className="font-mono text-[0.88em]">L1D_FLUSH</code> on <code className="font-mono text-[0.88em]">VMENTER</code>) stops cross-VM L1TF leaks, yet costs ~1,500–3,000 cycles per VM exit plus cold refill misses—crippling I/O-heavy microservices. Similarly, randomized L3 caches like CEASER must periodically <em>re-key</em> (slowly remapping lines in the background) faster than an attacker can solve an eviction set (~few seconds), balancing background remap bandwidth against security margin!
        </p>
      </Layer>

      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.69 — Way Partitioning Isolation vs. Capacity Shrink"
          expr="Cap_tenant_i = (popcount(CBM_i) / W_total) × Cap_LLC"
          note="Strict non-overlapping CBMs eliminate cross-tenant conflict/eviction channels at the cost of reduced peak cache per VM."
        />
        <p>
          <strong>Worked Partitioning Capacity Math (64 MB, 16-Way L3):</strong><br />
          • Suppose 4 isolated security enclaves require zero set-eviction overlap: each receives 4 exclusive ways (<code className="font-mono text-[0.88em]">0x000F</code>, <code className="font-mono text-[0.88em]">0x00F0</code>, <code className="font-mono text-[0.88em]">0x0F00</code>, <code className="font-mono text-[0.88em]">0xF000</code>).<br />
          • Each enclave drops from 64 MB 16-way to <strong>16 MB 4-way</strong>—eliminating <code className="font-mono text-[0.88em]">Prime+Probe</code> while leaving 75% of L3 unsharable even if 3 enclaves are idle (unless dynamic CAT/MPAM rebalancing shifts masks on scheduling).
        </p>
      </Layer>

      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Intel CAT / ARM MPAM Way Partitioning Bitmask Isolating L3 Ways">
          <svg viewBox="0 0 640 138" className="h-auto w-full" role="img" aria-label="Intel CAT cache way partitioning">
            <text x="20" y="24" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">16-Way Shared LLC (Each Set Has Ways 0..15)</text>
            {Array.from({ length: 16 }, (_, i) => {
              const owner = i < 6 ? "CLOS0" : i < 12 ? "CLOS1" : "SHARED";
              const col = owner === "CLOS0" ? "var(--color-good)" : owner === "CLOS1" ? "var(--color-trace-bl)" : "var(--color-accent)";
              return (
                <g key={i}>
                  <rect x={20 + i * 37} y="34" width="33" height="44" rx="3" fill={col} fillOpacity="0.2" stroke={col} />
                  <text x={36 + i * 37} y="53" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">W{i}</text>
                  <text x={36 + i * 37} y="68" textAnchor="middle" fill={col} fontSize="7" fontFamily="IBM Plex Mono, monospace">{owner}</text>
                </g>
              );
            })}
            <rect x="20" y="90" width="218" height="32" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="129" y="110" textAnchor="middle" fill="var(--color-good)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Trusted VM (CBM 0x003F) — No Evict</text>

            <rect x="246" y="90" width="218" height="32" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
            <text x="355" y="110" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Untrusted Tenant (CBM 0x0FC0)</text>

            <rect x="472" y="90" width="140" height="32" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="542" y="110" textAnchor="middle" fill="var(--color-accent)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Shared OS (0xF000)</text>
          </svg>
        </DiagramFrame>

        <DiagramFrame title="ScatterCache Keyed Way Randomization &amp; ARM MTE 4-Bit Allocation Tag Check">
          <svg viewBox="0 0 640 124" className="h-auto w-full" role="img" aria-label="Randomized cache indexing and ARM MTE tagging">
            {/* Left: ScatterCache */}
            <rect x="16" y="16" width="294" height="94" rx="5" fill="var(--color-surface-2)" stroke="var(--color-trace-blb)" />
            <text x="163" y="34" textAnchor="middle" fill="var(--color-trace-blb)" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">ScatterCache / CEASER-S Indexer</text>
            <text x="163" y="54" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Way 0 Index = QARMA(PA, Key_VM, 0)</text>
            <text x="163" y="70" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Way 1 Index = QARMA(PA, Key_VM, 1)</text>
            <text x="163" y="92" textAnchor="middle" fill="var(--color-good)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Different Ways Map to Different Sets!</text>

            {/* Right: ARM MTE */}
            <rect x="330" y="16" width="294" height="94" rx="5" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="477" y="34" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">ARM MTE (Lock &amp; Key Memory Safety)</text>
            <text x="477" y="54" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Pointer VA[59:56] = 0xA (4-bit Key)</text>
            <text x="477" y="70" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">16B Granule Metadata = 0xA (Lock)</text>
            <text x="477" y="92" textAnchor="middle" fill="var(--color-bad)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Mismatch =&gt; Sync/Async Tag Fault Trap!</text>
          </svg>
        </DiagramFrame>
      </Layer>

      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Hardware side-channel &amp; memory safety mitigations"
          headers={["Defense", "Blocked Vector", "Performance Cost", "Silicon / Complexity Cost"]}
          rows={[
            ["Intel CAT / ARM MPAM", "Cross-tenant L3 Prime+Probe", "Shrinks per-tenant ways", "Minimal (way mask + CLOS tag)"],
            ["L1D Flush / VERW", "L1TF / MDS across VM exits", "Moderate (~1–8% VM-heavy)", "Microcode state scrub FSM"],
            ["Keyed Randomization", "Eviction-set construction", "+2–3 cyc L3 + remap traffic", "Low-latency QARMA cipher per bank"],
            ["ARM MTE / CHERI", "Spatial/temporal heap bugs", "~1–3% (sync) / &lt;1% (async)", "4-bit tag RAM + DRAM ECC repurpose"],
          ]}
        />
      </Layer>

      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify CAT/MPAM victim selection strictly honors the requester CLOS bitmask on every allocation and prefetch.",
            "Confirm keyed set randomization rotates domain keys cleanly without leaking old-epoch dirty writebacks.",
            "Check that MTE tag checks validate both pointer-arithmetic overflows and freed-heap reallocation tags.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic70() {
  return (
    <Chapter
      id="t70"
      n={70}
      title="RAS (Reliability, Availability, Serviceability) in Caches"
      kicker="Patrol scrubbing, hardware error containment, poison bits on corrupted cachelines, and Silent Data Corruption (SDC) protection."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          At hyperscale (hundreds of thousands of CPUs running 24/7 with gigabytes of SRAM), cosmic-ray neutrons, alpha particles, voltage droop, and aging marginal bitcells strike SRAM caches continuously. A flipped bit in a dirty L2/L3 line that goes undetected causes <strong>Silent Data Corruption (SDC)</strong>—corrupting financial ledgers, database indexes, or ML weights with zero crash! Hyperscale <strong>RAS (Reliability, Availability, Serviceability)</strong> architecture ensures soft errors are silently repaired by <strong>patrol scrubbers</strong>, and uncorrectable multi-bit errors are contained via <strong>poison bits</strong> rather than crashing healthy processes!
        </p>
      </Layer>

      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Patrol Scrubbing vs. Demand Scrubbing:</strong><br />
          • <strong>Demand Scrubbing:</strong> Fixes a 1-bit Correctable Error (CE) only when a CPU core happens to read that line. Cold dirty lines sitting in L3 for milliseconds could accumulate a <em>second</em> soft flip before being read—turning a 1-bit CE into a 2-bit Uncorrectable Error (UE)!<br />
          • <strong>Background Patrol Scrubber:</strong> A low-priority autonomous FSM inside the L2/L3 controller walks cache sets/ways during idle cycles, reads ECC syndromes, writes corrected 1-bit data back atomically, and logs CE telemetry (<code className="font-mono text-[0.88em]">MCi_STATUS</code>) so the OS can offline degraded SRAM/DRAM blocks proactively!
        </p>
        <p>
          <strong>Error Containment &amp; Poison Bits (Deferred Machine Check Architecture):</strong><br />
          When a 2-bit UE hits a dirty L3 line during a background eviction or speculative prefetch, crashing the whole server immediately via fatal Machine Check Exception (MCE) destroys availability—especially if that corrupted line belongs to one container or isn’t even consumed! Instead, hardware sets a dedicated <strong>Poison bit</strong> (or special ECC poison syndrome) alongside the cacheline and tags writebacks/bus flits as <code className="font-mono text-[0.88em]">POISON=1</code>. Only if an architectural instruction actually <em>consumes</em> the poisoned byte does the CPU raise a surgical <strong>Machine Check Recovery (SRAR)</strong> trap targeting just that faulty process/VM!
        </p>
      </Layer>

      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Clean vs. Dirty Tag Parity &amp; End-to-End Datapath CRC/Parity.</strong> While SECDED protects Data RAM, Tag RAM often uses 1-bit parity (for clean lines, a parity error simply invalidates the line and refetches from L3/DRAM!) or full SECDED on dirty write-back caches (because invalidating a dirty tag would lose the sole copy of modified data!). Furthermore, modern interconnects (CHI, CXL, HBM) append end-to-end <strong>datapatch parity / poison propagation</strong> across crossbars, store buffers, and MSHRs so a flip inside an ALU/NoC wire never turns into SDC!
        </p>
      </Layer>

      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.70 — Double-Bit Accumulation Probability Without Scrubbing"
          expr="P_UE(t_dwell) ≈ 1 - e^(-λ_bit · N_bits · t_dwell)  ×  (λ_bit · t_dwell)"
          note="Scrubbing interval T_scrub caps effective dwell time t_dwell, keeping multi-bit UE risk orders of magnitude lower."
        />
        <p>
          <strong>Worked Hyperscale Fleet SDC Example (100,000 CPUs × 256 MB L3):</strong><br />
          • Total fleet L3 SRAM = <code className="font-mono text-[0.88em]">25.6 TB ≈ 2.05 × 10¹⁴ bits</code>. Even at an ultra-low raw SER of 100 FIT per Mb (<code className="font-mono text-[0.88em]">100 failures per 10⁹ hours per Mb</code>), the fleet experiences <code className="font-mono text-[0.88em]">2 × 10⁷</code> Mb × 100 / 10⁹ ≈ <strong>2 raw SRAM bit flips per hour</strong>!<br />
          • Without SECDED + Patrol Scrubbing + Poison Containment, hundreds of nodes per week would suffer unrecovered crashes or silent corruption; with RAS, &gt;99.99% are repaired invisibly with zero downtime!
        </p>
      </Layer>

      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Cache RAS Error Containment Pipeline: Scrubbing, Poison Bit &amp; Surgical Recovery">
          <svg viewBox="0 0 640 165" className="h-auto w-full" role="img" aria-label="Cache RAS patrol scrubbing and poison bit containment">
            <rect x="20" y="20" width="152" height="54" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
            <text x="96" y="42" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">SRAM Array + Scrub</text>
            <text x="96" y="60" textAnchor="middle" fill="var(--color-fg)" fontSize="8" fontFamily="IBM Plex Mono, monospace">SECDED Syndrome Check</text>

            {/* Branch 1: 1-bit CE */}
            <line x1="172" y1="36" x2="232" y2="36" stroke="var(--color-good)" strokeWidth="2" />
            <rect x="232" y="14" width="180" height="44" rx="4" fill="var(--color-good)" fillOpacity="0.16" stroke="var(--color-good)" />
            <text x="322" y="33" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">1-Bit Flip (CE)</text>
            <text x="322" y="48" textAnchor="middle" fill="var(--color-fg)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Auto-Repair + Writeback + Log</text>

            {/* Branch 2: 2-bit UE */}
            <line x1="172" y1="60" x2="232" y2="92" stroke="var(--color-bad)" strokeWidth="2" />
            <rect x="232" y="72" width="180" height="56" rx="4" fill="var(--color-bad)" fillOpacity="0.16" stroke="var(--color-bad)" />
            <text x="322" y="92" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">2-Bit Flip (UE / DUE)</text>
            <text x="322" y="108" textAnchor="middle" fill="var(--color-fg)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Set POISON=1 (Do NOT Panic!)</text>
            <text x="322" y="121" textAnchor="middle" fill="var(--color-muted)" fontSize="7.5" fontFamily="IBM Plex Mono, monospace">Propagate POISON on WB/NoC</text>

            <line x1="412" y1="100" x2="452" y2="100" stroke="var(--color-accent)" strokeWidth="2" />
            <rect x="452" y="72" width="168" height="56" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="536" y="92" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">Consumption Gate</text>
            <text x="536" y="108" textAnchor="middle" fill="var(--color-fg)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Retired Load? -&gt; Kill Task</text>
            <text x="536" y="121" textAnchor="middle" fill="var(--color-good)" fontSize="7.5" fontFamily="IBM Plex Mono, monospace">Speculative/Evict? -&gt; Contained</text>

            <text x="320" y="150" textAnchor="middle" fill="var(--color-muted)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
              Result: Zero Silent Data Corruption (SDC) + Host OS Stays Online
            </text>
          </svg>
        </DiagramFrame>

        <DiagramFrame title="Protected vs. Unprotected Failure Modes Across Fleet Time">
          <svg viewBox="0 0 640 100" className="h-auto w-full" role="img" aria-label="RAS failure hierarchy: CE, DUE, and SDC">
            {[
              { name: "CE (Corrected)", note: "SECDED + Patrol Scrub · 0 Impact", col: "var(--color-good)", x: 18 },
              { name: "DUE (Poisoned)", note: "Detected + Poison Bit · Process Kill", col: "var(--color-accent)", x: 224 },
              { name: "SDC (Silent Flip)", note: "Undetected Corrupt Byte · Catastrophic", col: "var(--color-bad)", x: 430 },
            ].map((b) => (
              <g key={b.name}>
                <rect x={b.x} y="16" width="192" height="66" rx="4" fill="var(--color-surface-2)" stroke={b.col} />
                <text x={b.x + 96} y="40" textAnchor="middle" fill={b.col} fontSize="10" fontWeight="600" fontFamily="IBM Plex Mono, monospace">{b.name}</text>
                <text x={b.x + 96} y="62" textAnchor="middle" fill="var(--color-fg)" fontSize="8" fontFamily="IBM Plex Mono, monospace">{b.note}</text>
              </g>
            ))}
          </svg>
        </DiagramFrame>
      </Layer>

      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Cache RAS protection mechanisms"
          headers={["Structure", "Protection Scheme", "Recovery Action", "Cost"]}
          rows={[
            ["Clean L1I / Clean Tag", "1-bit Parity", "Invalidate &amp; Refetch from L2/L3", "~1–2% bits (tiny delay)"],
            ["Dirty L1D / L2 / L3 Data", "SECDED (72,64) + Patrol Scrub", "Correct 1b CE; Poison 2b UE", "~12.5% SRAM area overhead"],
            ["Write-Back Dirty Tags", "SECDED ECC", "Repair tag index / Poison line", "~15–20% tag SRAM bits"],
            ["NoC / CXL / Store Buffer", "End-to-End CRC / Parity + Poison", "Contain flit; SRAR fault on consume", "1–2 extra wire bits per flit"],
          ]}
        />
      </Layer>

      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Inject synthetic 1-bit and 2-bit errors across L1/L2/L3 arrays in fault-injection simulation to verify zero SDC escapes.",
            "Confirm Poison=1 bit propagates end-to-end through MSHRs, evictions, dirty writebacks, and coherence forwards without dropping.",
            "Verify speculative loads reading a poisoned cacheline never raise an architectural Machine Check before ROB commit.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}
