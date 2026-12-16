import { useEffect, useRef, useState } from "react";

type ProtocolMode = "MOESI" | "MESI" | "MESIF";
type MoesiState = "M" | "O" | "E" | "S" | "F" | "I";
type CoherenceScenario = "false_sharing" | "shared" | "broadcast" | "rfo_race";
type SpeedMode = 0.25 | 0.5 | 1 | 2;

interface CoreCache {
  state: MoesiState;
  transient: string | null;
  valA: number; // offset +0x00 (x)
  valB: number; // offset +0x04 (y)
  lastOp?: string;
}

interface TraceEntry {
  step: number;
  actor: string;
  transition: string;
  flits: string;
  hops: number;
  cycles: number;
  dramBytes: number;
}

interface FlightLeg {
  vc: "REQ" | "SNP" | "DAT" | "RSP" | "DRAM";
  label: string;
  from: number | "HN" | "DRAM";
  to: number | "HN" | "DRAM";
  color: string;
}

interface AnimSequence {
  phases: FlightLeg[][];
  targetCore: number;
  highlightEdge: string;
  pocqLockedDuringPhases: boolean;
}

interface CoherenceSnapshot {
  step: number;
  cores: [CoreCache, CoreCache, CoreCache, CoreCache];
  memA: number;
  memB: number;
  hnState: "UNCACHED" | "SHARED" | "EXCLUSIVE" | "DIRTY_OWNER";
  hnOwner: number | null;
  sfHit: boolean;
  flit: string;
  pingPongs: number;
  invalidations: number;
  dramWritebacks: number;
  totalHops: number;
  totalCycles: number;
  localHitCycles: number;
  stallCycles: number;
  lastModifiedField: "A" | "B" | null;
  lastEdge: string;
  note: string;
  trace: TraceEntry[];
}

const STATE_TONE: Record<MoesiState, string> = {
  M: "border-bad bg-bad/15 text-bad",
  O: "border-accent bg-accent/15 text-accent",
  E: "border-good bg-good/15 text-good",
  F: "border-trace-blb bg-trace-blb/15 text-trace-blb",
  S: "border-trace-bl bg-trace-bl/15 text-trace-bl",
  I: "border-border bg-bg text-muted",
};

const NODE_POS: Record<number | "HN" | "DRAM", { x: number; y: number }> = {
  0: { x: 108, y: 46 },
  1: { x: 532, y: 46 },
  2: { x: 108, y: 186 },
  3: { x: 532, y: 186 },
  HN: { x: 320, y: 116 },
  DRAM: { x: 320, y: 212 },
};

function initCoherence(): CoherenceSnapshot {
  return {
    step: 0,
    cores: [
      { state: "I", transient: null, valA: 0, valB: 0 },
      { state: "I", transient: null, valA: 0, valB: 0 },
      { state: "I", transient: null, valA: 0, valB: 0 },
      { state: "I", transient: null, valA: 0, valB: 0 },
    ],
    memA: 0,
    memB: 0,
    hnState: "UNCACHED",
    hnOwner: null,
    sfHit: false,
    flit: "IDLE — Line 0x4000 clean in SN-F DRAM; Snoop Filter empty (0b0000)",
    pingPongs: 0,
    invalidations: 0,
    dramWritebacks: 0,
    totalHops: 0,
    totalCycles: 0,
    localHitCycles: 0,
    stallCycles: 0,
    lastModifiedField: null,
    lastEdge: "IDLE",
    note: "Choose a protocol (MOESI / MESI / MESIF) and workload, then press Auto-Play, Step Forward, or click any Core Read/Write to watch live CHI flit animation.",
    trace: [],
  };
}

function deriveHnState(
  cores: CoreCache[],
): { hnState: CoherenceSnapshot["hnState"]; hnOwner: number | null } {
  const mIdx = cores.findIndex((c) => c.state === "M" || c.state === "O");
  if (mIdx !== -1) return { hnState: "DIRTY_OWNER", hnOwner: mIdx };
  const eIdx = cores.findIndex((c) => c.state === "E");
  if (eIdx !== -1) return { hnState: "EXCLUSIVE", hnOwner: eIdx };
  const fIdx = cores.findIndex((c) => c.state === "F");
  if (fIdx !== -1) return { hnState: "SHARED", hnOwner: fIdx };
  if (cores.some((c) => c.state === "S")) return { hnState: "SHARED", hnOwner: null };
  return { hnState: "UNCACHED", hnOwner: null };
}

