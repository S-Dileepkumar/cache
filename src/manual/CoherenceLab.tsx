import { useEffect, useState } from "react";

type ProtocolMode = "MOESI" | "MESI" | "MESIF";
type MoesiState = "M" | "O" | "E" | "S" | "F" | "I";
type CoherenceScenario = "false_sharing" | "shared" | "broadcast" | "rfo_race";

interface CoreCache {
  state: MoesiState;
  transient: string | null;
  valA: number; // offset +0x00 (counter_x)
  valB: number; // offset +0x04 (counter_y)
}

interface TraceEntry {
  step: number;
  actor: string;
  transition: string;
  flits: string;
  hops: number;
  dramBytes: number;
}

interface ActiveLinks {
  reqCore: number | null;
  snpCores: number[];
  datFrom: number | "HN" | "DRAM" | null;
  datTo: number | null;
  vc: "REQ" | "SNP" | "DAT" | "IDLE";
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
  note: string;
  links: ActiveLinks;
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
    flit: "IDLE — Line 0x4000 clean in SN-F DRAM; Snoop Filter empty (0 sharers)",
    pingPongs: 0,
    invalidations: 0,
    dramWritebacks: 0,
    totalHops: 0,
    note: "Select a coherence protocol (MOESI / MESI / MESIF) and workload scenario, then step through or click any Core Read / Write.",
    links: { reqCore: null, snpCores: [], datFrom: null, datTo: null, vc: "IDLE" },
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

function applyCoherenceOp(
  prev: CoherenceSnapshot,
  coreIdx: number,
  op: "R" | "W",
  field: "A" | "B",
  protocol: ProtocolMode,
): CoherenceSnapshot {
  const cores = prev.cores.map((c) => ({ ...c, transient: null })) as [
    CoreCache,
    CoreCache,
    CoreCache,
    CoreCache,
  ];
  let { memA, memB, pingPongs, invalidations, dramWritebacks, totalHops } = prev;
  const me = cores[coreIdx];
  const oldState = me.state;
  const step = prev.step + 1;
  const fieldLabel = field === "A" ? "x (+0x00)" : "y (+0x04)";

  if (op === "R") {
    if (me.state !== "I") {
      const flit = `C${coreIdx} L1D READ HIT (${me.state}) — 0 NoC flits`;
      return {
        ...prev,
        step,
        cores,
        flit,
        note: `Core ${coreIdx} reads ${fieldLabel} locally in state ${me.state}. Snoop Filter untouched.`,
        links: { reqCore: null, snpCores: [], datFrom: null, datTo: null, vc: "IDLE" },
        trace: [
          {
            step,
            actor: `C${coreIdx} Read ${field === "A" ? "x" : "y"}`,
            transition: `${oldState} → ${me.state}`,
            flits: "Local Hit (0 flits)",
            hops: 0,
            dramBytes: 0,
          },
          ...prev.trace.slice(0, 9),
        ],
      };
    }

    // Read Miss: consult HN-F Snoop Filter
    const ownerIdx = cores.findIndex(
      (c, i) => i !== coreIdx && (c.state === "M" || c.state === "O" || c.state === "E" || c.state === "F"),
    );

    if (ownerIdx !== -1) {
      const owner = cores[ownerIdx];
      const wasDirty = owner.state === "M" || owner.state === "O";
      let flit = "";
      let note = "";
      let hops = 3; // CHI DCT 3-leg: Req->HN, HN->Owner, Owner->Req
      let dramBytes = 0;

      if (wasDirty) {
        if (protocol === "MOESI") {
          owner.state = "O";
          me.state = "S";
          flit = `REQ:ReadShared(C${coreIdx}→HN) → SNP:SnpSharedFwd(HN→C${ownerIdx}) → DAT:CompData_S(C${ownerIdx}→C${coreIdx}) [C${ownerIdx}: M→O]`;
          note = `MOESI dirty sharing: Core ${ownerIdx} downgrades M → O and forwards dirty line cache-to-cache (DCT) to Core ${coreIdx} (S). Zero DRAM writeback!`;
        } else {
          // MESI or MESIF cannot share dirty lines in O; must write back to HN-F/DRAM first
          memA = owner.valA;
          memB = owner.valB;
          owner.state = protocol === "MESIF" ? "F" : "S";
          me.state = "S";
          dramWritebacks += 1;
          dramBytes = 64;
          hops = 4;
          flit = `REQ:ReadShared → SNP:SnpShared(C${ownerIdx}) → CopyBackWrData(64B→SN-F) → CompData_S(→C${coreIdx})`;
          note = `${protocol} lacks Owned (O) state! Core ${ownerIdx} must flush dirty 64 B line to memory/L3 before sharing (${owner.state} + S), costing +1 64 B writeback.`;
        }
      } else if (owner.state === "E") {
        owner.state = protocol === "MESIF" ? "F" : "S";
        me.state = "S";
        flit = `REQ:ReadShared(C${coreIdx}→HN) → SNP:SnpSharedFwd(HN→C${ownerIdx}) → DAT:CompData_S(C${ownerIdx}→C${coreIdx})`;
        note = `Core ${ownerIdx} downgrades E → ${owner.state} and sends clean line cache-to-cache via CHI DCT to Core ${coreIdx} (S).`;
      } else {
        // owner.state === "F" (MESIF clean forwarder)
        owner.state = "S";
        me.state = "F"; // Newest sharer often inherits Forward token (or stays F on owner)
        flit = `REQ:ReadShared(C${coreIdx}→HN) → SNP:SnpSharedFwd(HN→C${ownerIdx} [F]) → DAT:CompData_S(→C${coreIdx} inherits F)`;
        note = `MESIF Forwarder optimization: Only designated Forwarder C${ownerIdx} replies (ignoring other S peers), transferring F token to C${coreIdx}.`;
      }

      me.valA = owner.valA;
      me.valB = owner.valB;
      totalHops += hops;
      const { hnState, hnOwner } = deriveHnState(cores);

      return {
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
        note,
        links: { reqCore: coreIdx, snpCores: [ownerIdx], datFrom: ownerIdx, datTo: coreIdx, vc: "DAT" },
        trace: [
          {
            step,
            actor: `C${coreIdx} Read ${field === "A" ? "x" : "y"}`,
            transition: `I → ${me.state} (C${ownerIdx}→${owner.state})`,
            flits: wasDirty && protocol !== "MOESI" ? "ReadShared + CopyBack64B" : "ReadShared + DCT",
            hops,
            dramBytes,
          },
          ...prev.trace.slice(0, 9),
        ],
      };
    }

    const sharerIdx = cores.findIndex((c, i) => i !== coreIdx && c.state === "S");
    if (sharerIdx !== -1) {
      me.state = protocol === "MESIF" ? "F" : "S";
      me.valA = cores[sharerIdx].valA;
      me.valB = cores[sharerIdx].valB;
      totalHops += 3;
      const { hnState, hnOwner } = deriveHnState(cores);
      const flit = `REQ:ReadShared(C${coreIdx}→HN) → SNP:SnpSharedFwd(HN→C${sharerIdx}) → DAT:CompData_S(C${sharerIdx}→C${coreIdx})`;
      return {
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
        note: `Snoop Filter targets sharer C${sharerIdx} directly without waking uncached cores.`,
        links: { reqCore: coreIdx, snpCores: [sharerIdx], datFrom: sharerIdx, datTo: coreIdx, vc: "DAT" },
        trace: [
          {
            step,
            actor: `C${coreIdx} Read ${field === "A" ? "x" : "y"}`,
            transition: `I → ${me.state}`,
            flits: `ReadShared → Snp(C${sharerIdx})`,
            hops: 3,
            dramBytes: 0,
          },
          ...prev.trace.slice(0, 9),
        ],
      };
    }

    // 0 sharers in Snoop Filter -> fetch from SN-F DRAM -> grant E
    me.state = "E";
    me.valA = memA;
    me.valB = memB;
    totalHops += 4;
    const { hnState, hnOwner } = deriveHnState(cores);
    const flit = `REQ:ReadShared(C${coreIdx}→HN) → SF Miss (0 snoops!) → SN-F DRAM 64B → CompData_E(→C${coreIdx})`;
    return {
      step,
      cores,
      memA,
      memB,
      hnState,
      hnOwner,
      sfHit: false,
      flit,
      pingPongs,
      invalidations,
      dramWritebacks,
      totalHops,
      note: `Zero peer sharers in HN-F Snoop Filter! Zero peer snoops sent; DRAM supplies 64 B and HN-F grants Exclusive (E) to Core ${coreIdx}.`,
      links: { reqCore: coreIdx, snpCores: [], datFrom: "DRAM", datTo: coreIdx, vc: "DAT" },
      trace: [
        {
          step,
          actor: `C${coreIdx} Read ${field === "A" ? "x" : "y"}`,
          transition: "I → E",
          flits: "SF Miss → DRAM → CompData_E",
          hops: 4,
          dramBytes: 64,
        },
        ...prev.trace.slice(0, 9),
      ],
    };
  }

  // Write operation
  if (me.state === "M") {
    if (field === "A") me.valA += 1;
    else me.valB += 1;
    return {
      ...prev,
      step,
      cores,
      flit: `C${coreIdx} L1D WRITE HIT (M) — 0 NoC flits`,
      note: `Core ${coreIdx} already holds unique Modified ownership. Writes ${fieldLabel} locally in 1 cycle.`,
      links: { reqCore: null, snpCores: [], datFrom: null, datTo: null, vc: "IDLE" },
      trace: [
        {
          step,
          actor: `C${coreIdx} Write ${field === "A" ? "x" : "y"}`,
          transition: "M → M",
          flits: "Local Hit (0 flits)",
          hops: 0,
          dramBytes: 0,
        },
        ...prev.trace.slice(0, 9),
      ],
    };
  }

  if (me.state === "E") {
    me.state = "M";
    if (field === "A") me.valA += 1;
    else me.valB += 1;
    const { hnState, hnOwner } = deriveHnState(cores);
    return {
      ...prev,
      step,
      cores,
      hnState,
      hnOwner,
      flit: `C${coreIdx} SILENT UPGRADE (E → M) — 0 coherence flits`,
      note: `Exclusive (E) guarantees zero peer copies exist globally. Core ${coreIdx} silently transitions E → M without contacting HN-F.`,
      links: { reqCore: null, snpCores: [], datFrom: null, datTo: null, vc: "IDLE" },
      trace: [
        {
          step,
          actor: `C${coreIdx} Write ${field === "A" ? "x" : "y"}`,
          transition: "E → M (Silent)",
          flits: "0 flits (Silent E→M)",
          hops: 0,
          dramBytes: 0,
        },
        ...prev.trace.slice(0, 9),
      ],
    };
  }

  // Write miss or upgrade from S/O/F -> ReadUnique / CleanUnique (RFO)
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
      snpTargets.push(i);
    }
  });

  const isUpgradeOnly = oldState === "S" || oldState === "O" || oldState === "F";
  me.state = "M";
  me.valA = latestA + (field === "A" ? 1 : 0);
  me.valB = latestB + (field === "B" ? 1 : 0);
  if (hadOtherOwner) pingPongs += 1;
  invalidations += snpTargets.length;
  const hops = snpTargets.length > 0 ? 3 : 4;
  totalHops += hops;
  const dramBytes = !isUpgradeOnly && dataSource === "DRAM" ? 64 : 0;
  const { hnState, hnOwner } = deriveHnState(cores);

  const cmd = isUpgradeOnly ? "CleanUnique" : "ReadUnique(RFO)";
  const snpStr =
    snpTargets.length > 0
      ? `SNP:SnpUnique(→C${snpTargets.join(",C")})`
      : "SF Miss (0 snoops)";
  const flit = `REQ:${cmd}(C${coreIdx}→HN) → ${snpStr} → CompData_UC + CompAck`;

  return {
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
    note:
      snpTargets.length > 0
        ? `Core ${coreIdx} issues ${cmd} for ${fieldLabel}. HN-F sends ${snpTargets.length} targeted invalidation(s) to satisfy SWMR before granting M${hadOtherOwner ? " (Cache-line Ping-Pong!)" : ""}.`
        : `Core ${coreIdx} fetches 64 B from DRAM directly into Modified (M) via ReadUnique.`,
    links: {
      reqCore: coreIdx,
      snpCores: snpTargets,
      datFrom: isUpgradeOnly ? "HN" : dataSource,
      datTo: coreIdx,
      vc: snpTargets.length > 0 ? "SNP" : "DAT",
    },
    trace: [
      {
        step,
        actor: `C${coreIdx} Write ${field === "A" ? "x" : "y"}`,
        transition: `${oldState} → M`,
        flits: `${cmd} (${snpTargets.length} inv)`,
        hops,
        dramBytes,
      },
      ...prev.trace.slice(0, 9),
    ],
  };
}

