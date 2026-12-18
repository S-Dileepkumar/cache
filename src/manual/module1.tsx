import { Callout, Chapter, Checklist, DiagramFrame, Equation, Layer, Matrix } from "@/manual/ui";
import { SramLab } from "@/manual/SramLab";

export function Module1() {
  return (
    <>
      <header id="m1" className="scroll-mt-24 mb-8 max-w-3xl">
        <p className="font-mono text-xs tracking-[0.14em] text-accent uppercase">Module 1 · Topics 01–07 · Foundations</p>
        <h2 className="mt-1 text-3xl font-semibold tracking-tight">Memory Fundamentals</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Start here if you are new to computer architecture. This module explains why computers need several layers of memory (registers, caches, RAM, and SSDs), how memory cells store 1s and 0s, and why program habits make caches work so well. After Topic 03, try the interactive memory-cell lab below.
        </p>
      </header>
      <Topic1 />
      <Topic2 />
      <Topic3 />
      <SramLab />
      <Topic4 />
      <Topic5 />
      <Topic6 />
      <Topic7 />
      {/* END OF BATCH 1: READY FOR MODULE 2 & 3 */}
    </>
  );
}

function Topic1() {
  return (
    <Chapter
      id="t01"
      n={1}
      title="Memory hierarchy"
      kicker="Registers, L1/L2/L3, HBM, DDR, CXL, NVMe — four axes that never move together: latency, bandwidth, energy per bit, dollars per bit."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          A CMOS gate delay is set by current charging capacitance. An inverter’s effort delay grows with
          electrical fanout; a wire adds distributed resistance and capacitance, so an unrepeated line delays
          as <em>rcL²</em>. A register sits tens of microns from the ALU that consumes it. A DDR5 die sits
          centimeters of package, board, and connector away, behind a DRAM row decoder that is itself a
          memory. The electron does not care that the ISA promises a flat byte-addressable array. Physics
          returns a ladder: each rung is a different capacitor, a different voltage, and a different distance.
        </p>
        <p>
          The architect cannot pick one memory that is simultaneously fast, wide, dense, and cheap. SRAM
          needs six transistors and two supplies to hold a bit with no refresh. DRAM needs one transistor and
          a capacitor of order 10 fF, but the bit is analog, destructive, and leaking. Flash and NVMe store
          charge on a floating gate or trap and are fast only in comparison to a disk arm — still microseconds
          to tens of microseconds away from a 4 GHz core. The hierarchy exists because those device physics
          refuse to collapse onto one point in the PPA space.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Registers and the register file.</strong> An architectural register is a flip-flop or a latch
          pair, clocked on a defined edge, with a setup/hold window measured in picoseconds. The physical
          structure in an out-of-order core is larger than the ISA file: a Zen or Golden Cove core has on the
          order of 200+ physical integer registers plus a separate FP/vector file, read through a multi-ported
          SRAM or latch array. A 2-cycle ALU bypass network exists specifically so the consumer does not wait
          for the register-file write port. Energy is dominated by the local clock pin and the bitline/port
          mux inside a few hundred microns — typically well under a picojoule per source operand, orders of
          magnitude below an L1 hit.
        </p>
        <p>
          <strong>L1 / L2 / L3 SRAM.</strong> Private L1 is built from 6T (or 8T, for a decoupled read port)
          foundry bitcells tiled into mats. A wordline is a long polysilicon or metal gate that must rise
          against the gate capacitance of every access transistor on that row. A bitline is a metal wire
          spanning the column, precharged, then discharged only a hundred millivolts before a sense amp
          restores a digital level. L2 is the same circuit at a larger array, so the decoder tree and the
          global data bus dominate. L3 is sliced across a ring or mesh; the SRAM access is no longer the whole
          latency — the interconnect hop is. Apple’s P-cluster L2 and Intel’s shared L3 are NUCA: a hit in a
          nearby slice is not the same number of cycles as a hit in a far slice.
        </p>
        <p>
          <strong>HBM.</strong> High Bandwidth Memory stacks DRAM dies on a base logic die with through-silicon
          vias. The channel is very wide (1024 bits is the classic HBM2/2E width per stack, split into
          pseudo-channels) and the wires are short, so energy per bit drops versus a DIMM even though the
          core is still a 1T1C DRAM with activate, read, and precharge. Latency does not become SRAM latency.
          Bandwidth does become something a GPU or a many-core CPU can actually eat.
        </p>
        <p>
          <strong>DDR.</strong> A standard DIMM channel is 64 bits of data plus ECC in server parts. Commands
          (ACT, RD, PRE, REF) travel a unidirectional command/address bus; data is bidirectional and
          source-synchronous with a strobe (DQS). The PHY — delay-locked loops, on-die termination, decision
          feedback equalization on DDR5 — burns static and dynamic power whether or not the core wanted the
          byte. That PHY is why “DRAM energy” quoted at the cell is a lie used in marketing slides; the
          relevant number is energy at the SoC pins plus DRAM IDD.
        </p>
        <p>
          <strong>CXL.</strong> Compute Express Link runs cache-coherent or memory-semantic traffic over a
          PCIe physical layer. A CXL.mem device looks like a home agent and a memory controller on the far
          side of a serial link: flit packing, replay buffers, and a round trip through a retimer if the
          board is long. Use it for capacity (memory pooling, memory expanders), not for L3 replacement.
          Type 2/Type 3 device latency is typically a small multiple of local DDR, not a small multiple of L3.
        </p>
        <p>
          <strong>NVMe.</strong> The command is a submission-queue entry in host memory. The drive DMA’s the
          payload. Even an Optane-class or modern SLC read is a flash array access plus FTL lookup plus PCIe
          round trip. The core does not spin on it. A page cache in DRAM sits in front, which is itself a
          software hierarchy stacked on the hardware one.
        </p>
        <DiagramFrame title="Latency ladder at 3.0 GHz (order of magnitude, demand path)">
          <svg viewBox="0 0 640 220" className="h-auto w-full" role="img" aria-label="Latency ladder">
            {[
              ["Reg / bypass", 8, "0–1 cyc"],
              ["L1D", 36, "~4 cyc"],
              ["L2", 78, "~14 cyc"],
              ["L3 slice", 140, "~40 cyc"],
              ["DDR row-miss", 360, "~150 cyc"],
              ["CXL.mem", 480, "~300 cyc"],
              ["NVMe read", 620, "10⁴–10⁵ cyc"],
            ].map(([label, x, cyc]) => (
              <g key={String(label)}>
                <rect x={Number(x)} y={40} width={14} height={120} fill="var(--color-accent)" opacity={0.85} />
                <text
                  x={Number(x) + 7}
                  y={178}
                  fill="var(--color-muted)"
                  fontSize="9"
                  textAnchor="end"
                  transform={`rotate(-40 ${Number(x) + 7} 178)`}
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {label}
                </text>
                <text x={Number(x) + 7} y={32} fill="var(--color-fg)" fontSize="8" textAnchor="middle" fontFamily="IBM Plex Mono, monospace">
                  {cyc}
                </text>
              </g>
            ))}
            <text x="8" y="16" fill="var(--color-muted)" fontSize="10" fontFamily="IBM Plex Sans, sans-serif">
              Bar position is qualitative. NVMe does not fit a linear cycle axis; it is a different planet.
            </text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Latency is not one number.</strong> L1 load-use (address ready → data bypassed into an ALU)
          is not the same as L1 throughput (sustainable accesses per cycle). A 4-cycle load-use L1 can still
          accept two 64-bit loads per cycle if it is multi-banked. DRAM row-buffer hit latency (CAS only) is
          roughly a third of a row-miss (PRE + ACT + CAS). Random-pointer chasing never sees the bandwidth
          number on the DIMM label.
        </p>
        <p>
          <strong>Bandwidth has a concurrency requirement.</strong> A 51.2 GB/s DDR5-6400 channel that takes
          60 ns to return a random line delivers 64 bytes / 60 ns = 1.07 GB/s to a single outstanding miss.
          You need tens of misses in flight — across cores, MSHRs, and banks — before the pin bandwidth shows
          up in a benchmark. This is Little’s law, developed properly in topic 5. Hierarchy diagrams that
          quote only peak GB/s without occupancy are advertising.
        </p>
        <p>
          <strong>Energy per bit depends on swing and distance.</strong> An L1 bitline moves ~100 mV and is
          a few tens of femtofarads. A DDR DQ pin drives ~1 V into a few picofarads of termination. Partial
          swing on-die versus full swing off-package is a 100–1000× energy gap per bit. HBM sits between them:
          DRAM cell physics, short TSV channel, wide bus so you do not have to crank the per-pin rate as hard.
        </p>
        <p>
          <strong>Cost per bit sets the capacity wall.</strong> SRAM cell area at 5 nm high-density is on the
          order of 0.021 µm². A DRAM cell is a small integer of feature-sizes squared, historically ~6F²,
          because the capacitor is built vertically (trench or stack) and the access device is one transistor.
          NAND is cheaper still and does not offer random 64 B reads at DRAM latency. The hierarchy is also a
          bill of materials: you buy megabytes of SRAM, gigabytes of DRAM, terabytes of flash.
        </p>
        <p>
          <strong>Edge cases the ladder hides.</strong> Store-to-load forwarding (a hit in the store buffer,
          not in a cache). MMIO that must not be cached and must not be reordered into a posted write. ECC
          that adds a cycle on the L3 return path. Thermal throttling of HBM. CXL links that retrain.
          A “hit rate” measured in a user process does not include page-table walker DRAM traffic, which can
          dominate when the TLB misses on a huge sparse walk.
        </p>
        <Callout kind="warning" title="Do not average a bimodal latency">
          <p>
            A workload with a 96% L1 hit rate and a 4% full DRAM miss does not “feel like” 0.96×L1 + 0.04×DRAM
            to a dependent chain. A pointer chase pays the miss every time it misses; MLP only helps when
            independent misses overlap. Quote the distribution, not only the mean.
          </p>
        </Callout>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.1 — Supply energy to restore a partial-swing bitline"
          expr="E_BL = C_BL · V_DD · ΔV"
          note="The precharge device reconnects the line to the supply. Charge restored is C·ΔV; the supply pays that charge times V_DD. ½C(ΔV)² is the energy stored in the capacitor, not the energy drawn from VDD."
        />
        <Equation
          label="E.2 — Off-package full-swing pin energy, per edge"
          expr="E_pin ≈ C_pin · V_DQ²"
          note="Termination and driver topology change the constant factor. Use this as the scaling law: picofarads and a full volt, versus femtofarads and a tenth of a volt on a bitline."
        />
        <p>
          <strong>Worked numbers, labeled as order-of-magnitude, 3 nm class core + DDR5.</strong>
        </p>
        <p>
          On-die read development: take C_BL = 20 fF, V_DD = 0.75 V, ΔV = 100 mV before the sense amp fires.
          E_BL = 20×10⁻¹⁵ × 0.75 × 0.1 = 1.5 fJ per bitline. A differential read burns two bitlines, and the
          wordline plus sense-amp clock dwarf the bitline, so a realistic L1 subarray access is picajoules,
          not femtojoules — still on-die.
        </p>
        <p>
          Off-package: C_pin+trace ≈ 3 pF, V_DQ = 1.1 V. E_pin ≈ 3×10⁻¹² × 1.21 ≈ 3.6 pJ per edge per pin.
          A 64-bit beat has 64 DQ pins. Even if only half of them toggle, one beat is ~100 pJ, and a 64 B
          DDR5 burst is many beats. Call a full 64 B random line, PHY included, roughly 5–20 nJ. Compare
          1.5 fJ to 3.6 pJ: the pin edge is about 2400× one bitline’s small-signal restore, before counting
          the DRAM row activate that moved hundreds of bitlines inside the DRAM die.
        </p>
        <p>
          <strong>Bandwidth check at 3.0 GHz.</strong> One DDR5-6400 channel, 8 bytes wide: 6400×10⁶ transfers/s
          × 8 B = 51.2 GB/s peak. One core can issue 2 loads × 8 B × 3×10⁹ = 48 GB/s if every load misses to
          DRAM and the machine somehow keeps the bus full. It cannot: a single core does not have the MSHRs,
          the ROB window, or the bank parallelism. The hierarchy exists so that 48 GB/s of architectural loads
          collapses to a few GB/s of DRAM traffic.
        </p>
        <Matrix
          caption="Representative rungs — not a datasheet"
          headers={["Rung", "Latency", "Peak bandwidth", "Energy scale", "Capacity"]}
          rows={[
            ["Physical register", "0–1 cycle, bypassed", "Several reads / cycle / core", "< 1 pJ / operand", "Hundreds of regs"],
            ["L1D", "3–5 cycle load-use", "64–128 B / cycle / core", "5–20 pJ / access", "32–128 KB"],
            ["L2", "10–20 cycles", "32–64 B / cycle", "tens of pJ", "0.5–2 MB private, or a shared cluster"],
            ["L3", "30–80 cycles, NUCA", "Slice- and ring-limited", "0.1–1 nJ class", "Tens of MB per chiplet"],
            ["HBM3 stack", "~100 ns class", "Hundreds of GB/s per stack", "~2–7 pJ/bit on the channel", "Tens of GB"],
            ["DDR5 channel", "60–100 ns random", "51.2 GB/s at 6400", "~10 nJ / 64 B line", "Tens to hundreds of GB"],
            ["CXL.mem", "150–300 ns class", "PCIe/CXL lane limited", "Link + DRAM", "Pooled TB"],
            ["NVMe", "10–100 µs", "Single to double-digit GB/s", "µJ class per I/O", "Tens of TB"],
          ]}
        />
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <p>
          The ladder above is the static picture. The live circuit picture for the bottom of the on-die
          hierarchy — the 6T cell that implements every SRAM rung — is the sense-amp lab anchored after topic
          3. Step <span className="font-mono">Read 0</span> and watch that L1 “hit energy” is a 100 mV bitline
          event, not a rail-to-rail dump. That is why a cache made of this cell can sit on the far side of a
          4-cycle load-use path and still burn three orders of magnitude less energy than the DDR rung.
        </p>
        <DiagramFrame title="Where the capacitance actually sits">
          <svg viewBox="0 0 640 160" className="h-auto w-full" role="img" aria-label="Capacitance versus distance">
            <line x1="40" y1="80" x2="600" y2="80" stroke="var(--color-border)" />
            {[
              [80, "Bitline", "10–30 fF"],
              [200, "L1 data bus", "0.1–0.5 pF"],
              [340, "Die-to-die", "~1 pF"],
              [500, "DIMM DQ", "2–5 pF"],
            ].map(([x, name, c]) => (
              <g key={String(name)}>
                <circle cx={Number(x)} cy={80} r={6} fill="var(--color-accent)" />
                <text x={Number(x)} y={60} textAnchor="middle" fill="var(--color-fg)" fontSize="11" fontFamily="IBM Plex Sans, sans-serif">
                  {name}
                </text>
                <text x={Number(x)} y={110} textAnchor="middle" fill="var(--color-muted)" fontSize="11" fontFamily="IBM Plex Mono, monospace">
                  {c}
                </text>
              </g>
            ))}
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <p>
          Commercial cores spend area on the rungs that sit on the load-use critical path and buy capacity
          on the rungs that sit off it.
        </p>
        <Matrix
          caption="From the silicon trenches — who bought which rung"
          headers={["Core", "L1D", "L2", "Last-level", "What they refused to do"]}
          rows={[
            [
              "Intel Golden Cove",
              "48 KB, 12-way",
              "1.25 MB private",
              "Shared L3, inclusive of L2 on many client SKUs",
              "Did not grow L1 without adding ways; 12-way is the tag-power tax they accepted",
            ],
            [
              "AMD Zen 4",
              "32 KB, 8-way",
              "1 MB private",
              "32 MB/CCD L3, non-inclusive",
              "Kept L1 small and predictable; spent the area on L2 and a large victim-friendly L3",
            ],
            [
              "AMD Zen 5",
              "48 KB class L1D",
              "1 MB private",
              "CCD L3, still the bandwidth socket",
              "Finally spent L1 area once the front-end and FP width made 32 KB the limiter",
            ],
            [
              "Apple P-core",
              "128 KB class",
              "Shared P-cluster L2, 12–16 MB",
              "SLC / system cache above that",
              "Huge L1 because their load-use loop and huge ROB make L1 misses expensive in watts",
            ],
            [
              "ARM Cortex-X",
              "64 KB class on recent X",
              "Private L2, 1–2 MB",
              "Shared L3 cluster",
              "Configurable RAM — the implementer, not ARM, closes timing on the RAM",
            ],
          ]}
        />
        <Callout kind="insight" title="Area you spend twice">
          <p>
            A bigger L1 is not only more bitcells. It is a longer wordline, a slower decoder, a larger tag,
            and often another way-select mux level on the critical path. Teams that jumped from 32 KB to
            48 KB (Golden Cove, Zen 5) did it by adding ways or banks, not by lengthening the bitline until
            the sense amp missed the cycle.
          </p>
        </Callout>
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Every latency quote states the condition: load-use vs throughput, row-hit vs row-miss, local slice vs remote slice.",
            "Peak GB/s is reported next to the occupancy required to reach it (outstanding misses × line size / latency).",
            "Energy quotes say which capacitor and which voltage swing. Cell energy ≠ PHY energy ≠ bitline energy.",
            "Capacity quotes separate data bits from tag, ECC, and redundancy. A 32 KB cache is not a 32 KB SRAM macro.",
            "Any ‘average latency’ used in a performance model is paired with a dependency assumption (pointer chase vs MLP).",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic2() {
  return (
    <Chapter
      id="t02"
      n={2}
      title="SRAM and DRAM architecture"
      kicker="Six transistors that fight until one side wins, versus one transistor and a leaking capacitor that forgets on a schedule."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          A bit is a distinguishable charge or a distinguishable voltage. If you build it from two
          cross-coupled inverters, the voltages regenerate: leakage fights leakage and the winner is
          restored every time one side conducts. That is SRAM. It does not forget, and reading it does not
          have to destroy it, but you pay six transistors (or eight, if you split the read port) and the
          cell is large.
        </p>
        <p>
          If you build it from a capacitor, you store Q = C·V with C on the order of 10–20 fF. Subthreshold
          leakage of the access transistor, junction leakage, and capacitor dielectric leakage drain that
          charge in milliseconds. You also destroy the bit when you connect the capacitor to a bitline,
          because charge shares. That is DRAM. You pay one transistor, a vertical capacitor, a refresh
          timer, and a sense amplifier that must both decide the bit and write it back.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>6T SRAM, device by device.</strong> Two PMOS pull-ups (P1, P2) and two NMOS pull-downs
          (N1, N2) form the cross-coupled inverters. Two NMOS access devices (AX1, AX2) connect the internal
          nodes Q and Qb to the bitline pair BL and BLB. Gates of AX1 and AX2 are the wordline. In hold,
          WL = 0, access devices are off, and the inverters fight. The side whose internal node is high
          keeps its PMOS on just enough to replace leakage on the high node; the low side’s NMOS clamps the
          low node against leakage through the off PMOS and through the off access device.
        </p>
        <p>
          Foundry SRAM at 5 nm is not a planar textbook transistor. It is a FinFET or nanosheet cell with
          discrete fin counts. “Ratio” programming is done by fin count: pull-down 2 fins, access 1 fin,
          pull-up 1 fin is a common high-current sketch; high-density cells shave fins until read and write
          margins fail Monte-Carlo at the slow-slow, low-voltage, high-temperature corner. Published
          high-density 5 nm bitcells sit near 0.021 µm². That number, not the 6T schematic, is what a floorplan
          owner uses.
        </p>
        <p>
          <strong>1T1C DRAM.</strong> The access NMOS (or a vertical channel device) sits between the
          bitline and the storage node. The capacitor is a deep trench or a stacked cylinder, because a
          planar 20 fF capacitor at modern pitches does not exist. The cell is written by driving the bitline
          full-rail and raising the wordline above VDD by a boost (VPP) so the NMOS can pass a solid high
          without a Vt drop. It is read by floating the bitline at VDD/2, raising the wordline, and letting
          charge share. The bitline voltage moves by tens to a couple of hundred millivolts. A DRAM sense
          amp — itself a cross-coupled pair, often with an extra reference — then slams the bitline to a full
          0 or 1 and, because the wordline is still high, writes that full level back into the capacitor.
          The read is destructive until restore completes. Cut the wordline early and you have erased the row.
        </p>
        <p>
          <strong>Leakage and refresh.</strong> Every cell must be restored before its voltage falls below
          the sense amp’s ability to tell 0 from 1. The DRAM controller issues refresh commands at an average
          interval tREFI. DDR4 uses a 64 ms retention window at normal temperature: 8192 refresh commands ⇒
          tREFI = 7.8 µs, halved to 3.9 µs above 85 °C. DDR5 shortened the window to 32 ms, so tREFI is about
          3.9 µs at the normal rate. Each refresh occupies the bank for tRFC, which is hundreds of
          nanoseconds and grows with density (a 16 Gbit DDR5 device is often in the 200–300 ns class for
          all-bank refresh; fine-grained same-bank refresh exists so you do not stall every bank).
        </p>
        <DiagramFrame title="6T SRAM bistable pair vs 1T1C DRAM cell">
          <svg viewBox="0 0 640 200" className="h-auto w-full" role="img" aria-label="SRAM and DRAM cells">
            <text x="24" y="20" fill="var(--color-accent)" fontSize="12" fontFamily="IBM Plex Mono, monospace">
              6T SRAM
            </text>
            <text x="340" y="20" fill="var(--color-accent)" fontSize="12" fontFamily="IBM Plex Mono, monospace">
              1T1C DRAM
            </text>
            <rect x="70" y="50" width="70" height="36" fill="none" stroke="var(--color-fg)" />
            <rect x="70" y="110" width="70" height="36" fill="none" stroke="var(--color-fg)" />
            <text x="84" y="72" fill="var(--color-fg)" fontSize="11" fontFamily="IBM Plex Mono, monospace">
              INV
            </text>
            <text x="84" y="132" fill="var(--color-fg)" fontSize="11" fontFamily="IBM Plex Mono, monospace">
              INV
            </text>
            <path d="M140 68 H170 V128 H140" fill="none" stroke="var(--color-trace-q)" />
            <path d="M70 128 H40 V68 H70" fill="none" stroke="var(--color-trace-bl)" />
            <text x="24" y="168" fill="var(--color-muted)" fontSize="10" fontFamily="IBM Plex Sans, sans-serif">
              Regenerates. No refresh. Large.
            </text>
            <line x1="400" y1="70" x2="460" y2="70" stroke="var(--color-trace-bl)" strokeWidth="2" />
            <text x="400" y="62" fill="var(--color-trace-bl)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              BL
            </text>
            <rect x="460" y="56" width="28" height="28" fill="none" stroke="var(--color-fg)" />
            <text x="466" y="74" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              AX
            </text>
            <line x1="488" y1="70" x2="530" y2="70" stroke="var(--color-fg)" />
            <line x1="530" y1="50" x2="530" y2="110" stroke="var(--color-accent)" strokeWidth="2" />
            <line x1="546" y1="50" x2="546" y2="110" stroke="var(--color-accent)" strokeWidth="2" />
            <text x="520" y="128" fill="var(--color-accent)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              Cs ~ 15 fF
            </text>
            <text x="400" y="168" fill="var(--color-muted)" fontSize="10" fontFamily="IBM Plex Sans, sans-serif">
              Charge shares. Must restore. Must refresh.
            </text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>SRAM leakage modes.</strong> Subthreshold leakage through the off pull-down and the off
          access device, gate leakage through thin oxides, and junction leakage at the storage nodes. At high
          temperature the subthreshold slope does not save you: I_off roughly doubles every 8–10 °C in older
          planar models and is still strongly activated in FinFET. Standby power of a large L3 is why those
          arrays use higher-Vt bitcells, power-gated peripherals, and sometimes source-bias on the array.
        </p>
        <p>
          <strong>SRAM does not refresh, but it can lose state.</strong> Hold stability fails when VDD is
          lowered (retention voltage) or when a read disturb on a weak cell flips it. Radiation and alpha
          particles flip SRAM cells; that is why large arrays carry ECC even when the architect swears the
          L1 is “too small to matter.” A neutron-induced multi-cell upset that hits both data and the ECC
          bits of one word is the case parity cannot fix and SECDED sometimes cannot either.
        </p>
        <p>
          <strong>DRAM destructive read, precisely.</strong> Before the sense amp fires, the bitline and the
          cell are shorted. Charge is conserved and voltage equalizes. After the sense amp fires, the bitline
          is driven to a full level and the capacitor is rewritten. If a refresh or a precharge arrives before
          restore, or if the wordline decoder glitches, the row is corrupt. This is also why DRAM cannot
          simply “read a bit”: the minimum operation is a row activate, which opens an entire row (often 1 KB
          or more inside the die, of which you asked for 64 B) into sense amps.
        </p>
        <p>
          <strong>tREFI is an average, not a per-cell timer.</strong> The controller may pull in refresh
          (postponing up to a JEDEC limit) or flush a burst of postponed refreshes. A badly scheduled refresh
          storm lands on a real-time core as a latency spike of many tRFC back-to-back. DDR5 same-bank refresh
          lets other banks stay available; verification must prove the controller never exceeds the postpone
          count and never starves a bank past its retention.
        </p>
        <p>
          <strong>Variable retention time and row hammer.</strong> A minority of DRAM cells leak faster than
          the datasheet window (VRT). Adjacent-row activate hammering couples into a victim row and accelerates
          charge loss. This is not an academic footnote: it is a JEDEC target-row-refresh / refresh-management
          feature and a security bug class. The memory controller, not the 1T1C schematic, owns the mitigation.
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.3 — DRAM charge sharing"
          expr="ΔV = (C_S / (C_S + C_BL)) · (V_DD / 2)"
          note="Bitline precharged to V_DD/2. Cell at V_DD (stored 1) or 0 (stored 0) produces a differential of this magnitude around the precharge level. Restore rewrites the full level."
        />
        <Equation
          label="E.4 — Refresh command rate"
          expr="t_REFI = t_RET / N_REF"
          note="DDR4: 64 ms / 8192 = 7.8 µs (3.9 µs when hot). DDR5: 32 ms / 8192 ≈ 3.9 µs at the 1× rate. Availability loss ≈ t_RFC / t_REFI per bank for all-bank refresh."
        />
        <p>
          <strong>Charge-share example.</strong> C_S = 15 fF, C_BL = 40 fF, V_DD = 1.1 V so V_DD/2 = 0.55 V.
          The capacitive divider is 15 / 55 = 0.273. ΔV = 0.273 × 0.55 = 150 mV. That is the entire signal
          the sense amp gets, before coupling from neighboring bitlines and before the access transistor’s
          own noise. A modern short bitline exists to keep C_BL from eating this number. Lengthen the bitline
          to save sense-amp area and ΔV falls until the array stops yielding.
        </p>
        <p>
          <strong>Refresh tax example.</strong> tRFC = 280 ns, tREFI = 3.9 µs. Duty cycle = 280 / 3900 ≈ 7.2%
          of all-bank time spent refreshing if every refresh is all-bank and nothing overlaps. On a loaded
          channel that is several percent of peak bandwidth and a periodic latency hole. Same-bank refresh
          cuts the hole for the other banks; it does not remove the need to visit every row.
        </p>
        <p>
          <strong>SRAM area example, so the cost is not abstract.</strong> 0.021 µm²/bit × 8 bits × 1024 ×
          1024 = 0.176 mm² per mebibyte of raw bitcells, before decoders, sense amps, redundancy, and the
          power grid. A 32 MB L3 is therefore several mm² of bitcell even at 5 nm density, which is why L3
          is shared and DRAM exists. A 16 Gbit DRAM at a far smaller cell is a separate package for a reason.
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <p>
          The schematic in this section is the static device picture. In the lab, <span className="font-mono">Idle (Precharge)</span> is
          SRAM hold: wordline off, bitlines parked, Q and Qb regenerating. DRAM cannot show you that picture.
          Its idle state is a timer counting toward tREFI, and its “read” waveform would include a restore
          interval that rewrites the capacitor before precharge is allowed. When you step a write in the lab,
          you are watching the thing DRAM does on every read, and the thing SRAM does only when the program
          stored.
        </p>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="SRAM vs DRAM — the decision is usually forced"
          headers={["Knob", "SRAM choice", "DRAM choice", "Who hurts"]}
          rows={[
            ["Cell", "6T or 8T FinFET", "1T1C stack or trench", "SRAM area, DRAM timing closure"],
            ["Read", "Non-destructive if ratios hold", "Destructive until restore", "DRAM cycle time tRC"],
            ["Retention", "Static, until Vmin or an upset", "ms, then refresh", "DRAM bandwidth and latency tails"],
            ["Swing", "~100 mV on BL, then SA", "Full restore onto the cell", "SRAM offset vs DRAM tRFC"],
            ["Soft error", "ECC on large arrays, often parity on L1", "On-die ECC is now normal on DDR5", "Silent corruption if you skip it"],
            ["Low voltage", "Vmin fails first in the bitcell", "VPP wordline boost still required", "SRAM voltage island vs DRAM PHY"],
          ]}
        />
        <Callout kind="insight" title="8T is not a luxury">
          <p>
            L1 data caches that must read at low voltage while a write port is also live often leave the 6T
            cell. An 8T cell adds a decoupled read stack so a read cannot disturb the storage node. The area
            cost is real; the alternative is a read-stability fail at the Vmin the core wanted for the rest of
            the logic. Apple-class and several ARM embedded macros have used decoupled-read cells for exactly
            this corner.
          </p>
        </Callout>
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "SRAM: Monte-Carlo SNM at FS/SF, low V, high T, for both read disturb and hold. A typical corner pass is not sign-off.",
            "SRAM: write completion before WL falls, including the slow pull-up / fast access skew and the fast pull-up / slow access skew.",
            "DRAM controller: tREFI average honored, postpone count within JEDEC, tRFC never overlapped with ACT on the same bank.",
            "DRAM: a read command is not retired in the scoreboard until restore is complete. Early PRE is a row-kill bug.",
            "Both: ECC coverage stated per array (data only, data+tag, or none) and the scrub interval is in the power budget.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic3() {
  return (
    <Chapter
      id="t03"
      n={3}
      title="SRAM read and write operations"
      kicker="Precharge, the cell ratio that keeps a read from flipping the bit, the pull-up ratio that lets a write win, and the sense amp that refuses to wait for a full swing."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          A 6T cell has one pair of access transistors for both read and write. During a read you want those
          transistors to be weak, so the low internal node is not dragged up so far that the other inverter
          trips. During a write you want those transistors to be strong, so they can drag the high internal
          node down through a conducting PMOS. One device width cannot be optimal for both. The whole design
          of SRAM read and write is this contradiction, plus the fact that a full-swing bitline is too slow
          and too energetic, so a sense amplifier has to decide from a small differential before noise and
          offset eat it.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Precharge.</strong> Between accesses, both bitlines are driven to VDD (the usual SRAM
          convention; DRAM precharges to VDD/2) by PMOS devices, and a third PMOS equalizes BL to BLB so the
          differential residue of the previous column access is zero. Precharge is a clocked phase, not a
          static tie. If the equalize device is still on when the wordline rises, it fights the cell and
          steals ΔV. The sequencer is: precharge off, small dead time, wordline on.
        </p>
        <p>
          <strong>Read, edge by edge.</strong> On the rising edge that launches the access, the decoder has
          already produced a one-hot row. The wordline driver — a large inverter or a self-timed pulse
          generator — drives WL high. The access NMOS on the side storing 0 connects a precharged bitline to
          a conducting pull-down. That bitline falls. The side storing 1 connects a precharged bitline to a
          node that is already near VDD, so that bitline barely moves. Internal node Q on the low side rises
          to whatever voltage makes access current equal pull-down current. If that voltage exceeds the trip
          point of the opposite inverter, the cell flips and the read was a write. Sizing prevents that.
        </p>
        <p>
          <strong>Sense amp.</strong> A voltage-mode latch sense amp is two cross-coupled inverters whose
          sources are enabled by SAE (a footer NMOS, a header PMOS, or both). While SAE is off the internal
          nodes track the bitlines through isolation devices. When SAE fires, positive feedback regenerates.
          SAE timing is self-timed from the wordline path plus a replica bitline in a serious macro: a dummy
          column discharges a replica load, and that edge becomes SAE. Fire early and you amplify offset and
          coupling. Fire late and you missed the cycle and burned extra bitline energy.
        </p>
        <p>
          <strong>Write.</strong> Write drivers pull one bitline to 0 and hold the other at VDD, hard, with
          devices larger than the precharge PMOS (precharge is off). WL rises. On the side being written to 0,
          the access NMOS fights the PMOS pull-up. When the high node falls below the trip point, the
          opposite inverter flips, positive feedback finishes the job, and both internal nodes move to the
          rails. Then WL falls, then precharge may recover the bitlines. Write does not need the sense amp.
          A column that is not the write target must not see a half-driven bitline; column-select has to be
          clean.
        </p>
        <h4>Ratios</h4>
        <p>
          Cell ratio (read stability), with β = µ·C_ox·W/L or, in FinFET, relative fin strength:
        </p>
        <Equation
          label="E.5 — Cell ratio and pull-up ratio"
          expr="CR = β_PD / β_AX     PR = β_PU / β_AX"
          note="Higher CR lowers the read-disturb voltage on the node storing 0. Lower PR makes the PMOS easier to overpower during a write. Mobility already makes PMOS weaker; do not ‘fix’ that by widening PU until writes fail."
        />
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Read stability versus write ability is a closed loop.</strong> Raise CR by widening the
          pull-down: read margin improves, cell area grows, and write is mostly unchanged (write fights the
          PMOS, not the NMOS). Raise write ability by widening the access device: CR falls, read disturb
          rises. Widen the pull-up to help hold a 1 against leakage: PR rises, write fails at the slow
          corner. There is no free knob. FinFET makes it worse because width is quantized.
        </p>
        <p>
          <strong>Half-selected cells.</strong> In a column-muxed array the wordline enables every cell on
          the row, including columns that are not being read or written. Those cells see a read disturb even
          during a write to a neighbor. A write driver on a selected column does not protect the half-selected
          cell. This is the usual reason a “write works, read works, the array fails” bug shows up only when
          the column mux is greater than 1.
        </p>
        <p>
          <strong>Sense-amp offset and coupling.</strong> Mismatch between the two latch NMOS devices is an
          input-referred offset, often tens of millivolts at the slow corner across a large array. Capacitive
          coupling from a neighboring bitline that is swinging the other way can eat 20–30 mV. The developed
          ΔV must clear offset + coupling + a guard band. A replica timer set at nominal voltage will fire
          too early at low voltage, where the cell current is weak. Track the replica with the same device
          flavor as the real bitcell.
        </p>
        <p>
          <strong>Metastability of the latch.</strong> If ΔV is inside the offset, the sense amp can sit
          near metastability for a time that is logarithmic in the initial difference. The digital output
          then violates the setup time of the downstream flop. This shows up as a frequency-sensitive,
          data-dependent fail, the worst kind. Sign-off uses statistical timing on SAE-to-capture, not a
          single SPICE deck with typical mismatch.
        </p>
        <p>
          <strong>Write recovery.</strong> After WL falls, the bitline that was driven to 0 must be
          precharged back to VDD before the next read. A short write-to-read turnaround that skips full
          precharge looks like a false 0. This is a cycle-time constraint, distinct from access time.
        </p>
        <Callout kind="timing" title="Self-timed read pulse, the sequence that must not reorder">
          <p>
            CLK rises → row decode → WL rises → bitline develop → replica fires SAE → latch resolves → data
            captured → WL falls → precharge restores BL. Any overlap of PRE and WL, or of WE and PRE, is a
            bug. Any SAE before the replica (or the matched delay) says the differential exists is a bug at
            the slow cell, even if the typical cell passes.
          </p>
        </Callout>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <p>
          Long-channel Shockley estimate, used to see the sign of the result. Velocity saturation in a 3 nm
          device compresses the currents; sign-off is SPICE. It is still the right hand calculation before
          you open the deck.
        </p>
        <p>
          V_DD = 0.75 V, V_t = 0.25 V. During a read of 0, Qb ≈ V_DD so the pull-down gate overdrive is
          V_DD − V_t = 0.5 V. The pull-down is in linear mode (its V_DS is the small disturb voltage v). The
          access device has source at the internal node, gate at V_DD, drain at the bitline (V_DD), and is in
          saturation while v is small.
        </p>
        <Equation
          label="E.6 — Read-disturb current balance"
          expr="β_PD · [(V_DD − V_t) · v − v²/2] = (β_AX / 2) · (V_DD − v − V_t)²"
          note="Solve for v. CR = β_PD / β_AX. The low node must remain below the opposite inverter’s trip point (~0.3 V or lower in a skewed cell) after local mismatch."
        />
        <p>
          With CR = 2 the balance falls at v ≈ 0.092 V (see the quadratic 12v² − 12v + 1 = 0, physical root
          [12 − √96] / 24). Saturation check: access V_DS = 0.66 V, access V_GS − V_t = 0.41 V, so V_DS is
          greater than V_GS − V_t. Trip point around 0.30 V leaves roughly 200 mV of read margin in this long-channel
          cartoon — enough to explain why CR ≈ 2 is the textbook starting point, not enough to skip Monte-Carlo.
        </p>
        <p>
          With CR = 1 the same equations give v ≈ 0.15 V. Still under 0.30 V, but the guard band is what
          mismatch, IR drop on the wordline, and a slow pull-down fin will consume. This is why high-density
          cells that shave the pull-down fail read stability before they fail area review.
        </p>
        <p>
          <strong>Write, PR = 0.5, cell initially storing 1 on the node we drive low.</strong> Access NMOS,
          source at BL = 0, gate at V_DD, is saturated while the internal node stays above V_DD − V_t = 0.5 V,
          with current (β_AX / 2)·(0.5)² = 0.125 β_AX. The PMOS pull-up at the edge of that region (internal
          node 0.5 V, so V_SD = 0.25 V) carries about 0.047 β_AX when β_PU = 0.5 β_AX. Access wins, and the
          equilibrium is below 0.5 V, under a typical trip point. The write completes.
        </p>
        <p>
          <strong>Same point, PR = 2.</strong> PMOS current at 0.5 V internal is about 0.19 β_AX, above the
          access saturation current of 0.125 β_AX. The node cannot be pulled down to the trip point. The write
          fails, the cell snaps back when WL falls, and the bit you think you stored is the bit you had. That
          is a silent functional bug, not a timing fail.
        </p>
        <p>
          <strong>Sense-amp energy contrast.</strong> Stopping at ΔV = 100 mV instead of discharging a 20 fF
          bitline the full 0.75 V saves a factor of V_DD / ΔV = 7.5 in bitline supply energy (E = C·V_DD·ΔV),
          and it saves the time constant of a full RC discharge. The sense amp’s own clock energy is the tax.
          If SAE is armed on every access including writes and mismatches, you pay that tax for nothing —
          gate it.
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <p>
          The lab below is this section’s timing diagram with a clock. Use it in this order:
        </p>
        <ol>
          <li>
            <span className="font-mono">Idle (Precharge)</span> — BL and BLB stuck at 750 mV, WL and SAE at 0.
            If you cannot explain why both bitlines must be equal before WL rises, do not leave this mode.
          </li>
          <li>
            <span className="font-mono">Read 0</span> then <span className="font-mono">Read 1</span> — only one
            bitline falls, by about 150 mV, and Q moves by about 100 mV then recovers. That bump is the read
            disturb of equation E.6. SAE then rail-drives the bitlines. The cell never had to.
          </li>
          <li>
            <span className="font-mono">Write 0</span> starting from a stored 1 — Q and Qb cross while WE and
            WL are both high. Pause mid-crossing. That is the pull-up-ratio fight, frozen.
          </li>
        </ol>
        <Callout kind="warning" title="What the lab deliberately simplifies">
          <p>
            No replica bitline, no column mux, no IR drop along WL, no capacitive coupling between BL and BLB,
            no sense-amp offset distribution. ΔV crossing 70 mV is a teaching trip point, not a foundry
            number. The sequence of edges is the part that transfers to silicon.
          </p>
        </Callout>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Read / write knobs that actually close"
          headers={["Knob", "Helps", "Hurts", "Commercial practice"]}
          rows={[
            ["CR ≥ ~1.5–2", "Read SNM", "Bitcell area, leakage of the wide PD", "Fin count, not a continuous W"],
            ["PR ≤ ~1", "Write ability", "Hold of a 1, read ‘1’ level", "Minimum PU fins, sometimes a write assist"],
            ["Write assist (negative BL, WL underdrive, VDD collapse)", "Write at low V", "Complexity, reliability, test", "Common below ~0.7 V array Vmin"],
            ["Replica-timed SAE", "Tracks process", "Replica mismatch vs real column", "Standard in compiled and custom macros"],
            ["8T decoupled read", "Read disturb gone", "~30%+ cell area", "L1 and low-VRF, not bulk L3"],
            ["Shorter bitline", "Faster ΔV, less energy", "More sense amps", "L1 mats are short; L3 mats are longer and banked"],
          ]}
        />
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "PRE and WL are mutually exclusive with a dead cycle or an explicit non-overlap delay. Check the slow decoder against the fast precharge device.",
            "Read disturb voltage at the worst fin/Vt skew stays below the opposite inverter’s trip with the sense amp’s required WL pulse width, not a shortened one.",
            "Write completes at the weak-access, strong-PU corner before the earliest legal WL fall.",
            "Half-selected columns on a written row still pass read stability. Do not test only the selected column.",
            "SAE-to-data setup holds when ΔV equals the offset screen limit. Metastable-latch paths are timed, not waved through.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic4() {
  return (
    <Chapter
      id="t04"
      n={4}
      title="Memory organization – depth, width, banks and ports"
      kicker="A memory is not a rectangle of bits. It is decoders, wordlines, bitlines, column muxes, mats, and a port schedule."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          A single row of 32 KB would be one wordline tied to a quarter-million gates and a bitline that runs
          the height of the macro. Wordline RC would miss the cycle. Bitline capacitance would make ΔV arrive
          late and cost too much energy. The array has to be broken into mats whose wordlines and bitlines are
          short enough for the technology, then stitched back together by decoders and muxes so the programmer
          still sees a flat address space. Ports are the same problem in time: a 6T cell has one wordline. If
          the machine needs two reads and a write in one cycle, you either build more transistors, more banks,
          or more clock edges.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Depth and width.</strong> A macro described as 1024 × 64 has depth 1024 (number of
          addressable words) and width 64 (bits delivered for one word address). Capacity is depth × width.
          The internal tiling need not match that aspect ratio. A 1024 × 64 can be four mats of 256 rows by
          64 columns, selected by the upper address bits, or one mat of 256 rows by 256 columns with an 4:1
          column mux. Those two floorplans have the same capacity and different timing, energy, and aspect
          ratio. Place-and-route cares about the aspect ratio; the cycle time cares about the bitline length.
        </p>
        <p>
          <strong>Row decoder.</strong> An N-row array needs an N-output one-hot decoder. A flat NAND of all
          the address bits is too tall and too slow. The standard structure is predecode (groups of 2 or 3
          address bits into one-hot buses) followed by a final AND at each wordline driver. The wordline
          driver is large because it drives a metal or poly line across the mat. Hierarchical wordlines —
          a global wordline in upper metal, local wordlines gated per mat — exist so one decoder does not
          try to drive every mat that shares the row address.
        </p>
        <p>
          <strong>Column mux.</strong> After the bitline sense, a mux selects which columns form the logical
          word. A 4:1 or 8:1 mux lets one sense amp serve several columns, cutting sense-amp area. The cost
          is that the wordline still activates every column, so half-selected cells are disturbed, and the
          bitline still burns energy on bits you will throw away. L1 caches that need every bit of a 64 B
          line often run the mux the other way: wide I/O, short mux, more sense amps, because throwing away
          bits of a line you must return anyway is pure waste.
        </p>
        <p>
          <strong>Mats and subarrays.</strong> A mat is the smallest array with its own local wordline
          drivers and local sense amps, typically a few hundred rows by a few hundred bitline columns, the
          exact number set by RC. Mats tile into a macro. Redundant rows and columns sit at the edge and are
          steered in by fuses after test. A cache floorplan then groups macros into banks.
        </p>
        <p>
          <strong>Banks.</strong> A bank is an independently addressed array with its own decoder and sense
          amps. Two accesses that hit different banks proceed in parallel. Two accesses that hit the same
          bank serialize or one replays. Address mapping is a design choice: low-order interleave (bank =
          a few bits just above the block offset) spreads sequential lines across banks and is what you want
          for streaming. High-order banking isolates regions and is what you want when a core’s stack and a
          core’s heap should not collide. Cache banking and DRAM banking are the same idea at different
          distances.
        </p>
        <p>
          <strong>Ports.</strong> 1R1W means one read port and one write port, possibly simultaneous if the
          array is dual-ported. A true dual-port SRAM duplicates wordlines and bitlines (the classic 8T
          dual-port cell, which is not the same 8T as a decoupled-read single-port cell — count the wires
          before you quote the area). 2R1W register files go further: two read bitline pairs plus a write
          path. Time-multiplexing (double-pump: read on both edges, or a read phase and a write phase inside
          one core cycle) fakes a second port if the macro is fast enough and the duty cycle survives jitter.
          L1 data caches in wide machines are almost always banked rather than truly multi-ported, because a
          second full port nearly doubles bitcell area.
        </p>
        <DiagramFrame title="One mat: decoder, wordline, bitlines, column mux, sense">
          <svg viewBox="0 0 640 200" className="h-auto w-full" role="img" aria-label="Memory mat floorplan">
            <rect x="20" y="30" width="70" height="140" fill="var(--color-surface-2)" stroke="var(--color-border)" />
            <text x="28" y="100" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              row dec
            </text>
            {[0, 1, 2, 3, 4].map((i) => (
              <line key={i} x1="90" y1={48 + i * 24} x2="430" y2={48 + i * 24} stroke="var(--color-trace-q)" strokeWidth="1" />
            ))}
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <line key={i} x1={120 + i * 40} y1="40" x2={120 + i * 40} y2="160" stroke="var(--color-trace-bl)" strokeWidth="1" />
            ))}
            <rect x="450" y="70" width="70" height="60" fill="none" stroke="var(--color-accent)" />
            <text x="458" y="104" fill="var(--color-accent)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              col mux
            </text>
            <rect x="540" y="78" width="70" height="44" fill="none" stroke="var(--color-good)" />
            <text x="558" y="104" fill="var(--color-good)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              SA
            </text>
            <text x="110" y="184" fill="var(--color-muted)" fontSize="10" fontFamily="IBM Plex Sans, sans-serif">
              Horizontal: wordlines. Vertical: bitline pairs. Only the muxed columns reach the sense amp.
            </text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Decoder power and glitches.</strong> A predecode bus that is not quiet during address setup
          will fire a false wordline for a fraction of a gate delay. A false WL is a read disturb on a row
          you did not intend, and it is a data corruptor if it overlaps a write. Wordline drivers are
          therefore qualified by a timing pulse, not left as static functions of the address pins.
        </p>
        <p>
          <strong>Bank conflicts are structural hazards, not cache misses.</strong> The tag may hit in both
          accesses. If they map to the same bank, the second access waits or replays. A compiler that
          interleaves two streams at the same bank stride will measure “L1 latency” that is really a
          serialization latency. Verify bank-conflict counters separately from miss counters or you will tune
          the prefetcher to fix a port schedule.
        </p>
        <p>
          <strong>Column mux and soft errors / ECC.</strong> If ECC is computed on the logical word after the
          mux, a disturbed half-selected cell in an unselected column is invisible until that column is later
          read. If ECC covers the physical row, the write path becomes a read-modify-write for sub-word
          stores. Both organizations exist. Topic 40 is the ECC deep dive; the organizational commitment is
          made here, because it changes the write pipeline.
        </p>
        <p>
          <strong>Port timing corners.</strong> On a 1R1W dual-port cell, a write wordline and a read wordline
          on the same row in the same cycle is the disturb case that must be simulated explicitly. On a
          double-pumped single port, duty-cycle collapse at high frequency silently deletes the second phase.
          Silicon fails at the fast-clock, slow-silicon corner, which is exactly where duty cycle is worst.
        </p>
        <p>
          <strong>Aspect ratio versus timing.</strong> A tall thin macro has long bitlines. A short wide macro
          has long wordlines and a huge data bus to fold back to the ALU. The floorplan owner and the circuit
          owner will fight. The usual peace treaty is hierarchical wordlines plus a column mux chosen so the
          mat is roughly square in delay, not in microns.
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.7 — Words, bits, mats"
          expr="N_bits = Depth × Width = N_rows × N_cols × N_mats_selected"
          note="Column mux M:1 means physical columns = Width × M per active mat, if one mat supplies the whole word. Split across mats if the word is wider than one mat’s I/O."
        />
        <p>
          <strong>32 KB L1D, the concrete floorplan.</strong> Data capacity 32 × 1024 = 32 768 bytes = 262 144
          bits. Line size 64 B ⇒ 512 lines. 8-way ⇒ 64 sets. So the architectural view is 64 wordlines if one
          row holds one set, and each row is 8 ways × 512 bits = 4096 bits wide. That row is not a physical
          wordline. 4096 bitline columns would be absurd.
        </p>
        <p>
          Break a way’s 64 × 512 bit array. 512 bit I/O is still wide. Deliver the 64 B line over two cycles
          at 32 B/cycle, or in one cycle from multiple mats in parallel. Take four mats per way, each 64 rows
          × 128 columns, each mat contributing 128 bits (16 B) in the same cycle. 4 × 16 B = 64 B. Bitline
          length is 64 rows — short, L1-like, fast sense. Wordline length is 128 columns — manageable. Eight
          ways are eight such groups, and way-select muxes after the sense amps (or a predicted way’s mats
          are the only ones fired — a power feature, topic 17).
        </p>
        <p>
          <strong>Bank interleave.</strong> Add 8 banks for two loads per cycle. Bank index = bits just above
          the 6-bit line offset, so consecutive lines are consecutive banks. Two random 64-bit loads conflict
          with probability 1/8 if they are independent, plus extra conflict when they share a line. A replay
          rate of ~10–15% on integer code is normal; a replay rate of 40% means the index hash is wrong or
          the compiler is walking a power-of-two stride that aliases the bank bits.
        </p>
        <p>
          <strong>Area overhead, rough.</strong> Decoders, drivers, sense amps, and redundancy commonly add
          20–40% on top of raw bitcell area for a small L1 macro, less (as a fraction) for a huge L3 mat
          where the array dominates, more for a 3-port register file where the cell itself is mostly ports.
          Quote bitcell area and macro area separately or the floorplan will not close.
        </p>
        <Matrix
          caption="32 KB, 8-way, 64 B line — one legal tiling, not the only one"
          headers={["Parameter", "Value", "Why this number"]}
          rows={[
            ["Lines", "512", "32768 / 64"],
            ["Sets", "64", "512 / 8 ways"],
            ["Bits in a set-row", "4096", "8 × 512, not a physical WL"],
            ["Mats per way", "4 × (64 × 128)", "64 B in one cycle without a 512-long bitline"],
            ["Banks", "8", "Two loads/cycle if bank bits differ"],
            ["Conflict chance, random", "1/8", "Independent loads, ignoring same-line pairing"],
          ]}
        />
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <p>
          The mat figure in layer 2 is the spatial picture. The lab’s schematic is one cell of one column of
          that mat: the BL pair you watch falling is one of the vertical wires, the WL you watch rising is one
          of the horizontal wires, and SAE is the local sense amp at the edge. Multiply that picture by 64
          rows and remember that every other cell on the fired wordline is half-selected while you stare at
          the one column the lab draws.
        </p>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Organization choices on real caches"
          headers={["Choice", "Payoff", "Cost", "Where it shows up"]}
          rows={[
            ["Many short mats", "Fast L1 cycle", "Sense-amp and decoder area", "L1D, register files"],
            ["Fewer long mats", "Density", "Slower access, more energy", "L3, some L2"],
            ["Low-order bank interleave", "Streams spread out", "Conflicts on power-of-two strides", "L1D banks"],
            ["True 2-port bitcell", "Fixed dual issue, no conflict", "Near 2× array area", "Small register files, store-data"],
            ["Double-pump", "Second port ‘for free’", "Duty cycle, hold time, design risk", "Used when the macro is much faster than the core cycle"],
            ["Hierarchical WL", "Decoder fanout", "Extra series device, a timing edge", "Any macro above a few hundred rows"],
          ]}
        />
        <Callout kind="insight" title="Intel and AMD bank the L1D; they do not 4-port it">
          <p>
            A 4-wide core with two loads and a fill and a snoop cannot afford a 4-port 48 KB cell. Banking
            plus a replay queue plus fill-buffer bypass is the production answer. The verification cost moves
            from the bitcell to the conflict predictor and the replay path. That is a good trade. It is not a
            free one: replay bugs look like Heisenbugs in random test.
          </p>
        </Callout>
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Wordline pulse is one-hot. Decoder assertions fire if two WL drivers are on in the same mat.",
            "No column is sensed while its bitline is still in precharge, and no half-selected cell is written by a DC path.",
            "Bank map is documented next to the miss map. Performance counters distinguish bank conflict from miss.",
            "Dual-port same-row read/write disturb is a signed-off SPICE case, not an implication of the single-port case.",
            "Redundant row/column remap is in the BIST and in the timing path. A repaired die that misses cycle time is a yield escape you will see as a customer return.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic5() {
  return (
    <Chapter
      id="t05"
      n={5}
      title="Memory latency and bandwidth"
      kicker="Access time is not cycle time. Peak pin bandwidth is not what one miss gets. Little’s law is the bridge."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          A memory has two clocks that must not be confused. Access time is the delay from a qualified
          request to valid data — a combinational plus self-timed path in an SRAM, a command-to-DQ delay in
          a DRAM. Cycle time is how soon you may present the next independent request. A DRAM row cycle
          (activate, restore, precharge) is far longer than the CAS access, because the capacitor has to be
          rewritten and the bitline precharged before that row can be touched again. Bandwidth is data per
          unit time, and it appears only if you keep enough requests in flight to cover the access latency.
          A single-threaded pointer chase measures latency. STREAM measures bandwidth. Most programs are an
          ugly mixture, and the mixture is what the microarchitecture has to schedule.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>SRAM access versus cycle.</strong> Access time is CLK → WL → develop → SAE → data out.
          Cycle time also includes WL fall and bitline precharge restore. In a well-built L1 the restore is
          hidden under the next cycle’s decode by pipelining the macro: cycle N decodes, cycle N+1 senses,
          and precharge of cycle N overlaps decode of cycle N+2. What you must not do is start a new WL on a
          bitline that has not recovered. Self-timed macros export a “ready” that the cache FSM treats as a
          stall if the core clock is too aggressive for the array.
        </p>
        <p>
          <strong>DRAM command timing, the four numbers that matter.</strong> ACT (activate) opens a row
          into the sense amps. You may not read until tRCD has elapsed. RD (read) presents a column address;
          data returns tCAS (also called CL, tCL) later, in a burst. PRE (precharge) closes the row and may
          not start until tRAS after the ACT, and the next ACT to that bank waits an additional tRP. The
          bank cycle tRC ≈ tRAS + tRP. A row-buffer hit pays tCAS. A conflict miss to a busy bank pays tRP +
          tRCD + tCAS. Nothing in the CPU core changes those nanoseconds; the controller only chooses the
          order of commands to hide them behind other banks.
        </p>
        <p>
          <strong>Burst length.</strong> DDR transfers a burst, not a single beat, per column command. DDR4
          is BL8 on a 64-bit channel: 8 × 8 B = 64 B, which is exactly one cache line. DDR5’s native burst
          is BL16: 16 × 8 B = 128 B, so one column command returns two 64 B lines unless the controller uses
          burst-chop BC8 to take 64 B. Do that arithmetic for the controller you are taping out; “one CAS =
          one cache line” is true of DDR4 and only of DDR5 when chop is enabled. The point of the burst is
          spatial: you already paid tCAS, so you take the neighbors. That helps only if the line, or the
          prefetcher, wanted those neighbors.
        </p>
        <p>
          <strong>Little’s law.</strong> In steady state the average number of outstanding requests L equals
          arrival rate λ times average service time W. For misses, λ is misses per second and W is miss
          latency. If W is 200 cycles and you can tolerate only 10 outstanding MSHRs, your sustained miss
          rate cannot exceed 10/200 = 0.05 misses per cycle no matter what the pin bandwidth says. The law
          is an identity. When a machine “cannot reach STREAM,” either λ is too low (not enough parallelism),
          W is higher than you modeled (row conflicts, refresh, QoS), or L is capped by a structural queue
          (MSHR, read-credit, ROB).
        </p>
        <DiagramFrame title="DDR bank timing — closed page, one read">
          <svg viewBox="0 0 640 150" className="h-auto w-full" role="img" aria-label="DDR command timeline">
            <line x1="40" y1="40" x2="600" y2="40" stroke="var(--color-border)" />
            {[
              [60, "ACT"],
              [220, "RD"],
              [420, "PRE"],
            ].map(([x, name]) => (
              <g key={String(name)}>
                <path d={`M${x} 40 v-16`} stroke="var(--color-accent)" strokeWidth="2" />
                <text x={Number(x)} y="16" textAnchor="middle" fill="var(--color-fg)" fontSize="11" fontFamily="IBM Plex Mono, monospace">
                  {name}
                </text>
              </g>
            ))}
            <line x1="60" y1="70" x2="220" y2="70" stroke="var(--color-trace-bl)" />
            <text x="140" y="86" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              tRCD
            </text>
            <line x1="220" y1="100" x2="360" y2="100" stroke="var(--color-trace-q)" />
            <text x="290" y="116" textAnchor="middle" fill="var(--color-trace-q)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              tCAS → DQ
            </text>
            <rect x="360" y="90" width="70" height="16" fill="var(--color-accent)" opacity="0.8" />
            <text x="395" y="128" textAnchor="middle" fill="var(--color-muted)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              burst
            </text>
            <text x="40" y="146" fill="var(--color-muted)" fontSize="10" fontFamily="IBM Plex Sans, sans-serif">
              Next ACT to this bank waits out the rest of tRAS and then tRP. Other banks may ACT now.
            </text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Open page versus closed page.</strong> Leaving the row open helps a stride that stays in
          the row and punishes a stride that does not, because you pay tRP you might have overlapped. Adaptive
          page policies exist and they oscillate under mixed traffic. Model both. A microbenchmark that walks
          sequentially with a hot row buffer is not evidence your pointer-rich server touches DRAM “at 50 GB/s.”
        </p>
        <p>
          <strong>Bank and rank conflicts.</strong> tRRD and tFAW limit how fast you may activate different
          banks. Four activates inside tFAW is a common wall. Adding banks on the spreadsheet does nothing
          once tFAW is the limiter. Ranks add capacitance and sometimes a rank-to-rank turnaround bubble
          (tRTRS class penalties) even as they add parallelism.
        </p>
        <p>
          <strong>Refresh, ZQ, and thermal.</strong> A refresh command is a latency hole of tRFC. ZQ
          calibration and periodic training steal more. At high temperature tREFI halves on DDR4-class
          devices and DDR5 refresh management gets more aggressive. A latency SLA that was true at 40 °C is
          false at 85 °C. Put the hot number in the real-time budget.
        </p>
        <p>
          <strong>Access-time pipelines and speculation.</strong> An SRAM macro pipelined to a 4-cycle
          load-use can still have a 2-cycle array cycle time internally. The core wraps it in a longer
          bubble because way-select, alignment, and bypass into the ALU do not fit in the array’s own access.
          Quoting the macro datasheet as the load-use latency will make the performance model optimistic by
          exactly the cycles the architect spent outside the mat.
        </p>
        <p>
          <strong>Credit stalls versus data stalls.</strong> On the path to DRAM, the core can stall because
          data is late or because a queue is full (no MSHR, no write-buffer entry, no read credit at the
          memory controller). They look identical in a top-down stall counter unless you split them. Little’s
          law tells you which one it is: if L is pinned at the queue depth, you are structural; if L is well
          below the queue depth and occupancy tracks W, you are latency-bound.
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.8 — Little’s law for misses"
          expr="L = λ · W"
          note="L outstanding misses, λ misses per cycle, W miss latency in cycles. Sustained λ cannot exceed L_max / W."
        />
        <Equation
          label="E.9 — Channel peak bandwidth"
          expr="B = MT/s × (bits per transfer) / 8"
          note="DDR5-6400, 64-bit channel: 6400e6 × 8 = 51.2 GB/s. ECC pins do not count as payload."
        />
        <p>
          <strong>DDR5-6400 timing, representative bin, not a specific SPD.</strong> tCK = 1/3.2 GHz = 312.5 ps.
          Take CL = tRCD = tRP = 46 nCK. Each is 46 × 312.5 ps = 14.375 ns. A closed-page read to an idle bank
          pays tRCD + tCAS = 28.75 ns before the first beat, then the burst. If the bank must precharge first,
          add tRP: 43.1 ns of pure JEDEC delay, ~129 cycles at 3.0 GHz, before controller queueing, before the
          mesh hop, before fill-buffer return. A core that “sees 200 cycles to DRAM” is not broken; it is
          measuring the rest of the path. A core that sees 40 cycles is not hitting DRAM.
        </p>
        <p>
          <strong>Single-miss bandwidth.</strong> 64 B / 60 ns ≈ 1.07 GB/s. The 51.2 GB/s headline requires
          about 51.2 / 1.07 ≈ 48 cache lines in flight across the whole channel, spread across banks so they
          do not serialize on tRC. One core with 12 MSHRs and a 200-cycle W supports λ = 12/200 = 0.06
          misses/cycle. At 3 GHz that is 0.18 × 10⁹ misses/s × 64 B ≈ 11.5 GB/s, a quarter of one channel,
          and only if every MSHR stays full and every miss is to a free bank. This is the quantitative
          argument for memory-level parallelism, which later modules build hardware to create.
        </p>
        <p>
          <strong>tRAS sketch.</strong> tRAS must cover the restore. A typical tRAS is on the order of 2× tRCD
          or more (often ~32 ns class, bin-dependent). tRC = tRAS + tRP then sits near 45–50 ns. A bank can
          start a new random row only ~20 million times per second. At 64 B useful per activate (if you do
          not stream the open row) that bank contributes ~1.3 GB/s. Count the banks before you promise a
          bandwidth.
        </p>
        <DiagramFrame title="Roofline Model: Memory-Bound Slope (DDR5 vs. HBM3) &amp; Little’s Law Knee">
          <svg viewBox="0 0 640 155" className="h-auto w-full" role="img" aria-label="Roofline model DDR5 vs HBM3">
            <line x1="64" y1="126" x2="600" y2="126" stroke="var(--color-border)" />
            <line x1="64" y1="18" x2="64" y2="126" stroke="var(--color-border)" />
            {/* Compute roof */}
            <line x1="64" y1="32" x2="585" y2="32" stroke="var(--color-border)" strokeDasharray="4 3" />
            <text x="580" y="26" textAnchor="end" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              Peak Core Compute Ceiling
            </text>
            {/* DDR5 Roofline */}
            <polyline fill="none" stroke="var(--color-bad)" strokeWidth="2.4" points="70,124 380,32 585,32" />
            <circle cx="380" cy="32" r="4" fill="var(--color-bad)" />
            <text x="380" y="48" textAnchor="middle" fill="var(--color-bad)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              DDR5 Ridge (~32 FLOP/B)
            </text>
            {/* HBM3 Roofline */}
            <polyline fill="none" stroke="var(--color-good)" strokeWidth="2.4" points="70,124 195,32 585,32" />
            <circle cx="195" cy="32" r="4" fill="var(--color-good)" />
            <text x="195" y="48" textAnchor="middle" fill="var(--color-good)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              HBM3 Ridge (~4 FLOP/B)
            </text>
            <text x="330" y="144" textAnchor="middle" fill="var(--color-muted)" fontSize="9.5" fontFamily="IBM Plex Sans, sans-serif">
              Arithmetic Intensity (FLOP / DRAM Byte) — Caching &amp; Tiling shift kernels rightward
            </text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <p>
          The command timeline above is the DRAM side. The SRAM side is the lab’s digital strip: PRE, WL,
          SAE, WE. Access time on that strip is the delay from WL rising to the sense amp resolving. Cycle
          time is the delay until PRE has restored the bitlines and WL may rise again. Step <span className="font-mono">Read 0</span> to
          the end and then hit Reset: the gap between SAE resolving and the next legal WL is the restore,
          and it is why “the sense amp already has the answer” is not permission to start the next read.
        </p>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Latency hiding vs bandwidth concentration"
          headers={["Choice", "Latency", "Bandwidth", "Risk"]}
          rows={[
            ["Closed page, aggressive PRE", "Predictable tRP+tRCD+tCAS", "Leaves row hits on the table", "Safe default for random traffic"],
            ["Open page", "Excellent when the row hits", "Collapses on conflict", "Needs a real predictor"],
            ["More MSHRs", "Same W, higher λ", "Moves the wall to DRAM tFAW", "Area, CAM power, coherency complexity"],
            ["More banks / ranks", "More parallel tRC", "tFAW and rank turnaround", "Board routing, training time"],
            ["Deeper SRAM pipeline", "Worse load-use", "Higher frequency", "Replay cost if you speculated the hit"],
          ]}
        />
        <Callout kind="insight" title="Golden Cove’s extra L1 capacity is a latency decision">
          <p>
            Growing L1D from 32 KB to 48 KB does not change DRAM tCAS. It changes how often the core has to
            pay L2, which is the latency that actually sits inside a dependency chain the ROB cannot overlap.
            Bandwidth features (MSHRs, prefetch, bank hashing) attack λ and bank conflicts. They do not shrink
            W for the one load the next instruction consumes. Keep the two tools in different columns of the
            review.
          </p>
        </Callout>
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "tRCD, tCAS, tRP, tRAS, tRC, tRRD, tFAW, tRFC are in the controller timing table with the bin’s nCK, not copied from a blog.",
            "A bank with an open row cannot take ACT. A bank inside tRFC cannot take ACT. Assertions, not comments.",
            "Burst length × DQ width equals the bytes the cache thinks arrived. Partial bursts have a defined ECC and fill-buffer story.",
            "MSHR-full and data-not-back are separate stall causes in the performance monitor.",
            "The performance model’s W matches silicon on a pointer chase, and its L matches silicon on STREAM. If only one matches, the model is not validated.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic6() {
  return (
    <Chapter
      id="t06"
      n={6}
      title="Temporal and spatial locality"
      kicker="Programs reuse a working set and they touch neighbors. Hardware bets on both. When the bet is wrong you pay area, energy, and pollution."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          A cache is a prediction that the next address is related to a recent address. Temporal locality is
          the prediction that the same address comes back before you have evicted it. Spatial locality is the
          prediction that a nearby address comes back before you have evicted the line that already holds it.
          Both predictions are properties of programs — loop-carried reuse, sequential scans, stack frames —
          not properties of SRAM. The circuit only makes the bet cheap enough to take. If the working set
          exceeds the cache, temporal locality still exists in the program and is invisible to the machine.
          If the stride exceeds the line, spatial locality is a tax: you fetched 64 bytes to use 4.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>Where temporal locality is captured.</strong> The L1 set retains a line as long as the
          replacement policy says it is younger than its neighbors. True LRU orders the ways by last touch.
          A hit updates the age state on the tag access; that update is a write into the replacement array in
          the same cycle as the read, which is why replacement state is often stored beside the tags and not
          as an afterthought. A miss that finds no invalid way evicts the oldest. The hardware does not know
          the reuse distance. It knows only the order of touches inside the set.
        </p>
        <p>
          <strong>Where spatial locality is captured.</strong> The line size is the spatial quantum. A demand
          fetch always fills 64 B on a modern server core (32 B on some older or embedded designs). The
          critical word can be forwarded first, but the rest of the line still arrives and occupies the
          fill buffer and then the set. Prefetchers extend the bet: next-line, stride, and stream prefetchers
          issue extra misses for addresses the program has not asked for yet. They are hardware speculation
          on spatial (and sometimes temporal) correlation. A wrong prefetch is a miss that evicts a useful
          line — pollution — and it burns DRAM bandwidth.
        </p>
        <p>
          <strong>Compiler mechanisms.</strong> Loop tiling (blocking) shrinks the working set of a loop nest
          so the tile’s footprint fits in L1 or L2, converting a capacity miss stream into temporal reuse.
          Loop interchange and array packing turn a long stride into unit stride so consecutive iterations
          share a cache line. Structure-of-arrays versus array-of-structures is the same decision at the
          data-structure level: SoA is the spatial-locality choice for a kernel that scans one field;
          AoS is the choice for a kernel that touches every field of one object. The compiler can also emit
          software prefetches (<span className="font-mono">PREFETCH</span> / <span className="font-mono">PRFM</span>)
          when the stride is data-dependent and the hardware prefetcher cannot see it.
        </p>
        <p>
          <strong>Working set.</strong> Denning’s working set is the set of pages (or lines) touched inside a
          backward window of length τ. If that set’s size exceeds the cache, the miss rate rises sharply —
          thrashing — rather than gradually. This is why a cache that is 10% too small can be several times
          too slow. The curve is not linear, and a benchmark that fits is not evidence about a benchmark that
          does not.
        </p>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Stride-1 versus stride-N.</strong> Stride-1 bytes through an array of 8-byte doubles uses
          every byte of a 64 B line: 8 doubles per line, 8 uses per fill. Stride-64 B uses one double and
          throws away 56 bytes. The compulsory traffic jumps by 8× for the same number of useful elements.
          Stride-4 KB is worse than a mere utilization problem: 4 KB is a common page size and a common
          DRAM row or bank mapping multiple, so you also collide on banks, on TLB entries, and on set index
          bits if the cache’s set count times line size is a multiple of the stride. A “harmless” pad to the
          next page boundary is a classic way to manufacture conflict misses.
        </p>
        <p>
          <strong>Temporal locality that the cache cannot see.</strong> A stack distance larger than the
          associativity, even when the working set fits in a fully associative cache of the same size, is a
          conflict miss. The program has temporal locality; the set map destroys it. This is why associativity
          and indexing exist as topics of their own, and why a direct-mapped cache is a locality filter with
          a harsh cutoff.
        </p>
        <p>
          <strong>Spatial locality that hurts.</strong> A byte-wide flag touched by one core next to a
          lock touched by another core shares a line. The spatial bet — “neighbors are useful” — becomes
          false sharing, which is a coherence problem built on a locality feature. Growing the line from 64 B
          to 128 B would capture more honest spatial locality and more false sharing. Line size is a bet
          about programs, and programs disagree.
        </p>
        <p>
          <strong>Instruction versus data locality.</strong> Instruction streams are spatially local at a
          basic-block level and temporally local in loops. Data streams in pointer-rich code are temporally
          local at object granularity and spatially hostile. A unified cache averages these and loses. A split
          L1 lets the instruction line be wide and the data line be 64 B without forcing one compromise on
          both. That split is a locality decision, not only a bandwidth decision.
        </p>
        <p>
          <strong>Cold start and multiprogramming.</strong> A context switch replaces the working set.
          Temporal state (LRU) is now a lie about the new process. The first quantum is compulsory plus
          conflict with the previous tenant’s lines. ASIDs do not fix the data cache; they fix the TLB.
          The data cache still has to forget.
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.10 — Line utilization"
          expr="U = min(line, stride) / line     for a scalar scan at a fixed stride, element ≥ 1 B"
          note="More carefully: bytes used per line = line / stride when stride divides the line and the element is smaller than the stride. U = element / stride when stride ≥ element and you never return to the skipped bytes."
        />
        <Equation
          label="E.11 — Tile footprint"
          expr="F = (T_m · T_k + T_k · T_n + T_m · T_n) · sizeof(elem)"
          note="Blocked GEMM: one A tile, one B tile, one C tile live together. Choose T so F fits in the target cache with room for the rest of the line and the prefetcher’s extra lines."
        />
        <p>
          <strong>Utilization numbers, 64 B line, 8 B doubles.</strong> Stride-1 element (contiguous doubles):
          8 useful elements per line, U = 1. Stride-8 doubles means stride 64 B: 1 useful element per line,
          U = 8/64 = 0.125. A 1 MB scan of useful doubles therefore moves 1 MB from DRAM if contiguous and
          8 MB if strided by 64 B. The L1 hit rate on the useful addresses can be ~0 in both cases after the
          first touch (no temporal reuse); the difference is entirely spatial. A prefetcher that pulls the
          next line helps the contiguous case and actively pollutes the strided case.
        </p>
        <p>
          <strong>Tiling a 1024×1024 double GEMM into a 32 KB L1.</strong> Naive inner kernel streams all of
          B: 1024×1024×8 = 8 MB, which does not fit in a 1 MB L2, let alone L1. Choose a 32×32 tile.
          A tile is 32×32×8 = 8192 B. Three tiles (A, B, C) are 24 KB. That fits in a 32 KB L1 with 8 KB of
          slack for alignment, the accumulator register file spill, and a prefetched line or two. Each
          element of the A tile is reused 32 times (once per column of the B tile) inside the kernel instead
          of once. Arithmetic intensity inside the tile jumps because the multiply-adds now hit L1 rather
          than DRAM. This is the compiler’s job, or the library’s (BLIS, oneDNN, cuBLAS-style microkernels
          on CPU). Hardware cannot tile a triple loop it cannot see; it can only prefetch the stream the
          tiled code still produces.
        </p>
        <p>
          <strong>Stack distance, a temporal metric.</strong> On an LRU stack, a reference with stack
          distance d hits in a fully associative cache of d lines and misses in a smaller one. For an 8-way
          set-associative cache the relevant distance is within the set, not in the whole cache. A working
          set of 20 KB can miss in a 32 KB 4-way cache if more than 4 hot lines collide on one set. Report
          both the capacity footprint and the conflict footprint.
        </p>
        <DiagramFrame title="64 B line, doubles, two strides">
          <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Stride versus cache line">
            {Array.from({ length: 8 }).map((_, i) => (
              <rect key={`a${i}`} x={40 + i * 34} y={24} width="30" height="28" fill="var(--color-accent)" />
            ))}
            <text x="40" y="70" fill="var(--color-muted)" fontSize="11" fontFamily="IBM Plex Sans, sans-serif">
              Contiguous doubles: 8/8 beats used
            </text>
            {Array.from({ length: 8 }).map((_, i) => (
              <rect
                key={`b${i}`}
                x={40 + i * 34}
                y={84}
                width="30"
                height="20"
                fill={i === 0 ? "var(--color-accent)" : "var(--color-surface-2)"}
                stroke="var(--color-border)"
              />
            ))}
          </svg>
        </DiagramFrame>
        <DiagramFrame title="Cache-Blocked 32×32 GEMM Tiles (24 KB Total Fit in 32 KB 8-Way L1D)">
          <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="GEMM cache blocking residency">
            <rect x="20" y="20" width="600" height="82" rx="6" fill="var(--color-surface-2)" stroke="var(--color-border)" />
            <text x="34" y="38" fill="var(--color-accent)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
              32 KB 8-Way L1D Capacity Envelope (8 KB slack avoids conflict eviction)
            </text>
            <rect x="34" y="48" width="135" height="40" rx="4" fill="var(--color-trace-bl)" fillOpacity="0.22" stroke="var(--color-trace-bl)" />
            <text x="101" y="72" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">A_tile (8 KB)</text>
            <rect x="179" y="48" width="135" height="40" rx="4" fill="var(--color-trace-blb)" fillOpacity="0.22" stroke="var(--color-trace-blb)" />
            <text x="246" y="72" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">B_tile (8 KB)</text>
            <rect x="324" y="48" width="135" height="40" rx="4" fill="var(--color-good)" fillOpacity="0.22" stroke="var(--color-good)" />
            <text x="391" y="72" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">C_tile (8 KB)</text>
            <rect x="469" y="48" width="137" height="40" rx="4" fill="var(--color-bg)" stroke="var(--color-border)" strokeDasharray="4 3" />
            <text x="537" y="72" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">8 KB Margin + Stack</text>
          </svg>
        </DiagramFrame>
        <p className="text-sm text-muted">
          Lower strip: stride equal to the line. One beat is useful. The other seven were fetched because the
          fill quantum is the line, not the element.
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <p>
          There is no locality simulator in this batch — the address-bit slicer in Module 2 is the tool that
          shows which stride bits land in the set index and therefore which strides thrash. Until that lab is
          on the bench, use the two-strip figure and the GEMM numbers. If you want a one-minute drill: take
          an address, add 64, and ask whether the new line shares a set with the old one in a 64-set cache.
          Offsets of 64 × 64 = 4096 B map to the same set in a 64-set × 64 B cache. That 4 KB stride is the
          one to fear.
        </p>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Who is responsible for which locality"
          headers={["Mechanism", "Temporal", "Spatial", "Failure mode"]}
          rows={[
            ["64 B line", "No", "Yes, within the line", "False sharing, wasted fill"],
            ["LRU / RRIP", "Yes, within the set", "No", "Scan pollution evicts the working set"],
            ["L2 next-line prefetcher", "No", "Yes, one line ahead", "Pollutes on pointer chase"],
            ["Stride prefetcher", "No", "Yes, for fixed strides", "Misses data-dependent gathers"],
            ["Loop tiling", "Yes, by shrinking the set", "If the tile is contiguous", "Instruction-cache pressure if the kernel bloats"],
            ["SoA layout", "Depends", "Yes for field scans", "Hurts the object-walk kernel"],
          ]}
        />
        <Callout kind="insight" title="Scan resistance is a locality feature">
          <p>
            A streaming copy has spatial locality and no temporal locality. LRU treats the stream as the
            most important data in the cache and evicts the working set. SRRIP and DRRIP exist so that a
            line fetched once does not climb to the top of the recency stack. That policy is a statement
            about real programs: they contain both a working set and a scan, often in the same millisecond.
            Zen and Intel client/server cores both moved past pure LRU on the large caches for this reason.
          </p>
        </Callout>
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "Line size is justified with a utilization number for the target workloads, not only with a DRAM-burst convenience argument.",
            "The set-index map is checked against the common strides: 64 B, 256 B, 4 KB, 8 KB. A stride that aliases one set is a named conflict.",
            "Prefetch accuracy and prefetch-caused evictions are both counted. Accuracy alone hides pollution.",
            "Tiled kernels are checked for tile footprint including prefetch depth, not just the three nominal tiles.",
            "A context switch or an interrupt storm has a defined effect on LRU state. Silent retention of the previous working set is a latency bug for the new one.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}

function Topic7() {
  return (
    <Chapter
      id="t07"
      n={7}
      title="Need for cache memory"
      kicker="The memory wall is a cycle-count divergence plus an energy divergence. Caches are the structure that brings both averages back to on-die SRAM."
    >
      <Layer n={1} title="First-principles problem statement">
        <p>
          Wulf and McKee named the memory wall in 1995: processor performance was climbing much faster than
          DRAM latency was falling, so a growing fraction of slots was spent waiting on memory. The
          underlying physics has not changed its sign. DRAM row access in nanoseconds has improved slowly —
          capacitive bitlines, long rows, a standardized connector — while core frequency and instruction
          width turned those nanoseconds into hundreds of cycles. Separately, the energy to move a bit
          off-chip scales as C·V² with C in picofarads, and dynamic power scales as C·V²·f. You cannot clock
          a DIMM pin at core frequency, and you would not want to pay the energy if you could. A cache is the
          mechanism that exploits locality so the average reference pays SRAM latency and SRAM energy, and
          only the misses pay DRAM.
        </p>
      </Layer>
      <Layer n={2} title="Deep microarchitectural and gate/circuit mechanics">
        <p>
          <strong>The cycle divergence.</strong> Take DRAM random latency as roughly 60–80 ns, a number that
          a 1995 core and a 2024 core can both recognize. At 100 MHz that is 6–8 cycles. At 1 GHz it is 60–80
          cycles. At 4 GHz it is 240–320 cycles, and that is before the mesh, the queue, and the fill. The
          DRAM did not become “slower.” The core’s clock ate the same nanoseconds and asked for more
          instructions in each of them. Out-of-order execution hides some of those cycles only when
          independent work exists. A dependent load chain does not care how wide the ROB is.
        </p>
        <p>
          <strong>The energy divergence.</strong> Dynamic energy per switch is C·V² (or C·V·ΔV for a
          partial swing restored to the rail). On-die, C is femtofarads to a fraction of a picofarad and ΔV
          on a bitline is ~100 mV. Off-package, C is picofarads and V is the full I/O swing, and the
          termination resistors dissipate static power for the entire burst. Frequency makes it power:
          P = C·V²·f·α. A 3 pF pin at 1.1 V and 3.2 GHz DDR clock, activity 0.5, is already tens of
          milliwatts per pin before you count the DRAM’s own IDD. Multiply by the width of the bus and a
          naive “just make memory faster and wider” strategy hits the power wall before it hits the timing
          wall.
        </p>
        <p>
          <strong>What a cache changes, structurally.</strong> The L1 hit path never leaves the core’s
          voltage island and never waits for tRCD. The L2 hit path leaves the L1 mats but stays on the die.
          Only the line that misses allocates a fill buffer and a DRAM command. The cache is therefore both
          a latency filter and an energy filter. It is also a bandwidth amplifier: many narrow, fast SRAM
          accesses are satisfied locally, and the wide, slow DRAM bus is used at line granularity for the
          misses only.
        </p>
        <p>
          <strong>What a cache does not change.</strong> It does not shrink tCAS. It does not create
          locality the program does not have. A streaming kernel with no reuse still moves every byte
          through DRAM; the cache only adds pollution risk and a fill latency. A cache is the right answer
          when reuse exists and the working set fits in some level. When it does not, the right answers are
          different: more DRAM bandwidth, HBM, tiling, or accepting the stall.
        </p>
        <DiagramFrame title="Same ~70 ns DRAM, three core clocks">
          <svg viewBox="0 0 640 160" className="h-auto w-full" role="img" aria-label="Memory wall cycle divergence">
            {[
              ["100 MHz", 7, 40],
              ["1 GHz", 70, 150],
              ["4 GHz", 280, 400],
            ].map(([label, cycles, y]) => (
              <g key={String(label)}>
                <text x="20" y={Number(y)} fill="var(--color-fg)" fontSize="12" fontFamily="IBM Plex Sans, sans-serif">
                  {label}
                </text>
                <rect x="120" y={Number(y) - 12} width={Math.min(480, Number(cycles))} height="16" fill="var(--color-accent)" />
                <text x={130 + Math.min(480, Number(cycles))} y={Number(y)} fill="var(--color-muted)" fontSize="11" fontFamily="IBM Plex Mono, monospace">
                  {cycles} cyc
                </text>
              </g>
            ))}
            <text x="20" y="150" fill="var(--color-muted)" fontSize="10" fontFamily="IBM Plex Sans, sans-serif">
              Bar length is cycles of stall for one dependent DRAM load, not nanoseconds. Nanoseconds barely moved.
            </text>
          </svg>
        </DiagramFrame>
      </Layer>
      <Layer n={3} title="Regressive sub-topic and edge-case analysis">
        <p>
          <strong>Frequency versus memory latency, the false fix.</strong> Raising core frequency without
          raising cache hit rate makes the wall worse in cycles. This is why the industry stopped living on
          frequency alone and spent the transistors on caches, ROB entries, and prefetchers. A 5 GHz core
          with a 32 KB L1 that misses is a machine that burns power to reach the stall faster.
        </p>
        <p>
          <strong>The off-chip wire is not just slow; it is electrically hostile.</strong> Package balls,
          PCB vias, connector impedance discontinuities, and on-die termination all exist so that a 1 V edge
          is still a 1 V edge when it arrives. Training (DDR5 link training, write leveling, read gate
          training) is the admission that this channel cannot be timed like a standard cell. None of that
          machinery is on the L1 hit path, and that absence is the performance feature.
        </p>
        <p>
          <strong>Compulsory misses still hit the wall.</strong> The first touch of a line pays DRAM no
          matter how large the cache is. Caches do not remove the wall; they remove the repeated collisions
          with it. A program whose reuse distance is infinite (pure stream, touched once) is already at the
          wall. Prefetch can move the stall off the critical path but cannot reduce the joules below “every
          byte crosses the pins once.”
        </p>
        <p>
          <strong>Cache energy can dominate if you build it carelessly.</strong> A huge, highly associative
          tag array that is read on every load, in parallel, on every core, at 4 GHz, is its own power wall.
          Phased tag-then-data lookup, way prediction, and way halting exist because the cure (the cache) can
          recreate the disease (too much capacitance switched too often). The memory wall justifies the cache.
          It does not justify an infinitely large, fully associative L1.
        </p>
        <p>
          <strong>Coherence and the wall.</strong> A cache that must snoop or send a directory probe before
          it can use a hit adds latency back into the hit path. Inclusive L3 designs and snoop filters are
          attempts to keep that latency off the L1 hit. If every L1 hit waited for a cross-chip directory,
          you would have rebuilt the memory wall on the die. The later coherence modules exist to stop that
          from happening.
        </p>
      </Layer>
      <Layer n={4} title="Mathematical formulation and worked silicon example">
        <Equation
          label="E.12 — One-level AMAT"
          expr="AMAT = t_hit + m · t_miss"
          note="t_hit and t_miss in the same unit (cycles). m is the miss rate per access. This is the average, not the dependent-chain latency. Topic 28 extends it to multiple levels and to MLP overlap."
        />
        <Equation
          label="E.13 — Off-chip dynamic power per pin"
          expr="P_pin = α · C_pin · V_DQ² · f"
          note="α is the toggle probability. Termination power is additional and does not shut off just because α is low on a given cycle; DDR ODT is a policy, not a free lunch."
        />
        <p>
          <strong>How high must the hit rate be?</strong> Core at 3.0 GHz. L1 load-use t_hit = 4 cycles. L2
          penalty for an L1 miss that hits L2: 12 extra cycles (so the L2 hit returns at cycle 16; the
          penalty above the L1 hit is 12). You want AMAT ≤ 5 cycles so a dependent chain stays inside the
          schedule the compiler assumed.
        </p>
        <p>
          5 = 4 + m_L1 · 12 ⇒ m_L1 = 1/12 ≈ 8.3%. The L1 hit rate must be at least 91.7% or the average
          already exceeds the budget, and this budget does not yet include a single DRAM miss. Add DRAM:
          suppose 20% of L1 misses also miss L2 (a local L2 miss rate), so the global DRAM rate is
          0.083 × 0.20 ≈ 0.0166. Give DRAM a penalty of 200 cycles above the L1 hit (a plausible full-path
          number from topic 5’s ~129 cycles of raw JEDEC plus the uncore). Extra DRAM cycles = 0.0166 × 200
          ≈ 3.3. Extra L2-only cycles: the L1 misses that hit L2 are 0.083 × 0.80 = 0.0664, times 12 ≈ 0.80
          cycles. AMAT ≈ 4 + 0.80 + 3.3 ≈ 8.1 cycles. The 5-cycle dream died in DRAM, not in L1.
        </p>
        <p>
          To get back under 5 cycles you either cut the DRAM global rate below about 0.3% (4 + 0.8 + 0.003×200
          = 5.4, still slightly over) or you overlap the misses with other work so the effective penalty is
          not 200. Both are why the rest of this manual exists: bigger and smarter caches to cut m, and MLP
          hardware so W does not sit on the critical path. The equation is the specification.
        </p>
        <p>
          <strong>Energy filter, same workload.</strong> Assume 1.5 fJ small-signal per bitline and a
          realistic ~10 pJ L1 access after wordline, sense, and data bus. Assume 10 nJ per 64 B DRAM line.
          Per load, if 8% miss L1 and 1.66% miss to DRAM: energy ≈ 0.9834 × 10 pJ + 0.0166 × 10 nJ. The DRAM
          term is 166 pJ and the L1 term is ~10 pJ. Even at a 98.3% L1-or-L2 hit rate against DRAM, the
          average energy is dominated by the misses. Cut the DRAM rate by 10× and the average falls by
          nearly 10×. That is the energy argument for caches, stated as arithmetic rather than as a slogan.
          It is also the argument for not missing: a “small” miss rate is not a small energy rate when the
          miss costs 1000× the hit.
        </p>
      </Layer>
      <Layer n={5} title="Visual diagram or interactive simulator">
        <p>
          Put the two divergences on one mental plot. The cycle chart in layer 2 is the performance wall.
          The lab is the energy wall’s alternative: a read that ends at 150 mV of bitline development instead
          of a full-swing pin. Every time the lab’s SAE fires and the bitlines separate without ever having
          fallen to zero, you are looking at the physical reason a cache can be on the right side of E.13.
          A miss is the case where that picture is not sufficient and the machine has to go schedule the
          ACT/RD/PRE timeline from topic 5.
        </p>
        <Callout kind="insight" title="The cache is a filter, not a memory technology">
          <p>
            SRAM was available in 1995. The reason caches grew from tens of kilobytes to tens of megabytes is
            not that SRAM was invented later. It is that the wall got taller in cycles, and the only
            transistor-cheap way to lower m in E.12 was to keep more of the working set on the SRAM side of
            the package.
          </p>
        </Callout>
      </Layer>
      <Layer n={6} title="Principal architect’s trade-off matrix">
        <Matrix
          caption="Responses to the wall — and what they do not fix"
          headers={["Response", "Cuts cycles of W", "Cuts energy per byte", "Does not fix"]}
          rows={[
            ["Larger L1", "Yes, for the hits you capture", "Yes, those hits stay on-die", "Compulsory traffic, L1 cycle time if you bloat it"],
            ["Larger L2/L3", "Yes, versus DRAM", "Yes, versus DRAM", "L1 load-use, coherence traffic"],
            ["Prefetch", "Moves W off the critical path", "No — may increase bytes moved", "Pointer-chase accuracy, pollution"],
            ["Out-of-order / MSHRs", "Overlaps W", "No", "Dependent chains"],
            ["HBM", "Modest latency cut, large bandwidth cut of W’s queueing", "Yes, shorter wires", "Random latency, capacity cost"],
            ["CXL memory pool", "Makes W worse", "Makes energy worse", "Anything latency-sensitive"],
          ]}
        />
        <p>
          CXL is on this matrix on purpose. It is a capacity tool. It is not a response to the memory wall;
          it is a decision to move further outside the wall in exchange for bytes you could not attach
          locally. An architect who “solves” a latency-bound workload by adding CXL has misread E.12.
        </p>
        <Callout kind="warning" title="Hit-rate theater">
          <p>
            A 99% L1 hit rate with a 50% L2 miss rate on the remaining 1% still sends 0.5% of loads to DRAM.
            At 200 cycles that term alone is +1 cycle of AMAT, and at 10 nJ per line it dominates energy.
            Always publish the global miss rate to DRAM, not only the local L1 hit rate. The wall is global.
          </p>
        </Callout>
      </Layer>
      <Layer n={7} title="Quick-reference verification checklist">
        <Checklist
          items={[
            "The performance model uses a DRAM latency in cycles that was measured on silicon at the target frequency, not a nanosecond number from 1995 left unscaled.",
            "AMAT is computed with global miss rates. Local hit rates are shown only as a breakdown of that global number.",
            "Energy per access is computed with miss traffic included. An L1-only picojoule quote is not a chip power quote.",
            "Streaming kernels are identified so nobody ‘fixes’ them by growing the cache.",
            "Any proposed cache growth states the cycle-time and tag-power cost, not only the miss-rate win from the trace.",
          ]}
        />
      </Layer>
    </Chapter>
  );
}