function computeCoherenceTransition(
  prev: CoherenceSnapshot,
  coreIdx: number,
  op: "R" | "W",
  field: "A" | "B",
  protocol: ProtocolMode,
  isRfoRaceStep = false,
): { next: CoherenceSnapshot; anim: AnimSequence } {
  const cores = prev.cores.map((c) => ({ ...c, transient: null, lastOp: undefined })) as [
    CoreCache,
    CoreCache,
    CoreCache,
    CoreCache,
  ];
  let { memA, memB, pingPongs, invalidations, dramWritebacks, totalHops, totalCycles, localHitCycles, stallCycles } = prev;
  const me = cores[coreIdx];
  const oldState = me.state;
  const step = prev.step + 1;
  const fieldLabel = field === "A" ? "x (+0x00)" : "y (+0x04)";

  if (op === "R") {
    if (me.state !== "I") {
      const cycles = 4;
      totalCycles += cycles;
      localHitCycles += cycles;
      me.lastOp = `L1D Read Hit (${me.state})`;
      return {
        next: {
          ...prev,
          step,
          cores,
          totalCycles,
          localHitCycles,
          lastEdge: `${me.state}→${me.state}`,
          flit: `C${coreIdx} L1D READ HIT (${me.state}) — 4 cyc · 0 NoC flits`,
          note: `Core ${coreIdx} reads ${fieldLabel} locally in state ${me.state} (4-cycle L1D hit, zero interconnect traffic).`,
          trace: [
            {
              step,
              actor: `C${coreIdx} Rd ${field === "A" ? "x" : "y"}`,
              transition: `${oldState} → ${me.state}`,
              flits: "Local Hit (0 flits)",
              hops: 0,
              cycles,
              dramBytes: 0,
            },
            ...prev.trace.slice(0, 11),
          ],
        },
        anim: {
          phases: [],
          targetCore: coreIdx,
          highlightEdge: `${me.state}→${me.state}`,
          pocqLockedDuringPhases: false,
        },
      };
    }

    // Read miss
    const ownerIdx = cores.findIndex(
      (c, i) => i !== coreIdx && (c.state === "M" || c.state === "O" || c.state === "E" || c.state === "F"),
    );

    if (ownerIdx !== -1) {
      const owner = cores[ownerIdx];
      const wasDirty = owner.state === "M" || owner.state === "O";
      let flit = "";
      let note = "";
      let hops = 3;
      let cycles = 36;
      let dramBytes = 0;
      const phases: FlightLeg[][] = [
        [{ vc: "REQ", label: "ReadShared", from: coreIdx, to: "HN", color: "var(--color-trace-bl)" }],
        [{ vc: "SNP", label: "SnpSharedFwd", from: "HN", to: ownerIdx, color: "var(--color-bad)" }],
      ];

      if (wasDirty) {
        if (protocol === "MOESI") {
          owner.state = "O";
          me.state = "S";
          phases.push([{ vc: "DAT", label: "CompData_S (DCT)", from: ownerIdx, to: coreIdx, color: "var(--color-good)" }]);
          phases.push([{ vc: "RSP", label: "CompAck", from: coreIdx, to: "HN", color: "var(--color-accent)" }]);
          flit = `REQ:ReadShared(C${coreIdx}→HN) → SNP:SnpSharedFwd(HN→C${ownerIdx}) → DAT:CompData_S(C${ownerIdx}→C${coreIdx}) + CompAck`;
          note = `MOESI dirty sharing: Core ${ownerIdx} transitions M → O and forwards dirty 64 B cache-to-cache (DCT) to Core ${coreIdx} (S). Zero DRAM writeback!`;
        } else {
          memA = owner.valA;
          memB = owner.valB;
          owner.state = protocol === "MESIF" ? "F" : "S";
          me.state = "S";
          dramWritebacks += 1;
          dramBytes = 64;
          hops = 4;
          cycles = 54;
          phases.push([
            { vc: "DRAM", label: "CopyBack 64B", from: ownerIdx, to: "HN", color: "var(--color-accent)" },
            { vc: "DAT", label: "CompData_S", from: ownerIdx, to: coreIdx, color: "var(--color-good)" },
          ]);
          phases.push([
            { vc: "DRAM", label: "WrDRAM 64B", from: "HN", to: "DRAM", color: "var(--color-accent)" },
            { vc: "RSP", label: "CompAck", from: coreIdx, to: "HN", color: "var(--color-accent)" },
          ]);
          flit = `REQ:ReadShared → SNP:SnpShared(C${ownerIdx}) → CopyBackWrData(64B→SN-F) + CompData_S(→C${coreIdx})`;
          note = `${protocol} lacks Owned (O) state! Core ${ownerIdx} must flush dirty 64 B line to DRAM/L3 before sharing (${owner.state} + S), adding +18 cycles & 64 B DRAM traffic.`;
        }
      } else if (owner.state === "E") {
        owner.state = protocol === "MESIF" ? "F" : "S";
        me.state = "S";
        phases.push([{ vc: "DAT", label: "CompData_S (DCT)", from: ownerIdx, to: coreIdx, color: "var(--color-good)" }]);
        phases.push([{ vc: "RSP", label: "CompAck", from: coreIdx, to: "HN", color: "var(--color-accent)" }]);
        flit = `REQ:ReadShared(C${coreIdx}→HN) → SNP:SnpSharedFwd(HN→C${ownerIdx}) → DAT:CompData_S(DCT) + CompAck`;
        note = `Core ${ownerIdx} downgrades E → ${owner.state} and streams clean line cache-to-cache via CHI DCT to Core ${coreIdx} (S).`;
      } else {
        owner.state = "S";
        me.state = "F";
        phases.push([{ vc: "DAT", label: "CompData_F (DCT)", from: ownerIdx, to: coreIdx, color: "var(--color-trace-blb)" }]);
        phases.push([{ vc: "RSP", label: "CompAck", from: coreIdx, to: "HN", color: "var(--color-accent)" }]);
        flit = `REQ:ReadShared(C${coreIdx}→HN) → SNP:SnpSharedFwd(C${ownerIdx}[F]) → DAT:CompData_S (C${coreIdx} takes F)`;
        note = `MESIF Forwarder: Designated forwarder C${ownerIdx} serves peer C${coreIdx} without waking other S sharers, transferring the F token.`;
      }

      me.valA = owner.valA;
      me.valB = owner.valB;
      me.lastOp = `Filled → ${me.state}`;
      owner.lastOp = `Downgraded → ${owner.state}`;
      totalHops += hops;
      totalCycles += cycles;
      stallCycles += cycles;
      const { hnState, hnOwner } = deriveHnState(cores);

      return {
        next: {
          step,
          cores,
          memA,
          memB,
          hnState,
          hnOwner,
          sfHit: true,
          flit,
          pingPongs,
          invalidations,
          dramWritebacks,
          totalHops,
          totalCycles,
          localHitCycles,
          stallCycles,
          lastModifiedField: prev.lastModifiedField,
          lastEdge: `I→${me.state}`,
          note,
          trace: [
            {
              step,
              actor: `C${coreIdx} Rd ${field === "A" ? "x" : "y"}`,
              transition: `I → ${me.state} (C${ownerIdx}→${owner.state})`,
              flits: wasDirty && protocol !== "MOESI" ? "ReadShared + CopyBack64B" : "ReadShared + DCT",
              hops,
              cycles,
              dramBytes,
            },
            ...prev.trace.slice(0, 11),
          ],
        },
        anim: { phases, targetCore: coreIdx, highlightEdge: `I→${me.state}`, pocqLockedDuringPhases: true },
      };
    }

    const sharerIdx = cores.findIndex((c, i) => i !== coreIdx && c.state === "S");
    if (sharerIdx !== -1) {
      me.state = protocol === "MESIF" ? "F" : "S";
      me.valA = cores[sharerIdx].valA;
      me.valB = cores[sharerIdx].valB;
      me.lastOp = `Filled → ${me.state}`;
      const cycles = 36;
      totalHops += 3;
      totalCycles += cycles;
      stallCycles += cycles;
      const { hnState, hnOwner } = deriveHnState(cores);
      return {
        next: {
          step,
          cores,
          memA,
          memB,
          hnState,
          hnOwner,
          sfHit: true,
          flit: `REQ:ReadShared(C${coreIdx}→HN) → SNP:SnpSharedFwd(HN→C${sharerIdx}) → DAT:CompData_S + CompAck`,
          pingPongs,
          invalidations,
          dramWritebacks,
          totalHops,
          totalCycles,
          localHitCycles,
          stallCycles,
          lastModifiedField: prev.lastModifiedField,
          lastEdge: `I→${me.state}`,
          note: `Snoop Filter pinpoints sharer C${sharerIdx} directly with 0 wasted peer snoops.`,
          trace: [
            {
              step,
              actor: `C${coreIdx} Rd ${field === "A" ? "x" : "y"}`,
              transition: `I → ${me.state}`,
              flits: `ReadShared → Snp(C${sharerIdx})`,
              hops: 3,
              cycles,
              dramBytes: 0,
            },
            ...prev.trace.slice(0, 11),
          ],
        },
        anim: {
          phases: [
            [{ vc: "REQ", label: "ReadShared", from: coreIdx, to: "HN", color: "var(--color-trace-bl)" }],
            [{ vc: "SNP", label: "SnpSharedFwd", from: "HN", to: sharerIdx, color: "var(--color-bad)" }],
            [{ vc: "DAT", label: "CompData_S", from: sharerIdx, to: coreIdx, color: "var(--color-good)" }],
            [{ vc: "RSP", label: "CompAck", from: coreIdx, to: "HN", color: "var(--color-accent)" }],
          ],
          targetCore: coreIdx,
          highlightEdge: `I→${me.state}`,
          pocqLockedDuringPhases: true,
        },
      };
    }

    // SF miss -> SN-F DRAM -> E
    me.state = "E";
    me.valA = memA;
    me.valB = memB;
    me.lastOp = "Filled → E (0 sharers)";
    const cycles = 140;
    totalHops += 4;
    totalCycles += cycles;
    stallCycles += cycles;
    const { hnState, hnOwner } = deriveHnState(cores);
    return {
      next: {
        step,
        cores,
        memA,
        memB,
        hnState,
        hnOwner,
        sfHit: false,
        flit: `REQ:ReadShared(C${coreIdx}→HN) → SF Miss (0 snoops!) → SN-F DRAM 64B → CompData_E + CompAck`,
        pingPongs,
        invalidations,
        dramWritebacks,
        totalHops,
        totalCycles,
        localHitCycles,
        stallCycles,
        lastModifiedField: prev.lastModifiedField,
        lastEdge: "I→E",
        note: `Snoop Filter shows 0 peer sharers! Zero peer snoops issued; SN-F DRAM supplies 64 B and HN-F grants Exclusive (E) to Core ${coreIdx}.`,
        trace: [
          {
            step,
            actor: `C${coreIdx} Rd ${field === "A" ? "x" : "y"}`,
            transition: "I → E",
            flits: "SF Miss → DRAM 64B",
            hops: 4,
            cycles,
            dramBytes: 64,
          },
          ...prev.trace.slice(0, 11),
        ],
      },
      anim: {
        phases: [
          [{ vc: "REQ", label: "ReadShared", from: coreIdx, to: "HN", color: "var(--color-trace-bl)" }],
          [{ vc: "DRAM", label: "RdDRAM 64B", from: "HN", to: "DRAM", color: "var(--color-accent)" }],
          [{ vc: "DAT", label: "CompData_E", from: "DRAM", to: "HN", color: "var(--color-good)" }],
          [
            { vc: "DAT", label: "CompData_E", from: "HN", to: coreIdx, color: "var(--color-good)" },
            { vc: "RSP", label: "CompAck", from: coreIdx, to: "HN", color: "var(--color-accent)" },
          ],
        ],
        targetCore: coreIdx,
        highlightEdge: "I→E",
        pocqLockedDuringPhases: true,
      },
    };
  }

  // Write op
  if (me.state === "M") {
    if (field === "A") me.valA += 1;
    else me.valB += 1;
    const cycles = 1;
    totalCycles += cycles;
    localHitCycles += cycles;
    me.lastOp = "Local Wr Hit (M)";
    return {
      next: {
        ...prev,
        step,
        cores,
        totalCycles,
        localHitCycles,
        lastModifiedField: field,
        lastEdge: "M→M",
        flit: `C${coreIdx} L1D WRITE HIT (M) — 1 cyc · 0 NoC flits`,
        note: `Core ${coreIdx} already holds unique Modified ownership. Updates ${fieldLabel} locally in 1 cycle with zero coherence traffic.`,
        trace: [
          {
            step,
            actor: `C${coreIdx} Wr ${field === "A" ? "x" : "y"}`,
            transition: "M → M",
            flits: "Local Hit (0 flits)",
            hops: 0,
            cycles,
            dramBytes: 0,
          },
          ...prev.trace.slice(0, 11),
        ],
      },
      anim: { phases: [], targetCore: coreIdx, highlightEdge: "M→M", pocqLockedDuringPhases: false },
    };
  }

  if (me.state === "E") {
    me.state = "M";
    if (field === "A") me.valA += 1;
    else me.valB += 1;
    const cycles = 1;
    totalCycles += cycles;
    localHitCycles += cycles;
    me.lastOp = "SILENT E → M";
    const { hnState, hnOwner } = deriveHnState(cores);
    return {
      next: {
        ...prev,
        step,
        cores,
        hnState,
        hnOwner,
        totalCycles,
        localHitCycles,
        lastModifiedField: field,
        lastEdge: "E→M",
        flit: `C${coreIdx} SILENT UPGRADE (E → M) — 1 cyc · 0 coherence flits!`,
        note: `Exclusive (E) guarantees zero peer copies exist globally. Core ${coreIdx} silently transitions E → M without sending a single packet!`,
        trace: [
          {
            step,
            actor: `C${coreIdx} Wr ${field === "A" ? "x" : "y"}`,
            transition: "E → M (Silent)",
            flits: "0 flits (Silent E→M)",
            hops: 0,
            cycles,
            dramBytes: 0,
          },
          ...prev.trace.slice(0, 11),
        ],
      },
      anim: { phases: [], targetCore: coreIdx, highlightEdge: "E→M", pocqLockedDuringPhases: false },
    };
  }

  // Write miss / upgrade RFO
  const hadOtherOwner = cores.some((c, i) => i !== coreIdx && (c.state === "M" || c.state === "O"));
  const snpTargets: number[] = [];
  let latestA = me.state !== "I" ? me.valA : memA;
  let latestB = me.state !== "I" ? me.valB : memB;
  let dataSource: number | "HN" | "DRAM" = me.state !== "I" ? "HN" : "DRAM";

  cores.forEach((c, i) => {
    if (i !== coreIdx && c.state !== "I") {
      if (c.state === "M" || c.state === "O" || c.state === "E" || c.state === "F") {
        latestA = c.valA;
        latestB = c.valB;
        dataSource = i;
      }
      c.state = "I";
      c.lastOp = "Invalidated (SnpUnique)";
      snpTargets.push(i);
    }
  });

  if (isRfoRaceStep) {
    cores[0].transient = "SM^A → IM^A (Lost Race!)";
  }

  const isUpgradeOnly = oldState === "S" || oldState === "O" || oldState === "F";
  me.state = "M";
  me.valA = latestA + (field === "A" ? 1 : 0);
  me.valB = latestB + (field === "B" ? 1 : 0);
  me.lastOp = `Acquired M (${isUpgradeOnly ? "Upgrade" : "RFO"})`;
  if (hadOtherOwner) pingPongs += 1;
  invalidations += snpTargets.length;
  const hops = snpTargets.length > 0 ? 3 : 4;
  const cycles = snpTargets.length > 0 ? 45 : 140;
  totalHops += hops;
  totalCycles += cycles;
  stallCycles += cycles;
  const dramBytes = !isUpgradeOnly && dataSource === "DRAM" ? 64 : 0;
  const { hnState, hnOwner } = deriveHnState(cores);

  const cmd = isUpgradeOnly ? "CleanUnique" : "ReadUnique(RFO)";
  const phases: FlightLeg[][] = [[{ vc: "REQ", label: cmd, from: coreIdx, to: "HN", color: "var(--color-trace-bl)" }]];

  if (snpTargets.length > 0) {
    phases.push(
      snpTargets.map((t) => ({
        vc: "SNP" as const,
        label: "SnpUnique",
        from: "HN" as const,
        to: t,
        color: "var(--color-bad)",
      })),
    );
    if (typeof dataSource === "number" && !isUpgradeOnly) {
      phases.push([{ vc: "DAT", label: "CompData_UC (DCT)", from: dataSource, to: coreIdx, color: "var(--color-good)" }]);
    } else {
      phases.push(
        snpTargets.map((t) => ({
          vc: "RSP" as const,
          label: "SnpResp_I",
          from: t,
          to: "HN" as const,
          color: "var(--color-muted)",
        })),
      );
      phases.push([{ vc: "DAT", label: "CompDBID / UC", from: "HN", to: coreIdx, color: "var(--color-good)" }]);
    }
  } else {
    phases.push([{ vc: "DRAM", label: "RdDRAM 64B", from: "HN", to: "DRAM", color: "var(--color-accent)" }]);
    phases.push([{ vc: "DAT", label: "CompData_UC", from: "DRAM", to: "HN", color: "var(--color-good)" }]);
    phases.push([{ vc: "DAT", label: "CompData_UC", from: "HN", to: coreIdx, color: "var(--color-good)" }]);
  }
  phases.push([{ vc: "RSP", label: "CompAck", from: coreIdx, to: "HN", color: "var(--color-accent)" }]);

  const snpStr = snpTargets.length > 0 ? `SNP:SnpUnique(→C${snpTargets.join(",C")})` : "SF Miss (0 snoops)";
  const flit = `REQ:${cmd}(C${coreIdx}→HN) → ${snpStr} → CompData_UC + CompAck`;

  const note = isRfoRaceStep
    ? "Serialization Race: C0 & C1 both issued CleanUnique from S (entering SM^A). HN-F serialized C1 first! SnpUnique downgrades C0 from SM^A → IM^A before C0 retries its RFO."
    : snpTargets.length > 0
      ? `Core ${coreIdx} issues ${cmd} for ${fieldLabel}. HN-F broadcasts ${snpTargets.length} targeted SnpUnique invalidation(s) to enforce SWMR${hadOtherOwner ? " — CACHE-LINE PING-PONG (+45 cyc stall)!" : "."}`
      : `Core ${coreIdx} fetches 64 B from DRAM directly into Modified (M) via ReadUnique.`;

  const edge = isUpgradeOnly ? "S→M" : "I→M";

  return {
    next: {
      step,
      cores,
      memA,
      memB,
      hnState,
      hnOwner,
      sfHit: snpTargets.length > 0 || isUpgradeOnly,
      flit,
      pingPongs,
      invalidations,
      dramWritebacks,
      totalHops,
      totalCycles,
      localHitCycles,
      stallCycles,
      lastModifiedField: field,
      lastEdge: edge,
      note,
      trace: [
        {
          step,
          actor: `C${coreIdx} Wr ${field === "A" ? "x" : "y"}`,
          transition: `${oldState} → M`,
          flits: `${cmd} (${snpTargets.length} inv)`,
          hops,
          cycles,
          dramBytes,
        },
        ...prev.trace.slice(0, 11),
      ],
    },
    anim: { phases, targetCore: coreIdx, highlightEdge: edge, pocqLockedDuringPhases: true },
  };
}

