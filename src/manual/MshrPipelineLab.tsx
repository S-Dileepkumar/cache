import { useEffect, useState } from "react";

interface MshrEntry {
  id: number;
  valid: boolean;
  lineAddr: string;
  primaryRob: string;
  coalesced: string[];
  remainingCycles: number;
}

interface SbEntry {
  id: number;
  addr: string;
  byteMask: string;
  data: string;
  committed: boolean;
}

interface CycleFrame {
  cycle: number;
  event: string;
  pipeOp: string;
  l1Status: string;
  sbHit: boolean;
  mshrs: MshrEntry[];
  sb: SbEntry[];
  completed: string[];
}

const FRAMES: CycleFrame[] = [
  {
    cycle: 0,
    event: "Idle pipeline. Store Buffer holds one uncommitted store (ROB#11: ST 0x2000 [0xFF] = 0xCAFE_BABE).",
    pipeOp: "—",
    l1Status: "IDLE",
    sbHit: false,
    mshrs: [
      { id: 0, valid: false, lineAddr: "—", primaryRob: "—", coalesced: [], remainingCycles: 0 },
      { id: 1, valid: false, lineAddr: "—", primaryRob: "—", coalesced: [], remainingCycles: 0 },
    ],
    sb: [{ id: 0, addr: "0x2000", byteMask: "1111_0000", data: "0xCAFE_BABE", committed: false }],
    completed: [],
  },
  {
    cycle: 1,
    event: "ROB#12 issues LD 0x1000 (Line 0x1000). L1D tag compare misses → allocates MSHR #0 (Primary Miss, 4-cycle L2 latency).",
    pipeOp: "ROB#12 LD 0x1000",
    l1Status: "MISS → MSHR#0 ALLOC",
    sbHit: false,
    mshrs: [
      { id: 0, valid: true, lineAddr: "0x1000", primaryRob: "ROB#12 (+0x00)", coalesced: [], remainingCycles: 4 },
      { id: 1, valid: false, lineAddr: "—", primaryRob: "—", coalesced: [], remainingCycles: 0 },
    ],
    sb: [{ id: 0, addr: "0x2000", byteMask: "1111_0000", data: "0xCAFE_BABE", committed: false }],
    completed: [],
  },
  {
    cycle: 2,
    event: "Hit-Under-Miss! While MSHR#0 waits on L2, ROB#13 issues LD 0x3040. Non-blocking L1D tag array hits → completes immediately!",
    pipeOp: "ROB#13 LD 0x3040",
    l1Status: "HIT UNDER MISS",
    sbHit: false,
    mshrs: [
      { id: 0, valid: true, lineAddr: "0x1000", primaryRob: "ROB#12 (+0x00)", coalesced: [], remainingCycles: 3 },
      { id: 1, valid: false, lineAddr: "—", primaryRob: "—", coalesced: [], remainingCycles: 0 },
    ],
    sb: [{ id: 0, addr: "0x2000", byteMask: "1111_0000", data: "0xCAFE_BABE", committed: false }],
    completed: ["ROB#13 (L1 Hit)"],
  },
  {
    cycle: 3,
    event: "Secondary Miss Coalescing! ROB#14 issues LD 0x1018 (same 64 B line 0x1000). MSHR CAM matches MSHR#0 — merges as sub-entry without issuing a duplicate L2 request!",
    pipeOp: "ROB#14 LD 0x1018",
    l1Status: "COALESCED → MSHR#0",
    sbHit: false,
    mshrs: [
      { id: 0, valid: true, lineAddr: "0x1000", primaryRob: "ROB#12 (+0x00)", coalesced: ["ROB#14 (+0x18)"], remainingCycles: 2 },
      { id: 1, valid: false, lineAddr: "—", primaryRob: "—", coalesced: [], remainingCycles: 0 },
    ],
    sb: [{ id: 0, addr: "0x2000", byteMask: "1111_0000", data: "0xCAFE_BABE", committed: false }],
    completed: ["ROB#13 (L1 Hit)"],
  },
  {
    cycle: 4,
    event: "Store-to-Load Forwarding! ROB#15 issues LD 0x2000 [mask 1111_0000]. L1D misses/stale, but Store Buffer CAM matches addr + superset byte-mask → forwards 0xCAFE_BABE directly!",
    pipeOp: "ROB#15 LD 0x2000",
    l1Status: "SB FORWARD HIT",
    sbHit: true,
    mshrs: [
      { id: 0, valid: true, lineAddr: "0x1000", primaryRob: "ROB#12 (+0x00)", coalesced: ["ROB#14 (+0x18)"], remainingCycles: 1 },
      { id: 1, valid: false, lineAddr: "—", primaryRob: "—", coalesced: [], remainingCycles: 0 },
    ],
    sb: [{ id: 0, addr: "0x2000", byteMask: "1111_0000", data: "0xCAFE_BABE", committed: true }],
    completed: ["ROB#13 (L1 Hit)", "ROB#15 (SB Forward)"],
  },
  {
    cycle: 5,
    event: "L2 Line Fill returns 64 B for 0x1000! Critical-word bypass wakes ROB#12 and coalesced ROB#14 simultaneously; MSHR#0 retires; committed SB#0 drains to L1D.",
    pipeOp: "REFILL 0x1000 + SB DRAIN",
    l1Status: "REFILL COMPLETE",
    sbHit: false,
    mshrs: [
      { id: 0, valid: false, lineAddr: "—", primaryRob: "—", coalesced: [], remainingCycles: 0 },
      { id: 1, valid: false, lineAddr: "—", primaryRob: "—", coalesced: [], remainingCycles: 0 },
    ],
    sb: [],
    completed: ["ROB#13 (L1 Hit)", "ROB#15 (SB Forward)", "ROB#12 (Fill Bypass)", "ROB#14 (Coalesced)"],
  },
];

