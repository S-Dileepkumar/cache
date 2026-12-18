import { Callout, Chapter, Checklist, DiagramFrame, Equation, Layer, Matrix } from "@/manual/ui";

export function Module7() {
  return (
    <>
      <header id="m7" className="scroll-mt-24 mt-14 mb-8 max-w-3xl">
        <p className="font-mono text-xs tracking-[0.14em] text-accent uppercase">
          Module 7 · Topics 63–66 · Modern Hardware &amp; AI Memory
        </p>
        <h2 className="mt-1 text-3xl font-semibold tracking-tight">
          Modern Memory Fabrics, Packaging &amp; Accelerator Memory
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Explore how modern GPUs, AI accelerators, and cloud servers break past traditional RAM limits using vertically stacked High-Bandwidth Memory (HBM), CXL memory expansion pools, modular chiplets (UCIe), and software-managed scratchpad memories.
        </p>
      </header>
      <Topic63 />
      <Topic64 />
      <Topic65 />
      <Topic66 />
    </>
  );
}

function Topic63() {
  return (
    <Chapter
      id="t63"
      n={63}
      title="High-Bandwidth Memory (HBM) & 2.5D/3D Packaging"
      kicker="Stacked DRAM dies, Through-Silicon Vias (TSVs), base logic dies, silicon interposers, and scaling across HBM2e/HBM3/HBM3e/HBM4."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Conventional DDR5 DIMMs drive 64 data pins per channel across 10+ cm of FR-4 PCB trace, forcing high termination energy (~15–25 pJ/bit) and severe I/O pin-count ceilings around the package perimeter. Yet a modern GPU or training ASIC needs <strong>4–8 TB/s</strong> of DRAM bandwidth! High-Bandwidth Memory (<strong>HBM</strong>) breaks the PCB perimeter wall by stacking DRAM dies vertically with <strong>Through-Silicon Vias (TSVs)</strong> and placing the entire stack millimeters away from the compute die on a <strong>2.5D silicon interposer</strong>, widening the bus from 64 bits to <strong>1,024 bits (HBM2e–HBM3e)</strong> and <strong>2,048 bits (HBM4)</strong> per stack!
        </p>
      </Layer>

      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>3D Stack Anatomy (Base Logic Die + KGSD DRAM Stack).</strong> Each HBM cube bonds a bottom <strong>Base Logic Die</strong> (hosting PHY I/O, BIST, IEEE 1500 test port, thermal sensors, and in HBM4 custom memory-controller/logic features) beneath 8-Hi, 12-Hi, or 16-Hi thinned DRAM dies (~30–50 µm thick) interconnected by vertical copper <strong>TSVs</strong> and micro-bumps (~25–40 µm pitch, transitioning to hybrid copper-to-copper bonding). Each DRAM die is split into independent <strong>pseudo-channels (PC)</strong>—HBM3 exposes 16 independent 64-bit pseudo-channels (32 total half-channels with 2×32-bit bursts) per 1,024-bit stack so small 32-byte/64-byte accesses don’t thrash the whole stack!
        </p>
        <p>
          <strong>2.5D Silicon Interposer (CoWoS-S / CoWoS-L / EMIB).</strong> Because sub-5 µm trace pitch cannot be etched on organic substrates, the compute XPU and surrounding HBM stacks sit side-by-side on a passive silicon interposer (or embedded silicon bridge in CoWoS-L/EMIB). Ultra-short 1–3 mm wires keep capacitance around ~0.3–0.6 pF/mm, allowing multi-gigabit single-ended signaling at ~<strong>3.5–4.0 pJ/bit</strong>—a 4× energy saving over GDDR6/DDR5!
        </p>
      </Layer>

      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Thermal Coupling &amp; Non-Uniform Stack Refresh.</strong> Stacking 12–16 DRAM dies directly beside a 700 W–1,200 W compute die traps heat inside upper DRAM tiers. Because DRAM capacitor retention drops exponentially with temperature (halving roughly every 10 °C above 85 °C), HBM controllers poll per-stack thermal sensors (<code className="font-mono text-[0.88em]">TEMP</code>) and dynamically double refresh rate (<code className="font-mono text-[0.88em]">tREFI</code> compression) or throttle command issue before row data leaks away. Meanwhile, repairable redundant TSVs (spare TSV columns switched via e-fuse) prevent a single open micro-bump from scrapping an entire Known-Good Stacked Die (KGSD).
        </p>
        <Callout kind="warning" title="Known-Good Die Yield Compounding">
          If a 16-Hi HBM4 stack bonds 16 DRAM dies plus 1 logic base die, a 98% bare-die yield compounds to 0.98¹⁷ ≈ 70.9% stack yield unless aggressive wafer-level burn-in, ECC, and spare TSV/row redundancy are built in.
        </Callout>
      </Layer>

      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.63 — HBM Per-Stack Peak Bandwidth"
          expr="BW_stack = (BusWidth_bits / 8) × PinDataRate_Gbps   |   BW_chip = N_stacks × BW_stack"
          note="HBM2e–HBM3e use 1,024 data bits (128 B/transfer); HBM4 doubles interface width to 2,048 bits (256 B/transfer)."
        />
        <p>
          <strong>Worked Generational Scaling Example (8-Stack AI Accelerator):</strong><br />
          • <strong>HBM2e (3.6 Gbps × 1,024b):</strong> 128 B × 3.6 GT/s = <strong>460.8 GB/s</strong> per stack (3.69 TB/s across 8 stacks).<br />
          • <strong>HBM3 (6.4 Gbps × 1,024b):</strong> 128 B × 6.4 GT/s = <strong>819.2 GB/s</strong> per stack.<br />
          • <strong>HBM3e (9.6 Gbps × 1,024b):</strong> 128 B × 9.6 GT/s = <strong>1,228.8 GB/s (1.23 TB/s)</strong> per stack (9.83 TB/s across 8 stacks).<br />
          • <strong>HBM4 (8.0 Gbps × 2,048b):</strong> 256 B × 8.0 GT/s = <strong>2,048 GB/s (2.0 TB/s)</strong> per stack—hitting <strong>16+ TB/s</strong> on an 8-stack package without pushing SERDES speeds!
        </p>
      </Layer>

      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="2.5D Silicon Interposer + 3D TSV HBM Stack Cross-Section">
          <svg viewBox="0 0 640 190" className="h-auto w-full" role="img" aria-label="2.5D silicon interposer and 3D HBM stack">
            {/* Package substrate */}
            <rect x="20" y="152" width="600" height="24" rx="3" fill="var(--color-surface-2)" stroke="var(--color-border)" />
            <text x="320" y="168" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Organic Package Substrate + C4 Bumps (Board Power &amp; PCIe/CXL)</text>

            {/* Silicon Interposer */}
            <rect x="44" y="122" width="552" height="22" rx="3" fill="var(--color-trace-bl)" fillOpacity="0.16" stroke="var(--color-trace-bl)" />
            <text x="320" y="137" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="9" fontFamily="IBM Plex Mono, monospace">2.5D Silicon Interposer (1,024 / 2,048 Sub-µm Metal Wires, 1–3 mm Reach)</text>

            {/* XPU Compute Die */}
            <rect x="64" y="40" width="240" height="72" rx="5" fill="var(--color-surface-2)" stroke="var(--color-accent)" strokeWidth="1.6" />
            <text x="184" y="68" textAnchor="middle" fill="var(--color-accent)" fontSize="11" fontWeight="600" fontFamily="IBM Plex Mono, monospace">Compute XPU / GPU Die</text>
            <text x="184" y="86" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">L2 Slice + HBM PHY + Controllers</text>
            <text x="184" y="102" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">µBumps (~35 µm pitch)</text>

            {/* HBM Stack */}
            <rect x="366" y="92" width="210" height="20" rx="3" fill="var(--color-good)" fillOpacity="0.18" stroke="var(--color-good)" />
            <text x="471" y="106" textAnchor="middle" fill="var(--color-good)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Base Logic Die (PHY / BIST / Custom)</text>
            {[0, 1, 2, 3].map((tier) => (
              <g key={tier}>
                <rect
                  x="366"
                  y={70 - tier * 17}
                  width="210"
                  height="14"
                  rx="2"
                  fill="var(--color-surface-2)"
                  stroke="var(--color-trace-blb)"
                />
                <text
                  x="471"
                  y={80 - tier * 17}
                  textAnchor="middle"
                  fill="var(--color-fg)"
                  fontSize="8"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  DRAM Die Tier {tier + 1} (Pseudo-Ch)
                </text>
              </g>
            ))}
            {/* TSV pillars */}
            {[400, 445, 495, 540].map((tx) => (
              <line key={tx} x1={tx} y1="20" x2={tx} y2="112" stroke="var(--color-accent)" strokeWidth="1.6" strokeDasharray="3 2" />
            ))}
            <text x="471" y="13" textAnchor="middle" fill="var(--color-accent)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Vertical Copper TSVs (8-Hi / 12-Hi / 16-Hi)</text>

            {/* Interposer horizontal routing arrow */}
            <path d="M 304 112 L 304 128 L 366 128 L 366 112" fill="none" stroke="var(--color-good)" strokeWidth="2" />
          </svg>
        </DiagramFrame>

        <DiagramFrame title="HBM Generational Bandwidth &amp; Interface Width Scaling (Per Stack)">
          <svg viewBox="0 0 640 132" className="h-auto w-full" role="img" aria-label="HBM2e to HBM4 per-stack bandwidth scaling">
            {[
              { name: "HBM2e", spec: "1024b · 3.6 Gbps", bw: "461 GB/s", w: 105, col: "var(--color-muted)" },
              { name: "HBM3", spec: "1024b · 6.4 Gbps", bw: "819 GB/s", w: 185, col: "var(--color-trace-bl)" },
              { name: "HBM3e", spec: "1024b · 9.6 Gbps", bw: "1.23 TB/s", w: 280, col: "var(--color-accent)" },
              { name: "HBM4", spec: "2048b · 8.0+ Gbps", bw: "2.05+ TB/s", w: 430, col: "var(--color-good)" },
            ].map((row, idx) => (
              <g key={row.name}>
                <text x="16" y={28 + idx * 28} fill="var(--color-fg)" fontSize="10" fontWeight="600" fontFamily="IBM Plex Mono, monospace">{row.name}</text>
                <rect x="76" y={15 + idx * 28} width={row.w} height="18" rx="3" fill={row.col} fillOpacity="0.25" stroke={row.col} />
                <text x={84 + row.w} y={28 + idx * 28} fill={row.col} fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                  {row.bw} ({row.spec})
                </text>
              </g>
            ))}
          </svg>
        </DiagramFrame>
      </Layer>

      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Off-chip &amp; in-package DRAM architectures"
          headers={["Memory Tech", "Per-Module/Stack BW", "Capacity Density", "Energy / Bit", "Primary Bottleneck"]}
          rows={[
            ["DDR5 RDIMM", "51.2–64 GB/s", "Very High (128–512 GB/DIMM)", "~18–25 pJ/b", "64-bit PCB channel pin limit"],
            ["GDDR6 / GDDR7", "64–128 GB/s", "Low (16–24 Gb/pkg)", "~10–14 pJ/b", "High PAM3/PAM4 SERDES power"],
            ["HBM3e (1024b)", "1,229 GB/s", "Medium (24–36 GB/stack)", "~3.5 pJ/b", "Interposer reticle &amp; stack thermal"],
            ["HBM4 (2048b)", "2,048+ GB/s", "High (36–64 GB/stack)", "~2.8–3.2 pJ/b", "2048 micro-bump shoreline &amp; TSV yield"],
          ]}
        />
      </Layer>

      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify pseudo-channel isolation so 32 B/64 B sparse accesses do not trigger unnecessary same-bank collisions across independent PCs.",
            "Confirm dynamic thermal refresh scaling (tREFI reduction above 85 C) covers worst-case 12-Hi/16-Hi upper-tier DRAM hotspots.",
            "Validate redundant TSV lane remapping and base-die PHY loopback BIST across all 1,024 or 2,048 channels before CoWoS assembly sign-off.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic64() {
  return (
    <Chapter
      id="t64"
      n={64}
      title="Compute Express Link (CXL) & Disaggregated Memory"
      kicker="CXL.io, CXL.cache, and CXL.mem protocols, memory capacity expansion, and CXL 3.x fabric pooling & sharing across hosts."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Server CPUs hit a structural <strong>memory capacity wall</strong>: motherboard DIMM slots cap per-socket DRAM channels, leaving stranded memory idle on underutilized nodes while AI and in-memory database servers run out of RAM. <strong>Compute Express Link (CXL)</strong> solves this by running cache-coherent load/store memory semantics directly over the standard PCIe 5.0/6.0 electrical PHY—letting servers attach terabytes of pooled or tiered DRAM across a switched fabric without custom coherency pins!
        </p>
      </Layer>

      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>The Three Multiplexed CXL Sub-Protocols (Over PCIe FlexBus / 68B &amp; 256B Flits):</strong><br />
          • <strong>CXL.io:</strong> Enhanced PCIe protocol handling link initialization, enumeration, MMIO register setup, interrupts, and bulk DMA.<br />
          • <strong>CXL.cache:</strong> Lets an accelerator (Type 1 NIC or Type 2 GPU/FPGA) issue coherent 64-byte read/ownership requests directly into the host CPU’s cache hierarchy—allowing accelerators to share pointer-rich host structures without explicit <code className="font-mono text-[0.88em]">dma_map</code> copies.<br />
          • <strong>CXL.mem:</strong> Lets the host CPU treat device-attached DRAM (Type 2 accelerator memory or Type 3 memory expander) as <strong>System-Physical Address (SPA)</strong> cacheable memory using standard <code className="font-mono text-[0.88em]">MOV</code> loads/stores! Host LLC misses travel across <code className="font-mono text-[0.88em]">CXL.mem</code> master-to-subordinate flits (~150–250 ns total round-trip, roughly +70–120 ns beyond local DDR5).
        </p>
        <p>
          <strong>Device Types &amp; Host-Managed Coherency.</strong> Type 1 uses <code className="font-mono text-[0.88em]">.io + .cache</code> (smart NICs); Type 2 uses all three (<code className="font-mono text-[0.88em]">.io + .cache + .mem</code> for accelerators); Type 3 uses <code className="font-mono text-[0.88em]">.io + .mem</code> (pure capacity/bandwidth expanders). Notice the asymmetry in CXL 1.1/2.0: the Host CPU acts as the <em>coherency home agent</em> and maintains a snoop filter/directory, sparing Type 3 expanders from implementing a full CPU snooping directory.
        </p>
      </Layer>

      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>CXL 3.0/3.1 Back-Invalidation (<code className="font-mono text-[0.88em]">BI-SNP</code> / <code className="font-mono text-[0.88em]">BI-FWD</code>) &amp; Multi-Host Memory Sharing.</strong> CXL 2.0 introduced single-level switching and <strong>Dynamic Capacity Devices (DCD)</strong> for exclusive memory <em>pooling</em> (assigning disjoint chunks to different hosts). CXL 3.x goes further: true <strong>shared coherent memory</strong> across up to 4,096 nodes over PCIe Gen6 PAM4 256B flits! Because multiple hosts can now cache the <em>same</em> Global Fabric Attached Memory (GFAM) line simultaneously, CXL 3.x adds <strong>Device-to-Host Back-Invalidation (<code className="font-mono text-[0.88em]">BI</code>)</strong> channels inside <code className="font-mono text-[0.88em]">CXL.mem</code> so a shared memory controller or switch directory can snoop/evict lines out of Host A when Host B requests exclusive write ownership!
        </p>
      </Layer>

      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.64 — Tiered Local DRAM + CXL Effective Latency"
          expr="T_eff = p_local · T_DRAM + (1 - p_local) · (T_DRAM + T_CXL_switch + T_flit)"
          note="Hot-page promotion (DAMON / NUMA balancing) keeps p_local > 85–95% so CXL capacity costs <5% IPC."
        />
        <p>
          <strong>Worked Bandwidth &amp; Latency Example (x16 PCIe 5.0 vs. PCIe 6.0 CXL Type 3):</strong><br />
          • A <strong>x16 CXL 2.0 (PCIe 5.0 @ 32 GT/s)</strong> card provides <strong>64 GB/s unidirectional (128 GB/s bidirectional)</strong>—roughly equal to 1.2 DDR5 channels while adding 512 GB–2 TB of capacity.<br />
          • If local DDR5 takes <code className="font-mono text-[0.88em]">90 ns</code> and direct CXL 3.0 Type 3 takes <code className="font-mono text-[0.88em]">185 ns</code> (through 1 switch hop: <code className="font-mono text-[0.88em]">235 ns</code>), keeping 90% of hot accesses in local DRAM yields <code className="font-mono text-[0.88em]">T_eff = 0.90(90) + 0.10(185) = 99.5 ns</code>—unlocking 4× memory capacity for only a 10.5% average DRAM latency shift!
        </p>
      </Layer>

      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="CXL Protocol Stack Multiplexing Over PCIe 5.0/6.0 FlexBus PHY">
          <svg viewBox="0 0 640 155" className="h-auto w-full" role="img" aria-label="CXL.io, CXL.cache, and CXL.mem protocol stack">
            <rect x="24" y="16" width="184" height="58" rx="4" fill="var(--color-surface-2)" stroke="var(--color-muted)" />
            <text x="116" y="38" textAnchor="middle" fill="var(--color-fg)" fontSize="10.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">CXL.io</text>
            <text x="116" y="54" textAnchor="middle" fill="var(--color-muted)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Discovery, Config, DMA</text>
            <text x="116" y="67" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">(Type 1, 2, 3)</text>

            <rect x="228" y="16" width="184" height="58" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
            <text x="320" y="38" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="10.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">CXL.cache</text>
            <text x="320" y="54" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Device Snoops Host RAM</text>
            <text x="320" y="67" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="8" fontFamily="IBM Plex Mono, monospace">(Type 1 &amp; Type 2)</text>

            <rect x="432" y="16" width="184" height="58" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="524" y="38" textAnchor="middle" fill="var(--color-good)" fontSize="10.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">CXL.mem</text>
            <text x="524" y="54" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Host Load/Store + BI-SNP</text>
            <text x="524" y="67" textAnchor="middle" fill="var(--color-good)" fontSize="8" fontFamily="IBM Plex Mono, monospace">(Type 2 &amp; Type 3)</text>

            <rect x="24" y="88" width="592" height="24" rx="4" fill="var(--color-accent)" fillOpacity="0.16" stroke="var(--color-accent)" />
            <text x="320" y="104" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">ARB / MUX + 68B (CXL 2.0) or 256B PAM4 Flit Packing (CXL 3.0)</text>

            <rect x="24" y="120" width="592" height="24" rx="4" fill="var(--color-surface-2)" stroke="var(--color-border)" />
            <text x="320" y="136" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">PCIe 5.0 (32 GT/s NRZ) / PCIe 6.0 (64 GT/s PAM4) FlexBus Electrical PHY</text>
          </svg>
        </DiagramFrame>

        <DiagramFrame title="CXL 3.x Multi-Host Fabric Switch: Memory Pooling (DCD) vs. Coherent Sharing">
          <svg viewBox="0 0 640 165" className="h-auto w-full" role="img" aria-label="CXL 3.x multi-host memory pooling and coherent sharing">
            {[
              { x: 40, label: "Host 0 (CPU+LLC)" },
              { x: 245, label: "Host 1 (CPU+LLC)" },
              { x: 450, label: "Host 2 (AI Node)" },
            ].map((h) => (
              <g key={h.label}>
                <rect x={h.x} y="14" width="150" height="32" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
                <text x={h.x + 75} y="34" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">{h.label}</text>
                <line x1={h.x + 75} y1="46" x2={h.x + 75} y2="70" stroke="var(--color-accent)" strokeWidth="1.8" />
              </g>
            ))}

            <rect x="60" y="70" width="520" height="32" rx="4" fill="var(--color-accent)" fillOpacity="0.14" stroke="var(--color-accent)" />
            <text x="320" y="90" textAnchor="middle" fill="var(--color-accent)" fontSize="10" fontWeight="600" fontFamily="IBM Plex Mono, monospace">CXL 3.x Fabric Switch (P2P Routing + Dynamic Capacity + BI-SNP Directory)</text>

            <line x1="160" y1="102" x2="160" y2="122" stroke="var(--color-good)" strokeWidth="2" />
            <line x1="480" y1="102" x2="480" y2="122" stroke="var(--color-trace-blb)" strokeWidth="2" />

            <rect x="40" y="122" width="250" height="32" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="165" y="142" textAnchor="middle" fill="var(--color-good)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Pooled DCD Slice (Exclusive / Host)</text>

            <rect x="340" y="122" width="260" height="32" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-blb)" />
            <text x="470" y="142" textAnchor="middle" fill="var(--color-trace-blb)" fontSize="9" fontFamily="IBM Plex Mono, monospace">GFAM Shared Pool (Multi-Host Coherent)</text>
          </svg>
        </DiagramFrame>
      </Layer>

      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="CXL device classes &amp; pooling modes"
          headers={["Class / Mode", "Protocols", "Coherency Scope", "Typical Workload"]}
          rows={[
            ["Type 1 Device", "CXL.io + CXL.cache", "Device caches Host DRAM", "SmartNICs, coherent DPUs, inline crypto"],
            ["Type 2 Device", "CXL.io + .cache + .mem", "Mutual Host + Device memory", "Disaggregated GPUs, FPGA accelerators"],
            ["Type 3 Expander", "CXL.io + CXL.mem", "Host-managed or BI-coherent", "Terabyte RAM expansion &amp; CXL 3.x pooling"],
            ["RDMA / RoCEv2", "Network Verbs (non-load/store)", "Software message passing", "Cross-rack cluster fabrics (&gt;2 µs hop)"],
          ]}
        />
      </Layer>

      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify CXL.mem Host-to-Device and Device-to-Host Back-Invalidation (BI-SNP) channels cannot deadlock under full switch credit saturation.",
            "Confirm NUMA distance tables (ACPI CDAT / HMAT) expose CXL tiers cleanly so OS kernels separate Tier-0 DDR5 from Tier-1 CXL.",
            "Validate PCIe 6.0 PAM4 FEC retry and flit CRC containment before allowing corrupted CXL.mem cachelines into Host LLC.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic65() {
  return (
    <Chapter
      id="t65"
      n={65}
      title="Chiplet Interconnects & Memory Semantics"
      kicker="Die-to-die physical and logical links such as UCIe carrying coherent memory semantics across disaggregated compute and memory chiplets."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Monolithic 800 mm² reticle-limited server and AI dies suffer catastrophic wafer-defect yield loss and lock memory controllers to the same expensive leading-edge logic node (3 nm / 2 nm) as CPU cores, even though analog PHYs and I/O barely shrink! Splitting an SoC into modular <strong>chiplets</strong> solves yield and heterogeneous process scaling—but only if die-to-die (<strong>D2D</strong>) links like <strong>UCIe (Universal Chiplet Interconnect Express)</strong> carry full-speed coherent memory protocols (<code className="font-mono text-[0.88em]">CHI</code>, <code className="font-mono text-[0.88em]">CXL</code>, <code className="font-mono text-[0.88em]">AXI</code>) across chiplet edges with near-on-die latency and energy!
        </p>
      </Layer>

      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>UCIe Protocol &amp; D2D Stack Architecture.</strong> UCIe cleanly splits into three layers:<br />
          1. <strong>Protocol Layer:</strong> Maps native upper-layer protocols—<code className="font-mono text-[0.88em]">PCIe / CXL.io / CXL.cache / CXL.mem</code> or raw <strong>Streaming Mode</strong> (carrying proprietary coherent fabrics like ARM <code className="font-mono text-[0.88em]">CHI</code>, AMD Infinity Fabric, or custom NoCs) onto 64 B / 256 B flits.<br />
          2. <strong>Die-to-Die (D2D) Adapter:</strong> Executes CRC + link-level retry buffers, power-state negotiation, and parameter exchange across chiplets.<br />
          3. <strong>Physical Layer (2D Standard vs. 2.5D Advanced Package):</strong> Standard organic packaging spaces bumps at ~100–130 µm (~25–150 GB/s per mm of die shoreline), whereas Advanced 2.5D bridges (EMIB, CoWoS-S/L) tighten micro-bump pitch to 25–45 µm—hitting <strong>1.3+ TB/s per mm of shoreline</strong> at <strong>&lt;0.3–0.5 pJ/bit</strong> and <strong>~2 ns</strong> link latency!
        </p>
        <p>
          <strong>Cross-Chiplet Coherency &amp; Credit Deadlock Avoidance.</strong> When Compute Chiplet A misses its local L2 and probes a Home Node on Compute Chiplet B or an I/O-Memory Die, virtual channels (<code className="font-mono text-[0.88em]">REQ</code>, <code className="font-mono text-[0.88em]">SNP</code>, <code className="font-mono text-[0.88em]">RSP</code>, <code className="font-mono text-[0.88em]">DAT</code>) must retain strict <strong>protocol-level credit isolation</strong> across the D2D link so blocked data responses never stall coherence snoop progress!
        </p>
      </Layer>

      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Sub-NUMA Clustering (SNC) Across Chiplets.</strong> Even at 0.4 pJ/bit, crossing two UCIe hops adds ~8–15 ns relative to an on-die mesh stop. High-core-count CPUs (AMD EPYC Zen CCD+IOD, Intel Xeon Granite Rapids Compute+I/O tiles) group nearby LLC slices and local DDR/HBM controllers into <strong>Sub-NUMA domains</strong> so OS threads allocate memory on the closest chiplet’s controller, avoiding cross-interconnect bandwidth amplification during heavy all-to-all traffic!
        </p>
      </Layer>

      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.65 — Die Shoreline Bandwidth &amp; Energy Budget"
          expr="BW_D2D = Shoreline_mm × Density_GBps_per_mm   |   P_link = BW_bits_per_s × E_pJ_per_bit"
          note="Shoreline density dictates whether chiplets can behave as a single unified coherent cache fabric."
        />
        <p>
          <strong>Worked Chiplet Shoreline Calculation:</strong><br />
          • Suppose two Compute Chiplets share a <strong>12 mm</strong> edge using Advanced UCIe 2.0 at <strong>1,300 GB/s/mm</strong> (bidirectional) and <strong>0.30 pJ/bit</strong>.<br />
          • Total D2D bandwidth = <code className="font-mono text-[0.88em]">12 mm × 1.3 TB/s/mm = 15.6 TB/s</code>! Power at 50% activity = <code className="font-mono text-[0.88em]">(15.6 TB/s × 8 bits × 0.5) × 0.30 pJ = 18.7 W</code>—less than 2% of a 1,000 W accelerator TDP!
        </p>
      </Layer>

      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="UCIe Die-to-Die Coherent Stack (Compute Chiplet ↔ Memory/I/O Chiplet)">
          <svg viewBox="0 0 640 165" className="h-auto w-full" role="img" aria-label="UCIe die to die coherent chiplet interconnect">
            {/* Chiplet A */}
            <rect x="20" y="16" width="230" height="134" rx="5" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
            <text x="135" y="34" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="10" fontWeight="600" fontFamily="IBM Plex Mono, monospace">Compute Chiplet A (3 nm)</text>
            <rect x="34" y="46" width="202" height="24" rx="3" fill="var(--color-bg)" stroke="var(--color-border)" />
            <text x="135" y="62" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Cores + L2 + CHI / CXL Protocol</text>
            <rect x="34" y="78" width="202" height="24" rx="3" fill="var(--color-bg)" stroke="var(--color-accent)" />
            <text x="135" y="94" textAnchor="middle" fill="var(--color-accent)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">D2D Adapter (Flit CRC + Retry)</text>
            <rect x="34" y="110" width="202" height="26" rx="3" fill="var(--color-good)" fillOpacity="0.15" stroke="var(--color-good)" />
            <text x="135" y="127" textAnchor="middle" fill="var(--color-good)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">UCIe PHY (Forwarded Clock + Lanes)</text>

            {/* Bridge */}
            <rect x="256" y="108" width="128" height="30" rx="3" fill="var(--color-accent)" fillOpacity="0.2" stroke="var(--color-accent)" />
            <text x="320" y="121" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">2.5D Bridge / EMIB</text>
            <text x="320" y="133" textAnchor="middle" fill="var(--color-accent)" fontSize="8" fontFamily="IBM Plex Mono, monospace">~2 ns · 0.3 pJ/bit</text>
            <line x1="236" y1="123" x2="256" y2="123" stroke="var(--color-good)" strokeWidth="2.2" />
            <line x1="384" y1="123" x2="404" y2="123" stroke="var(--color-good)" strokeWidth="2.2" />

            {/* Chiplet B */}
            <rect x="390" y="16" width="230" height="134" rx="5" fill="var(--color-surface-2)" stroke="var(--color-trace-blb)" />
            <text x="505" y="34" textAnchor="middle" fill="var(--color-trace-blb)" fontSize="10" fontWeight="600" fontFamily="IBM Plex Mono, monospace">Memory / I/O Hub Die (6 nm)</text>
            <rect x="404" y="46" width="202" height="24" rx="3" fill="var(--color-bg)" stroke="var(--color-border)" />
            <text x="505" y="62" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Home Node + LLC Slice + DDR/HBM MC</text>
            <rect x="404" y="78" width="202" height="24" rx="3" fill="var(--color-bg)" stroke="var(--color-accent)" />
            <text x="505" y="94" textAnchor="middle" fill="var(--color-accent)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">D2D Adapter (VC Credit Isolated)</text>
            <rect x="404" y="110" width="202" height="26" rx="3" fill="var(--color-good)" fillOpacity="0.15" stroke="var(--color-good)" />
            <text x="505" y="127" textAnchor="middle" fill="var(--color-good)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">UCIe PHY (1.3+ TB/s/mm)</text>
          </svg>
        </DiagramFrame>

        <DiagramFrame title="Coherence Virtual Channels Carried Over Streaming D2D Flits">
          <svg viewBox="0 0 640 100" className="h-auto w-full" role="img" aria-label="Coherent virtual channels over chiplet link">
            {[
              { lbl: "VC0: REQ", desc: "ReadShared / ReadUnique", col: "var(--color-trace-bl)", x: 20 },
              { lbl: "VC1: SNP", desc: "Snoop Forward / Inv", col: "var(--color-accent)", x: 175 },
              { lbl: "VC2: RSP", desc: "CompAck / SnpResp", col: "var(--color-trace-blb)", x: 330 },
              { lbl: "VC3: DAT", desc: "64B Cacheline Payload", col: "var(--color-good)", x: 485 },
            ].map((vc) => (
              <g key={vc.lbl}>
                <rect x={vc.x} y="16" width="135" height="64" rx="4" fill="var(--color-surface-2)" stroke={vc.col} />
                <text x={vc.x + 67} y="40" textAnchor="middle" fill={vc.col} fontSize="10" fontWeight="600" fontFamily="IBM Plex Mono, monospace">{vc.lbl}</text>
                <text x={vc.x + 67} y="60" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">{vc.desc}</text>
              </g>
            ))}
          </svg>
        </DiagramFrame>
      </Layer>

      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Die-to-die vs. off-package interconnect regimes"
          headers={["Packaging Tier", "Bump Pitch", "Shoreline BW/mm", "Energy / Bit", "Typical Latency"]}
          rows={[
            ["UCIe Standard (2D Organic)", "100–130 µm", "28–150 GB/s/mm", "~0.5–0.8 pJ/b", "2–4 ns"],
            ["UCIe Advanced (EMIB / CoWoS)", "25–55 µm", "500–1,350 GB/s/mm", "~0.25–0.4 pJ/b", "1.5–2.5 ns"],
            ["Hybrid 3D Cu-Cu Bonding", "4–9 µm", "4,000+ GB/s/mm²", "&lt;0.05 pJ/b", "&lt;1 cycle (3D L3)"],
            ["Board PCIe / CXL Cable", "SERDES", "16–64 GB/s per x16", "4–8 pJ/b", "80–200 ns"],
          ]}
        />
      </Layer>

      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify distinct credit pools per coherence virtual channel (REQ, SNP, RSP, DAT) across the D2D adapter so protocol deadlock is impossible.",
            "Confirm lane-repair spare-lane muxing operates cleanly after thermal cycling without corrupting 256-bit flit CRC framing.",
            "Measure cross-chiplet pointer-chase latency vs. intra-chiplet LLC hit latency and expose chiplet NUMA boundaries via ACPI SLIT/HMAT.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic66() {
  return (
    <Chapter
      id="t66"
      n={66}
      title="Scratchpad Memories, SPM vs. Cache & Near/In-Memory Compute"
      kicker="Software-managed SRAM scratchpads, GPU shared memory (SMEM), and Compute-in-Memory (CIM) / Processing-in-Memory (PIM) reducing data movement."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Hardware caches expend 30–50% of array area and dynamic energy on Tag RAMs, parallel comparators, LRU replacement metadata, and miss-handling FSMs—all to guess what software wants next. For deterministic tensor tiling, DSP kernels, and GPU threadblocks where access schedules are known statically at compile time, <strong>Scratchpad Memories (SPM)</strong> delete the tag hardware completely! Going one step further, <strong>Processing-in-Memory (PIM)</strong> and <strong>Compute-in-Memory (CIM)</strong> eliminate the wire fetch altogether by embedding ALUs inside DRAM banks or executing dot-products directly inside SRAM/RRAM bitcells!
        </p>
      </Layer>

      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Hardware Cache vs. Software-Managed SPM / GPU SMEM.</strong> An SPM occupies its own explicit address range (or explicit instructions like <code className="font-mono text-[0.88em]">ld.shared</code> / <code className="font-mono text-[0.88em]">TMA</code> async copy on GPUs). There are zero Tag RAMs, zero misses, and zero coherence snoops! Instead, an asynchronous DMA engine (<code className="font-mono text-[0.88em]">cp.async</code> / NPU DMA) streams tiles into a <strong>32-bank SRAM array</strong> while ALUs compute on the previous double-buffered tile. The sole performance hazard is a <strong>bank conflict</strong>: when 32 threads in a warp address distinct rows mapping to the <em>same</em> <code className="font-mono text-[0.88em]">bank = (addr &gt;&gt; 2) % 32</code>, hardware serializes the accesses unless padding or swizzling spreads addresses across all 32 banks!
        </p>
        <p>
          <strong>Near-Memory (HBM-PIM / AxDIMM) vs. In-Memory Compute (CIM).</strong><br />
          • <strong>Digital Near-Bank PIM:</strong> Places FP16/BF16 MAC engines directly beside every DRAM bank (e.g., HBM-PIM / AiM). Instead of pulling 1 TB/s of weight matrices over TSVs and interposers to the GPU just to multiply by 1 vector (memory-bound GEMV with AI &lt; 1 FLOP/byte!), every bank reads its own local row buffer in parallel—multiplying effective internal bandwidth by <strong>4×–8×</strong>!<br />
          • <strong>Analog / Digital SRAM CIM:</strong> Activates multiple SRAM wordlines simultaneously with DAC-weighted inputs; bitline charge/current sums <code className="font-mono text-[0.88em]">∑ x_i · w_ij</code> inside the memory array before ADC/digital readout—approaching <strong>100+ TOPS/W</strong> for quantized inference.
        </p>
      </Layer>

      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Real-Time WCET Determinism &amp; GPU SMEM/L1 Unified Carving.</strong> Safety-critical automotive/aerospace microcontrollers rely on SPMs because worst-case execution time (WCET) is exact (1 cycle every time, zero eviction jitter). Meanwhile, modern GPUs unify L1D and Shared Memory into a single configurable SRAM macro (e.g., 128–256 KB per SM partitioned dynamically between programmer-managed SMEM, hardware L1D cache, and Tensor Core <code className="font-mono text-[0.88em]">TMEM</code>), getting hardware caching for irregular pointers alongside zero-tag SMEM for dense GEMM tiles.
        </p>
      </Layer>

      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.66 — Data-Movement Energy Ratio vs. ALU Energy (4 nm CMOS)"
          expr="E_DRAM_fetch (~640 pJ / 64b)   ≫   E_SRAM_read (~5 pJ)   ≫   E_FP16_MAC (~0.4 pJ)"
          note="Moving 64 bits from off-package DRAM burns over 1,000× the energy of one arithmetic operation!"
        />
        <p>
          <strong>Worked LLM Decode Acceleration (HBM-PIM vs. Standard GPU):</strong><br />
          • Autoregressive batch=1 LLM decode reads a 140 GB BF16 model per generated token (Arithmetic Intensity ≈ 1 FLOP/byte). On a 4 TB/s HBM3 GPU, 140 GB takes 35 ms (28 tokens/s), leaving 98% of Tensor Cores idle.<br />
          • Moving the BF16 GEMV into <strong>8× internal DRAM bank-group PIM ALUs</strong> exposes 16–24 TB/s of internal DRAM row-buffer bandwidth, cutting data movement energy across interposer + PHY by &gt;70% and lifting memory-bound GEMV throughput 3–5×!
        </p>
      </Layer>

      <Layer n={5} title="Visual diagram or interactive simulator">
        <DiagramFrame title="Hardware Cache (Tag Lookup + Miss FSM) vs. Software-Managed 32-Bank SPM / GPU SMEM">
          <svg viewBox="0 0 640 145" className="h-auto w-full" role="img" aria-label="Hardware cache vs software managed scratchpad">
            {/* Cache */}
            <rect x="20" y="16" width="286" height="114" rx="5" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="163" y="34" textAnchor="middle" fill="var(--color-accent)" fontSize="10" fontWeight="600" fontFamily="IBM Plex Mono, monospace">Hardware Cache (L1D)</text>
            <text x="163" y="54" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Address → Index + Tag RAM + N× XOR</text>
            <text x="163" y="72" textAnchor="middle" fill="var(--color-muted)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">25–40% Area/Power in Tags + MSHRs</text>
            <text x="163" y="90" textAnchor="middle" fill="var(--color-bad)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Unpredictable Misses / Eviction Jitter</text>
            <text x="163" y="112" textAnchor="middle" fill="var(--color-good)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Zero Programmer Burden (Transparent)</text>

            {/* SPM */}
            <rect x="334" y="16" width="286" height="114" rx="5" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="477" y="34" textAnchor="middle" fill="var(--color-good)" fontSize="10" fontWeight="600" fontFamily="IBM Plex Mono, monospace">Scratchpad / GPU SMEM (Tagless)</text>
            <text x="477" y="54" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Address → 32-Bank Crossbar → Data SRAM</text>
            <text x="477" y="72" textAnchor="middle" fill="var(--color-good)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">100% Data Bits · Zero Misses · WCET Exact</text>
            <text x="477" y="90" textAnchor="middle" fill="var(--color-accent)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Double-Buffered Async DMA (Ping/Pong)</text>
            <text x="477" y="112" textAnchor="middle" fill="var(--color-bad)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Bank Conflicts if Stride Hits Same Bank</text>
          </svg>
        </DiagramFrame>

        <DiagramFrame title="Processing-in-Memory (PIM) &amp; Compute-in-Memory (CIM) Collapsing Data Movement">
          <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Near-memory PIM and in-memory CIM compute">
            <rect x="20" y="18" width="184" height="84" rx="4" fill="var(--color-surface-2)" stroke="var(--color-bad)" />
            <text x="112" y="38" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">Traditional Von Neumann</text>
            <text x="112" y="58" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">DRAM → PHY → Bus → L2 → ALU</text>
            <text x="112" y="78" textAnchor="middle" fill="var(--color-bad)" fontSize="9" fontFamily="IBM Plex Mono, monospace">~640 pJ / 64b Moved</text>

            <rect x="228" y="18" width="184" height="84" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
            <text x="320" y="38" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">Near-Bank DRAM PIM</text>
            <text x="320" y="58" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Bank Row Buffer → Local MAC</text>
            <text x="320" y="78" textAnchor="middle" fill="var(--color-accent)" fontSize="9" fontFamily="IBM Plex Mono, monospace">4–8× Internal Bank BW</text>

            <rect x="436" y="18" width="184" height="84" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
            <text x="528" y="38" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">In-Array SRAM CIM</text>
            <text x="528" y="58" textAnchor="middle" fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Multi-WL Sum on Bitline</text>
            <text x="528" y="78" textAnchor="middle" fill="var(--color-good)" fontSize="9" fontFamily="IBM Plex Mono, monospace">100+ TOPS/W (Zero Weight Move)</text>
          </svg>
        </DiagramFrame>
      </Layer>

      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Cache vs. Scratchpad vs. PIM/CIM trade-offs"
          headers={["Architecture", "Tag / Coherence Overhead", "Software Control", "Best Workload Fit"]}
          rows={[
            ["Hardware Cache (L1–L3)", "High (~25–40% area/energy)", "Automatic / Transparent", "Irregular graphs, branches, SMP sharing"],
            ["Scratchpad / GPU SMEM", "Zero (explicit bank address)", "Explicit DMA + bank swizzle", "Dense GEMM, conv, real-time WCET DSP"],
            ["HBM-PIM / Near-Memory", "Zero (bank-local compute)", "Kernel offload / non-cacheable", "Memory-bound LLM decode GEMV, embeddings"],
            ["Analog/Digital CIM", "Zero (compute in bitcells)", "Static weight mapping + ADC", "Ultra-low-power edge AI inference"],
          ]}
        />
      </Layer>

      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Verify tensor DMA/TMA tile strides use XOR bank-swizzling so 32-thread GPU warps never collide on shared-memory banks.",
            "Confirm software explicitly flushes/invalidates host caches around PIM address regions before invoking near-bank DRAM compute.",
            "Validate bitcell noise margin and ADC quantization SNR across PVT corners for multi-wordline CIM macro activation.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}