const SCENARIO_SCRIPTS: Record<
  CoherenceScenario,
  { label: string; desc: string; ops: Array<{ core: number; op: "R" | "W"; field: "A" | "B" }> }
> = {
  false_sharing: {
    label: "False Sharing (x vs y)",
    desc: "C0 writes x (+0x00) while C1 writes y (+0x04) on the same 64 B block — watch M↔I ping-pong packets saturate the mesh.",
    ops: [
      { core: 0, op: "W", field: "A" },
      { core: 1, op: "W", field: "B" },
      { core: 0, op: "W", field: "A" },
      { core: 1, op: "W", field: "B" },
      { core: 0, op: "W", field: "A" },
      { core: 1, op: "W", field: "B" },
    ],
  },
  shared: {
    label: "True Sharing (Producer→Consumer)",
    desc: "C0 initializes x (I→E→M), then C1 & C2 read x (compare MOESI M→O DCT vs MESI CopyBack to DRAM!), then C1 updates x.",
    ops: [
      { core: 0, op: "R", field: "A" },
      { core: 0, op: "W", field: "A" },
      { core: 1, op: "R", field: "A" },
      { core: 2, op: "R", field: "A" },
      { core: 1, op: "W", field: "A" },
    ],
  },
  broadcast: {
    label: "Read-Only Broadcast (MESIF)",
    desc: "All 4 cores read read-mostly line x. Watch E→F/S and designated forwarder cache-to-cache delivery.",
    ops: [
      { core: 0, op: "R", field: "A" },
      { core: 1, op: "R", field: "A" },
      { core: 2, op: "R", field: "A" },
      { core: 3, op: "R", field: "A" },
      { core: 2, op: "R", field: "A" },
    ],
  },
  rfo_race: {
    label: "Simultaneous RFO Race (SM^A → IM^A)",
    desc: "C0 and C1 both hold Shared (S) and race with CleanUnique. HN-F serializes C1 first, forcing C0's transient SM^A → IM^A downgrade!",
    ops: [
      { core: 0, op: "R", field: "A" },
      { core: 1, op: "R", field: "A" },
      { core: 1, op: "W", field: "A" },
      { core: 0, op: "W", field: "A" },
    ],
  },
};