export function MshrPipelineLab() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const cur = FRAMES[step] ?? FRAMES[0];

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setStep((s) => {
        if (s >= FRAMES.length - 1) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, 950);
    return () => window.clearInterval(id);
  }, [playing]);

  return (
    <section id="lab-mshr" className="scroll-mt-24 my-10 rounded-lg border border-accent/40 bg-surface">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-border px-4 py-4">
        <div>
          <p className="font-mono text-[0.7rem] tracking-[0.16em] text-accent uppercase">
            Module 4 lab — Non-blocking cache, MSHR &amp; store buffer
          </p>
          <h3 className="text-xl font-semibold text-fg">Hit-under-miss, MSHR coalescing &amp; store-to-load forwarding</h3>
          <p className="max-w-2xl text-sm text-muted">
            Step through a 6-cycle out-of-order memory trace showing primary miss allocation, hit-under-miss, secondary miss coalescing, and byte-masked Store Buffer forwarding.
          </p>
        </div>
        <p className="font-mono text-xs text-muted">
          cycle {cur.cycle} / {FRAMES.length - 1}
        </p>
      </header>

      <div className="flex flex-wrap gap-1.5 px-4 pt-3">
        {FRAMES.map((f) => (
          <button
            key={f.cycle}
            type="button"
            onClick={() => {
              setPlaying(false);
              setStep(f.cycle);
            }}
            className={`min-h-9 rounded border px-3 font-mono text-xs ${
              step === f.cycle ? "border-accent bg-accent text-accent-fg font-semibold" : "border-border bg-surface-2 text-fg"
            }`}
          >
            C{f.cycle}
          </button>
        ))}
      </div>

      <div className="grid gap-4 p-4 lg:grid-cols-2">
        {/* MSHR File */}
        <div className="rounded-md border border-border bg-bg p-3">
          <p className="font-mono text-[0.65rem] tracking-[0.14em] text-accent uppercase">
            Miss Status Holding Registers (MSHR File)
          </p>
          <div className="mt-2 space-y-2">
            {cur.mshrs.map((m) => (
              <div
                key={m.id}
                className={`rounded border px-3 py-2 font-mono text-xs ${
                  m.valid ? "border-trace-bl bg-surface-2" : "border-border opacity-60"
                }`}
              >
                <div className="flex justify-between">
                  <span className="font-semibold text-fg">MSHR #{m.id}</span>
                  <span className={m.valid ? "text-trace-bl" : "text-muted"}>
                    {m.valid ? `L2 ETA: ${m.remainingCycles} cyc` : "FREE"}
                  </span>
                </div>
                <p className="mt-1 text-muted">
                  Line: <span className="text-fg">{m.lineAddr}</span> · Primary:{" "}
                  <span className="text-fg">{m.primaryRob}</span>
                </p>
                <p className="mt-0.5 text-muted">
                  Coalesced:{" "}
                  <span className={m.coalesced.length ? "text-accent" : "text-muted"}>
                    {m.coalesced.length ? m.coalesced.join(", ") : "none"}
                  </span>
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Store Buffer */}
        <div className="rounded-md border border-border bg-bg p-3">
          <p className="font-mono text-[0.65rem] tracking-[0.14em] text-trace-q uppercase">
            Store Buffer (CAM + Byte-Mask Forward)
          </p>
          {cur.sb.length === 0 ? (
            <p className="mt-4 font-mono text-xs text-muted">Store Buffer drained to L1D.</p>
          ) : (
            <div className="mt-2 space-y-2">
              {cur.sb.map((s) => (
                <div
                  key={s.id}
                  className={`rounded border px-3 py-2 font-mono text-xs ${
                    cur.sbHit ? "border-good bg-good/10" : "border-border bg-surface-2"
                  }`}
                >
                  <div className="flex justify-between">
                    <span className="font-semibold text-fg">SB #{s.id} · {s.addr}</span>
                    <span className={s.committed ? "text-good" : "text-accent"}>
                      {s.committed ? "COMMITTED" : "SPECULATIVE"}
                    </span>
                  </div>
                  <p className="mt-1 text-muted">
                    Mask: <span className="text-fg">{s.byteMask}</span> · Data: <span className="text-fg">{s.data}</span>
                  </p>
                  {cur.sbHit ? (
                    <p className="mt-1 text-good">→ Forwarded to ROB#15 (0-cycle bypass vs L1 miss)</p>
                  ) : null}
                </div>
              ))}
            </div>
          )}

          <div className="mt-3 border-t border-border pt-2">
            <p className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">Retired Load Completions</p>
            <p className="mt-1 font-mono text-xs text-good">
              {cur.completed.length ? cur.completed.join(" · ") : "none yet"}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-3 px-4 pb-2 sm:grid-cols-3">
        {[
          ["ACTIVE PIPE OP", cur.pipeOp],
          ["CACHE STATUS", cur.l1Status],
          ["ACTIVE MSHRs", `${cur.mshrs.filter((m) => m.valid).length} / 2`],
        ].map(([k, v]) => (
          <div key={k} className="rounded-md border border-border bg-bg px-3 py-2">
            <p className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">{k}</p>
            <p className="font-mono text-sm text-fg">{v}</p>
          </div>
        ))}
      </div>

      <p className="px-4 py-3 text-sm leading-relaxed text-fg">{cur.event}</p>

      <div className="flex flex-wrap gap-2 border-t border-border px-4 py-4">
        <button
          type="button"
          className="min-h-11 rounded-md border border-border bg-surface-2 px-4 text-sm text-fg"
          onClick={() => {
            setPlaying(false);
            setStep(0);
          }}
        >
          Reset
        </button>
        <button
          type="button"
          className="min-h-11 rounded-md border border-border bg-surface-2 px-4 text-sm text-fg"
          onClick={() => {
            setPlaying(false);
            setStep((n) => Math.min(FRAMES.length - 1, n + 1));
          }}
        >
          Step Forward
        </button>
        <button
          type="button"
          className="min-h-11 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg"
          onClick={() => {
            if (step >= FRAMES.length - 1) setStep(0);
            setPlaying((p) => !p);
          }}
        >
          {playing ? "Pause" : "Auto-Play"}
        </button>
      </div>
    </section>
  );
}