const SCENARIO_SCRIPTS: Record<
  CoherenceScenario,
  { label: string; desc: string; ops: Array<{ core: number; op: "R" | "W"; field: "A" | "B"; transientNote?: string }> }
> = {
  false_sharing: {
    label: "False Sharing (x vs y)",
    desc: "C0 writes x (+0x00) while C1 writes y (+0x04) on the same 64 B line — triggering continuous M↔I RFO ping-ponging.",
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
    desc: "C0 initializes x (I→E→M), then C1 & C2 read x (watch MOESI M→O dirty sharing vs MESI writeback!), then C1 updates x.",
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
    desc: "All 4 cores read read-mostly line x. Watch E→F/S and MESIF single-forwarder selection vs MOESI.",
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
    desc: "C0 and C1 both hold Shared (S) and issue CleanUnique simultaneously. Watch HN-F serialize C1 first, forcing C0's transient SM^A → IM^A downgrade!",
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

  const script = SCENARIO_SCRIPTS[scenario].ops;

  const stepScript = (idx: number, proto: ProtocolMode, scen: CoherenceScenario) => {
    const item = SCENARIO_SCRIPTS[scen].ops[idx];
    if (!item) return;
    setSnap((prev) => {
      const next = applyCoherenceOp(prev, item.core, item.op, item.field, proto);
      if (scen === "rfo_race" && idx === 2) {
        // Highlight transient SM^A -> IM^A race on Core 0
        next.cores[0].transient = "SM^A → IM^A (Lost HN race!)";
        next.note =
          "Serialization Race: C0 & C1 both issued CleanUnique from S (entering SM^A). HN-F serialized C1 first! C0 received SnpUnique while in SM^A, forcing downgrade SM^A → IM^A before C0 retries its RFO.";
      }
      return next;
    });
  };

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setAutoIdx((idx) => {
        if (idx >= script.length) {
          setPlaying(false);
          return idx;
        }
        stepScript(idx, protocol, scenario);
        return idx + 1;
      });
    }, 900);
    return () => window.clearInterval(id);
  }, [playing, protocol, scenario, script.length]);

  const sharerMask = snap.cores.map((c) => (c.state === "I" ? "0" : "1")).join("");
  const swmrValid =
    snap.cores.filter((c) => c.state === "M" || c.state === "E").length <= 1 &&
    snap.cores.filter((c) => c.state === "O").length <= 1;

  const coreCoords = [
    { x: 95, y: 38 },
    { x: 545, y: 38 },
    { x: 95, y: 174 },
    { x: 545, y: 174 },
  ];

  return (
    <section id="lab-coherence" className="scroll-mt-24 my-10 rounded-lg border border-accent/40 bg-surface">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-border px-4 py-4">
        <div>
          <p className="font-mono text-[0.7rem] tracking-[0.16em] text-accent uppercase">
            Module 5 interactive lab — multi-protocol CHI / directory coherence animator
          </p>
          <h3 className="text-xl font-semibold text-fg">
            4-core {protocol} / HN-F snoop-filter &amp; false-sharing workbench
          </h3>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            {SCENARIO_SCRIPTS[scenario].desc}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(["MOESI", "MESI", "MESIF"] as ProtocolMode[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => {
                setPlaying(false);
                setProtocol(p);
                setSnap(initCoherence());
                setAutoIdx(0);
              }}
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
      </header>

      <div className="flex flex-wrap gap-1.5 border-b border-border bg-bg/50 px-4 py-2.5">
        {(Object.keys(SCENARIO_SCRIPTS) as CoherenceScenario[]).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              setPlaying(false);
              setScenario(s);
              setSnap(initCoherence());
              setAutoIdx(0);
            }}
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

      {/* Live CHI NoC SVG Schematic */}
      <div className="border-b border-border bg-bg/40 px-4 py-3">
        <svg viewBox="0 0 640 214" className="h-auto w-full" role="img" aria-label="4-core CHI directory topology">
          {/* Links from each core to center HN-F (320, 106) */}
          {coreCoords.map((pos, idx) => {
            const isReq = snap.links.reqCore === idx;
            const isSnp = snap.links.snpCores.includes(idx);
            const isDat = snap.links.datTo === idx || snap.links.datFrom === idx;
            const stroke = isSnp
              ? "var(--color-bad)"
              : isDat
                ? "var(--color-good)"
                : isReq
                  ? "var(--color-trace-bl)"
                  : "var(--color-border)";
            const width = isReq || isSnp || isDat ? 2.4 : 1.2;
            return (
              <g key={`link-${idx}`}>
                <line
                  x1={pos.x}
                  y1={pos.y}
                  x2={320}
                  y2={106}
                  stroke={stroke}
                  strokeWidth={width}
                  strokeDasharray={isSnp ? "4 3" : undefined}
                />
              </g>
            );
          })}

          {/* Direct Cache Transfer (DCT) link if peer-to-peer */}
          {typeof snap.links.datFrom === "number" && snap.links.datTo !== null && (
            <line
              x1={coreCoords[snap.links.datFrom].x}
              y1={coreCoords[snap.links.datFrom].y}
              x2={coreCoords[snap.links.datTo].x}
              y2={coreCoords[snap.links.datTo].y}
              stroke="var(--color-good)"
              strokeWidth="2.4"
              strokeDasharray="6 3"
            />
          )}

          {/* SN-F DRAM link */}
          <line
            x1={320}
            y1={134}
            x2={320}
            y2={172}
            stroke={snap.links.datFrom === "DRAM" || snap.dramWritebacks > 0 ? "var(--color-accent)" : "var(--color-border)"}
            strokeWidth={snap.links.datFrom === "DRAM" ? 2.4 : 1.2}
          />

          {/* HN-F Home Node + Snoop Filter */}
          <rect
            x="228"
            y="74"
            width="184"
            height="62"
            rx="6"
            fill="var(--color-surface)"
            stroke="var(--color-accent)"
            strokeWidth="1.6"
          />
          <text x="320" y="93" textAnchor="middle" fill="var(--color-accent)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
            HN-F Dir + SF (0x4000)
          </text>
          <text x="320" y="110" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
            {snap.hnState} {snap.hnOwner !== null ? `(Own=C${snap.hnOwner})` : ""}
          </text>
          <text x="320" y="125" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">
            SF Mask: 0b{sharerMask} · {snap.sfHit ? "SF HIT" : "SF MISS"}
          </text>

          {/* SN-F DRAM */}
          <rect x="236" y="170" width="168" height="36" rx="4" fill="var(--color-surface-2)" stroke="var(--color-border)" />
          <text x="320" y="186" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
            SN-F DRAM (0x4000)
          </text>
          <text x="320" y="199" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">
            x={snap.memA}, y={snap.memB} {snap.hnState === "DIRTY_OWNER" ? "(STALE vs L1!)" : "(CLEAN)"}
          </text>

          {/* 4 RN-F Cores */}
          {snap.cores.map((c, idx) => {
            const pos = coreCoords[idx];
            const boxX = pos.x - 76;
            const boxY = pos.y - 24;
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
            return (
              <g key={`node-${idx}`}>
                <rect x={boxX} y={boxY} width="152" height="48" rx="5" fill="var(--color-surface-2)" stroke={stroke} strokeWidth="1.5" />
                <text x={pos.x - 66} y={boxY + 18} fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
                  RN-F {idx} [{c.state}]
                </text>
                <text x={pos.x - 66} y={boxY + 35} fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
                  {c.state === "I" ? "x=—  y=—" : `x=${c.valA}  y=${c.valB}`}
                </text>
              </g>
            );
          })}
        </svg>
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
                    setSnap((prev) => applyCoherenceOp(prev, idx, "R", targetField, protocol));
                  }}
                  className="min-h-9 rounded border border-border bg-surface-2 font-mono text-xs text-fg hover:border-trace-bl"
                >
                  Read {targetField === "A" ? "x" : "y"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setSnap((prev) => applyCoherenceOp(prev, idx, "W", targetField, protocol));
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
          ["NOC HOPS", `${snap.totalHops}`],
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
                <span>{t.hops} hops · {t.dramBytes}B DRAM</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-t border-border px-4 py-4">
        <button
          type="button"
          className="min-h-11 rounded-md border border-border bg-surface-2 px-4 text-sm text-fg"
          onClick={() => {
            setPlaying(false);
            setSnap(initCoherence());
            setAutoIdx(0);
          }}
        >
          Reset
        </button>
        <button
          type="button"
          className="min-h-11 rounded-md border border-border bg-surface-2 px-4 text-sm text-fg"
          onClick={() => {
            setPlaying(false);
            if (autoIdx < script.length) {
              stepScript(autoIdx, protocol, scenario);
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
              setSnap(initCoherence());
              setAutoIdx(0);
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