export function CoherenceLab() {
  const [protocol, setProtocol] = useState<ProtocolMode>("MOESI");
  const [scenario, setScenario] = useState<CoherenceScenario>("false_sharing");
  const [snap, setSnap] = useState<CoherenceSnapshot>(() => initCoherence());
  const [autoIdx, setAutoIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<SpeedMode>(1);

  // Smooth rAF packet-flight state
  const [activeAnim, setActiveAnim] = useState<AnimSequence | null>(null);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [phaseProgress, setPhaseProgress] = useState(0);
  const pendingNextRef = useRef<CoherenceSnapshot | null>(null);
  const rafRef = useRef<number | null>(null);

  const script = SCENARIO_SCRIPTS[scenario].ops;

  const stopRaf = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  const resetAll = (newProto?: ProtocolMode, newScen?: CoherenceScenario) => {
    stopRaf();
    setPlaying(false);
    setActiveAnim(null);
    pendingNextRef.current = null;
    setPhaseIdx(0);
    setPhaseProgress(0);
    if (newProto) setProtocol(newProto);
    if (newScen) setScenario(newScen);
    setSnap(initCoherence());
    setAutoIdx(0);
  };

  const launchAnimatedOp = (
    coreIdx: number,
    op: "R" | "W",
    field: "A" | "B",
    proto: ProtocolMode,
    isRace = false,
  ) => {
    stopRaf();
    // Flush any pending previous snapshot cleanly before starting next
    const baseSnap = pendingNextRef.current ?? snap;
    if (pendingNextRef.current) {
      setSnap(pendingNextRef.current);
      pendingNextRef.current = null;
    }

    const { next, anim } = computeCoherenceTransition(baseSnap, coreIdx, op, field, proto, isRace);
    if (anim.phases.length === 0) {
      // Local hit or silent E->M: commit immediately with short pulse
      setSnap(next);
      setActiveAnim({ ...anim, phases: [] });
      return;
    }

    pendingNextRef.current = next;
    setActiveAnim(anim);
    setPhaseIdx(0);
    setPhaseProgress(0);

    const msPerPhase = Math.round(460 / speed);
    let curPhase = 0;
    let startTs = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTs;
      const t = Math.min(1, elapsed / msPerPhase);
      setPhaseIdx(curPhase);
      setPhaseProgress(t);

      if (t >= 1) {
        if (curPhase + 1 < anim.phases.length) {
          curPhase += 1;
          startTs = now;
          rafRef.current = requestAnimationFrame(tick);
        } else {
          // Animation complete -> commit architectural state
          setSnap(next);
          pendingNextRef.current = null;
          setActiveAnim(null);
          rafRef.current = null;
        }
      } else {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  // Auto-play driver: waits until activeAnim finishes before launching next step
  useEffect(() => {
    if (!playing) return;
    if (activeAnim && activeAnim.phases.length > 0) return;

    const timer = window.setTimeout(() => {
      if (autoIdx >= script.length) {
        setPlaying(false);
        return;
      }
      const item = script[autoIdx];
      launchAnimatedOp(item.core, item.op, item.field, protocol, scenario === "rfo_race" && autoIdx === 2);
      setAutoIdx((i) => i + 1);
    }, activeAnim ? Math.round(280 / speed) : Math.round(520 / speed));

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, autoIdx, activeAnim, protocol, scenario, speed]);

  useEffect(() => () => stopRaf(), []);

  const sharerMask = snap.cores.map((c) => (c.state === "I" ? "0" : "1")).join("");
  const swmrValid =
    snap.cores.filter((c) => c.state === "M" || c.state === "E").length <= 1 &&
    snap.cores.filter((c) => c.state === "O").length <= 1;

  const activeFlights = activeAnim && activeAnim.phases[phaseIdx] ? activeAnim.phases[phaseIdx] : [];
  const pocqLocked = Boolean(activeAnim?.pocqLockedDuringPhases);
  const activeEdge = activeAnim?.highlightEdge ?? snap.lastEdge;

  // Latency proportions for visual bar
  const totalBarCyc = Math.max(1, snap.localHitCycles + snap.stallCycles);
  const localPct = (snap.localHitCycles / totalBarCyc) * 100;
  const stallPct = (snap.stallCycles / totalBarCyc) * 100;

  return (
    <section id="lab-coherence" className="scroll-mt-24 my-10 rounded-lg border border-accent/40 bg-surface">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-border px-4 py-4">
        <div>
          <p className="font-mono text-[0.7rem] tracking-[0.16em] text-accent uppercase">
            Module 5 animated workbench — CHI virtual-channel flit &amp; MOESI/MESIF simulator
          </p>
          <h3 className="text-xl font-semibold text-fg">
            4-core {protocol} / HN-F snoop-filter &amp; false-sharing visualizer
          </h3>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            {SCENARIO_SCRIPTS[scenario].desc}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1">
            {(["MOESI", "MESI", "MESIF"] as ProtocolMode[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => resetAll(p, undefined)}
                className={`min-h-9 rounded border px-3 font-mono text-xs ${
                  protocol === p
                    ? "border-trace-bl bg-trace-bl/20 text-trace-bl font-semibold"
                    : "border-border bg-surface-2 text-fg"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
          <div className="flex gap-1 border-l border-border pl-2" role="group" aria-label="Playback speed">
            {([0.25, 0.5, 1, 2] as SpeedMode[]).map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSpeed(sp)}
                className={`min-h-9 whitespace-nowrap rounded border px-2 font-mono text-[0.7rem] tabular-nums ${
                  speed === sp ? "border-accent bg-accent/20 text-accent font-semibold" : "border-border bg-bg text-muted"
                }`}
              >
                {sp}×
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Scenario Selector */}
      <div className="flex flex-wrap gap-1.5 border-b border-border bg-bg/50 px-4 py-2.5">
        {(Object.keys(SCENARIO_SCRIPTS) as CoherenceScenario[]).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => resetAll(undefined, s)}
            className={`min-h-8 rounded border px-2.5 font-mono text-[0.72rem] ${
              scenario === s
                ? "border-accent bg-accent text-accent-fg font-medium"
                : "border-border bg-surface-2 text-muted hover:text-fg"
            }`}
          >
            {SCENARIO_SCRIPTS[s].label}
          </button>
        ))}
      </div>

      {/* Main Split Visualization Grid: Animated CHI Mesh + Live MOESI FSM & 64B Line */}
      <div className="grid gap-3 border-b border-border bg-bg/40 p-4 lg:grid-cols-12">
        {/* Left 7 cols: Live Animated CHI Mesh Topology */}
        <div className="rounded-md border border-border bg-bg p-3 lg:col-span-7">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">
              CHI 2D NoC Packet Flight (REQ · SNP · DAT · RSP)
            </span>
            <span className="font-mono text-[0.7rem] text-accent">
              {activeAnim && activeAnim.phases.length > 0
                ? `Phase ${phaseIdx + 1}/${activeAnim.phases.length}: VC:${activeFlights[0]?.vc ?? "—"}`
                : "Mesh Idle"}
            </span>
          </div>

          <svg viewBox="0 0 640 245" className="h-auto w-full" role="img" aria-label="Animated 4-core CHI coherence topology">
            {/* Static topology wires */}
            {[0, 1, 2, 3].map((idx) => {
              const p = NODE_POS[idx];
              const hn = NODE_POS.HN;
              const isFlitHere = activeFlights.some(
                (f) => (f.from === idx && f.to === "HN") || (f.from === "HN" && f.to === idx),
              );
              const flight = activeFlights.find(
                (f) => (f.from === idx && f.to === "HN") || (f.from === "HN" && f.to === idx),
              );
              return (
                <line
                  key={`wire-${idx}`}
                  x1={p.x}
                  y1={p.y}
                  x2={hn.x}
                  y2={hn.y}
                  stroke={isFlitHere && flight ? flight.color : "var(--color-border)"}
                  strokeWidth={isFlitHere ? 2.6 : 1.2}
                  strokeDasharray={flight?.vc === "SNP" ? "5 3" : undefined}
                />
              );
            })}

            {/* Peer-to-peer DCT dashed bus */}
            {[
              [0, 1],
              [2, 3],
              [0, 2],
              [1, 3],
              [0, 3],
              [1, 2],
            ].map(([a, b]) => {
              const dctFlight = activeFlights.find(
                (f) => (f.from === a && f.to === b) || (f.from === b && f.to === a),
              );
              if (!dctFlight) return null;
              return (
                <line
                  key={`dct-${a}-${b}`}
                  x1={NODE_POS[a].x}
                  y1={NODE_POS[a].y}
                  x2={NODE_POS[b].x}
                  y2={NODE_POS[b].y}
                  stroke={dctFlight.color}
                  strokeWidth="2.8"
                  strokeDasharray="6 3"
                />
              );
            })}

            {/* HN to SN-F DRAM wire */}
            <line
              x1={NODE_POS.HN.x}
              y1={NODE_POS.HN.y + 32}
              x2={NODE_POS.DRAM.x}
              y2={NODE_POS.DRAM.y - 16}
              stroke={
                activeFlights.some((f) => f.from === "DRAM" || f.to === "DRAM")
                  ? "var(--color-accent)"
                  : "var(--color-border)"
              }
              strokeWidth={activeFlights.some((f) => f.from === "DRAM" || f.to === "DRAM") ? 2.6 : 1.2}
            />

            {/* Central HN-F Home Node + POCQ */}
            <rect
              x="224"
              y="82"
              width="192"
              height="68"
              rx="6"
              fill="var(--color-surface)"
              stroke={pocqLocked ? "var(--color-bad)" : "var(--color-accent)"}
              strokeWidth={pocqLocked ? 2.2 : 1.5}
            />
            <text x="320" y="100" textAnchor="middle" fill="var(--color-accent)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              HN-F Dir + SF (0x4000)
            </text>
            <text x="320" y="117" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              {snap.hnState} {snap.hnOwner !== null ? `(Own=C${snap.hnOwner})` : ""}
            </text>
            <text
              x="320"
              y="134"
              textAnchor="middle"
              fill={pocqLocked ? "var(--color-bad)" : "var(--color-muted)"}
              fontSize="8"
              fontFamily="IBM Plex Mono, monospace"
            >
              {pocqLocked ? "POCQ LOCKED (Awaiting CompAck)" : `SF Mask: 0b${sharerMask} · ${snap.sfHit ? "SF HIT" : "SF MISS"}`}
            </text>

            {/* SN-F DRAM */}
            <rect x="228" y="192" width="184" height="40" rx="5" fill="var(--color-surface-2)" stroke="var(--color-border)" />
            <text x="320" y="209" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
              SN-F DDR5 DRAM (0x4000)
            </text>
            <text x="320" y="224" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">
              x={snap.memA}, y={snap.memB} {snap.hnState === "DIRTY_OWNER" ? "· STALE vs L1!" : "· CLEAN"}
            </text>

            {/* 4 RN-F Core Tiles */}
            {snap.cores.map((c, idx) => {
              const p = NODE_POS[idx];
              const w = 160;
              const h = 56;
              const bx = p.x - w / 2;
              const by = p.y - h / 2;
              const stroke =
                c.state === "M"
                  ? "var(--color-bad)"
                  : c.state === "O"
                    ? "var(--color-accent)"
                    : c.state === "E"
                      ? "var(--color-good)"
                      : c.state === "F"
                        ? "var(--color-trace-blb)"
                        : c.state === "S"
                          ? "var(--color-trace-bl)"
                          : "var(--color-border)";
              const isSnooped = activeFlights.some((f) => f.vc === "SNP" && f.to === idx);
              const isRequester = activeAnim?.targetCore === idx;
              return (
                <g key={`core-node-${idx}`}>
                  {(isSnooped || isRequester) && (
                    <rect
                      x={bx - 4}
                      y={by - 4}
                      width={w + 8}
                      height={h + 8}
                      rx="8"
                      fill="none"
                      stroke={isSnooped ? "var(--color-bad)" : "var(--color-trace-bl)"}
                      strokeWidth="1.8"
                      opacity="0.7"
                    />
                  )}
                  <rect x={bx} y={by} width={w} height={h} rx="5" fill="var(--color-surface-2)" stroke={stroke} strokeWidth="1.6" />
                  <text x={bx + 10} y={by + 18} fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace" fontWeight="bold">
                    RN-F {idx} [{c.state}]
                  </text>
                  <text x={bx + 10} y={by + 34} fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
                    {c.state === "I" ? "x=—   y=—" : `x=${c.valA}   y=${c.valB}`}
                  </text>
                  <text x={bx + 10} y={by + 48} fill={isSnooped ? "var(--color-bad)" : "var(--color-accent)"} fontSize="7.5" fontFamily="IBM Plex Mono, monospace">
                    {isSnooped ? "SNOOP PROBE!" : c.lastOp ?? "Idle"}
                  </text>
                </g>
              );
            })}

            {/* Moving Animated CHI Flit Capsules */}
            {activeFlights.map((f, fIdx) => {
              const p1 = NODE_POS[f.from];
              const p2 = NODE_POS[f.to];
              const cx = p1.x + (p2.x - p1.x) * phaseProgress;
              const cy = p1.y + (p2.y - p1.y) * phaseProgress;
              return (
                <g key={`flit-${fIdx}`}>
                  <circle cx={cx} cy={cy} r="13" fill={f.color} opacity="0.22" />
                  <circle cx={cx} cy={cy} r="5.5" fill={f.color} stroke="var(--color-bg)" strokeWidth="1.5" />
                  <rect
                    x={cx - 48}
                    y={cy - 24}
                    width="96"
                    height="15"
                    rx="3"
                    fill="var(--color-bg)"
                    stroke={f.color}
                    strokeWidth="1"
                  />
                  <text x={cx} y={cy - 13.5} textAnchor="middle" fill={f.color} fontSize="7.8" fontFamily="IBM Plex Mono, monospace" fontWeight="bold">
                    {f.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right 5 cols: Live State Graph + 64B Line Byte-Slice + Cycle Breakdown */}
        <div className="flex flex-col gap-3 lg:col-span-5">
          {/* Live MOESI / MESIF State Highlight */}
          <div className="rounded-md border border-border bg-bg p-3">
            <div className="mb-1 flex items-center justify-between">
              <span className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">
                Active {protocol} State Transition
              </span>
              <span className="font-mono text-xs text-accent font-semibold">{activeEdge}</span>
            </div>
            <svg viewBox="0 0 360 105" className="h-auto w-full" role="img" aria-label="Live MOESI state transition highlight">
              {/* Edges */}
              <line x1="56" y1="48" x2="124" y2="26" stroke={activeEdge === "I→E" ? "var(--color-good)" : "var(--color-border)"} strokeWidth={activeEdge === "I→E" ? 2.5 : 1.2} />
              <line x1="56" y1="58" x2="124" y2="80" stroke={activeEdge === "I→S" || activeEdge === "I→F" ? "var(--color-trace-bl)" : "var(--color-border)"} strokeWidth={activeEdge === "I→S" || activeEdge === "I→F" ? 2.5 : 1.2} />
              <line x1="168" y1="24" x2="258" y2="24" stroke={activeEdge === "E→M" ? "var(--color-good)" : "var(--color-border)"} strokeWidth={activeEdge === "E→M" ? 2.8 : 1.2} />
              <line x1="168" y1="74" x2="258" y2="30" stroke={activeEdge === "S→M" ? "var(--color-bad)" : "var(--color-border)"} strokeWidth={activeEdge === "S→M" ? 2.6 : 1.2} strokeDasharray="3 2" />
              <line x1="280" y1="42" x2="280" y2="66" stroke={activeEdge.includes("O") ? "var(--color-accent)" : "var(--color-border)"} strokeWidth={activeEdge.includes("O") ? 2.4 : 1.2} />
              <line x1="56" y1="40" x2="258" y2="20" stroke={activeEdge === "I→M" ? "var(--color-bad)" : "var(--color-border)"} strokeWidth={activeEdge === "I→M" ? 2.2 : 0.9} strokeDasharray="2 2" />

              {[
                { id: "I", x: 20, y: 36, col: "var(--color-muted)" },
                { id: "E", x: 124, y: 10, col: "var(--color-good)" },
                { id: protocol === "MESIF" ? "S/F" : "S", x: 124, y: 66, col: "var(--color-trace-bl)" },
                { id: "M", x: 258, y: 10, col: "var(--color-bad)" },
                { id: protocol === "MOESI" ? "O" : "WB", x: 258, y: 66, col: "var(--color-accent)" },
              ].map((st) => {
                const isLit = activeEdge.includes(st.id.replace("/F", ""));
                return (
                  <g key={st.id}>
                    <rect
                      x={st.x}
                      y={st.y}
                      width="44"
                      height="28"
                      rx="5"
                      fill={isLit ? st.col : "var(--color-surface-2)"}
                      opacity={isLit ? 0.25 : 1}
                      stroke={st.col}
                      strokeWidth={isLit ? 2 : 1}
                    />
                    <text x={st.x + 22} y={st.y + 18} textAnchor="middle" fill={isLit ? st.col : "var(--color-fg)"} fontSize="10" fontFamily="IBM Plex Mono, monospace" fontWeight="bold">
                      {st.id}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* 64-Byte Line Anatomy (Why False Sharing Happens!) */}
          <div className="rounded-md border border-border bg-bg p-3">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">
                64 B Coherence Atom (PA 0x4000..0x403F)
              </span>
              <span className="font-mono text-[0.68rem] text-bad">
                {scenario === "false_sharing" ? "x & y share 1 line!" : "Single shared block"}
              </span>
            </div>
            <div className="grid grid-cols-8 gap-1">
              {[0, 1, 2, 3, 4, 5, 6, 7].map((dw) => {
                const isSlot0 = dw === 0;
                return (
                  <div
                    key={dw}
                    className={`rounded border px-1 py-1.5 text-center font-mono text-[0.65rem] ${
                      isSlot0
                        ? snap.lastModifiedField === "A"
                          ? "border-accent bg-accent/20 text-accent font-bold"
                          : snap.lastModifiedField === "B"
                            ? "border-trace-bl bg-trace-bl/20 text-trace-bl font-bold"
                            : "border-accent/60 bg-surface-2 text-fg"
                        : "border-border bg-surface-2/40 text-muted"
                    }`}
                  >
                    <div>+0x{(dw * 8).toString(16).padStart(2, "0")}</div>
                    <div className="text-[0.6rem]">
                      {isSlot0 ? (scenario === "false_sharing" ? "x | y" : "x") : "pad"}
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="mt-1.5 font-mono text-[0.68rem] text-muted">
              {scenario === "false_sharing"
                ? "Because x (+0x00) & y (+0x04) sit in DW0 of one 64 B line, SWMR invalidates ALL 64 bytes on every write! Fix: alignas(64) puts y at 0x4040."
                : "Entire 64 B block transitions atomically between M / O / E / S / I across cores."}
            </p>
          </div>

          {/* Local Hit vs. Coherence Stall Latency Split Bar */}
          <div className="rounded-md border border-border bg-bg p-3">
            <div className="mb-1 flex items-center justify-between font-mono text-[0.68rem]">
              <span className="text-muted uppercase">Cycle Breakdown ({snap.totalCycles} cyc total)</span>
              <span>
                <span className="text-good">{snap.localHitCycles} Hit</span> ·{" "}
                <span className="text-bad">{snap.stallCycles} Stall</span>
              </span>
            </div>
            <div className="flex h-3 w-full overflow-hidden rounded bg-surface-2">
              <div style={{ width: `${localPct}%` }} className="bg-good transition-all duration-300" />
              <div style={{ width: `${stallPct}%` }} className="bg-bad transition-all duration-300" />
            </div>
          </div>
        </div>
      </div>

      {/* 4 Core Interactive Control Cards */}
      <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        {snap.cores.map((c, idx) => {
          const targetField = scenario === "false_sharing" && idx % 2 === 1 ? "B" : "A";
          return (
            <div key={idx} className="rounded-md border border-border bg-bg p-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm font-semibold text-fg">Core {idx} L1D</span>
                <span className={`rounded border px-2 py-0.5 font-mono text-xs font-bold ${STATE_TONE[c.state]}`}>
                  {c.state}
                </span>
              </div>
              {c.transient && (
                <p className="mt-1 rounded bg-bad/15 px-1.5 py-0.5 font-mono text-[0.68rem] text-bad">
                  {c.transient}
                </p>
              )}
              <p className="mt-2 font-mono text-xs text-muted">
                +0x00 (x): <span className="text-fg">{c.state === "I" ? "—" : c.valA}</span>
              </p>
              <p className="font-mono text-xs text-muted">
                +0x04 (y): <span className="text-fg">{c.state === "I" ? "—" : c.valB}</span>
              </p>
              <div className="mt-3 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    launchAnimatedOp(idx, "R", targetField, protocol);
                  }}
                  className="min-h-9 rounded border border-border bg-surface-2 font-mono text-xs text-fg hover:border-trace-bl"
                >
                  Read {targetField === "A" ? "x" : "y"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    launchAnimatedOp(idx, "W", targetField, protocol);
                  }}
                  className="min-h-9 rounded border border-border bg-surface-2 font-mono text-xs text-fg hover:border-accent"
                >
                  Write {targetField === "A" ? "x" : "y"}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mx-4 mb-3 rounded-md border border-border bg-bg px-3 py-2 font-mono text-xs">
        <span className="text-accent">CHI VIRTUAL CHANNELS: </span>
        <span className="text-fg">{snap.flit}</span>
      </div>

      <div className="grid gap-3 px-4 pb-2 sm:grid-cols-2 lg:grid-cols-5">
        {[
          ["SWMR INVARIANT", swmrValid ? "VALID" : "VIOLATED"],
          ["INVALIDATIONS", `${snap.invalidations}`],
          ["LINE PING-PONGS", `${snap.pingPongs}`],
          ["DRAM WRITEBACKS", `${snap.dramWritebacks}`],
          ["NOC HOPS / CYC", `${snap.totalHops}h · ${snap.totalCycles}c`],
        ].map(([k, v]) => (
          <div key={k} className="rounded-md border border-border bg-bg px-3 py-2">
            <p className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">{k}</p>
            <p className="font-mono text-sm text-fg">{v}</p>
          </div>
        ))}
      </div>

      <p className="px-4 py-2 text-sm leading-relaxed text-fg">{snap.note}</p>

      {snap.trace.length > 0 && (
        <div className="mx-4 mb-3 max-h-40 overflow-y-auto rounded-md border border-border bg-bg p-2.5">
          <p className="mb-1.5 font-mono text-[0.68rem] tracking-[0.12em] text-muted uppercase">
            Coherence Transaction Trace (Newest First)
          </p>
          <div className="space-y-1 font-mono text-[0.72rem]">
            {snap.trace.map((t) => (
              <div key={t.step} className="flex flex-wrap justify-between gap-2 border-t border-border/50 pt-1 text-muted">
                <span className="text-accent">#{t.step} {t.actor}</span>
                <span className="text-fg">{t.transition}</span>
                <span>{t.flits}</span>
                <span>{t.hops}h · {t.cycles} cyc · {t.dramBytes}B DRAM</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-t border-border px-4 py-4">
        <button
          type="button"
          className="min-h-11 rounded-md border border-border bg-surface-2 px-4 text-sm text-fg"
          onClick={() => resetAll()}
        >
          Reset
        </button>
        <button
          type="button"
          className="min-h-11 rounded-md border border-border bg-surface-2 px-4 text-sm text-fg"
          onClick={() => {
            setPlaying(false);
            if (autoIdx < script.length) {
              const item = script[autoIdx];
              launchAnimatedOp(item.core, item.op, item.field, protocol, scenario === "rfo_race" && autoIdx === 2);
              setAutoIdx((i) => i + 1);
            }
          }}
        >
          Step Forward ({autoIdx}/{script.length})
        </button>
        <button
          type="button"
          className="min-h-11 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg"
          onClick={() => {
            if (autoIdx >= script.length) {
              resetAll();
              window.setTimeout(() => setPlaying(true), 20);
              return;
            }
            setPlaying((p) => !p);
          }}
        >
          {playing ? "Pause" : `Auto-Play (${SCENARIO_SCRIPTS[scenario].label})`}
        </button>
      </div>
    </section>
  );
}
