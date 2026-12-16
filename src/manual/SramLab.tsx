import { useEffect, useMemo, useState } from "react";

export type SramMode = "idle" | "read0" | "read1" | "write0" | "write1";

type Sample = {
  ps: number;
  pre: number;
  wl: number;
  sae: number;
  we: number;
  bl: number;
  blb: number;
  q: number;
  qb: number;
  dV: number;
};

const STEPS = 48;
const DT = 10;
const VDD = 0.75;
const LAST = STEPS - 1;

const MODES: { id: SramMode; label: string; hint: string }[] = [
  { id: "idle", label: "Idle (Precharge)", hint: "WL low. Bitlines held at VDD. Cell isolated." },
  { id: "read0", label: "Read 0", hint: "Q = 0. BL discharges. BLB stays high. SAE resolves." },
  { id: "read1", label: "Read 1", hint: "Q = 1. BLB discharges. BL stays high. SAE resolves." },
  { id: "write0", label: "Write 0", hint: "Cell held 1. Drivers force BL = 0 until Q falls." },
  { id: "write1", label: "Write 1", hint: "Cell held 0. Drivers force BLB = 0 until Q rises." },
];

function clamp(x: number, a: number, b: number) {
  return Math.min(b, Math.max(a, x));
}

function approach(cur: number, target: number, rate: number) {
  return cur + (target - cur) * clamp(rate, 0, 1);
}

function buildWave(mode: SramMode): Sample[] {
  const qInit = mode === "read0" || mode === "write1" ? 0 : 1;
  let q = qInit ? VDD : 0.02;
  let qb = qInit ? 0.02 : VDD;
  let bl = VDD;
  let blb = VDD;
  const out: Sample[] = [];

  for (let i = 0; i < STEPS; i++) {
    const ps = i * DT;
    const pre = ps < 80 || ps > 370 ? 1 : ps < 120 || ps > 340 ? 0.35 : 0;
    const wl =
      mode === "idle" ? 0 : ps < 100 ? 0 : ps < 150 ? (ps - 100) / 50 : ps < 330 ? 1 : ps < 400 ? (400 - ps) / 70 : 0;
    const we =
      mode === "write0" || mode === "write1"
        ? ps < 90
          ? 0
          : ps < 140
            ? (ps - 90) / 50
            : ps < 310
              ? 1
              : ps < 360
                ? (360 - ps) / 50
                : 0
        : 0;
    const sae =
      mode === "read0" || mode === "read1"
        ? ps < 230
          ? 0
          : ps < 270
            ? (ps - 230) / 40
            : ps < 330
              ? 1
              : ps < 380
                ? (380 - ps) / 50
                : 0
        : 0;

    const access = clamp(wl, 0, 1);

    if (mode === "read0" && access > 0 && sae < 0.5) {
      bl = approach(bl, VDD - 0.15, 0.16 * access);
      blb = approach(blb, VDD - 0.01, 0.05 * access);
    } else if (mode === "read1" && access > 0 && sae < 0.5) {
      blb = approach(blb, VDD - 0.15, 0.16 * access);
      bl = approach(bl, VDD - 0.01, 0.05 * access);
    }

    if (mode === "write0" && we > 0.2) {
      bl = approach(bl, 0.02, 0.45 * we);
      blb = approach(blb, VDD, 0.45 * we);
    } else if (mode === "write1" && we > 0.2) {
      blb = approach(blb, 0.02, 0.45 * we);
      bl = approach(bl, VDD, 0.45 * we);
    }

    if (sae > 0.45) {
      const lowSide = bl < blb ? "bl" : "blb";
      if (lowSide === "bl") {
        bl = approach(bl, 0.02, 0.55 * sae);
        blb = approach(blb, VDD, 0.55 * sae);
      } else {
        blb = approach(blb, 0.02, 0.55 * sae);
        bl = approach(bl, VDD, 0.55 * sae);
      }
    }

    if (pre > 0.7 && we < 0.3 && sae < 0.3) {
      bl = approach(bl, VDD, 0.35);
      blb = approach(blb, VDD, 0.35);
    }

    if (mode === "read0") {
      q = 0.02 + 0.1 * access;
      qb = VDD - 0.015 * access;
    } else if (mode === "read1") {
      qb = 0.02 + 0.1 * access;
      q = VDD - 0.015 * access;
    } else if (mode === "write0" && access > 0.4 && we > 0.4) {
      q = approach(q, 0.02, 0.22);
      qb = approach(qb, VDD, 0.22);
    } else if (mode === "write1" && access > 0.4 && we > 0.4) {
      q = approach(q, VDD, 0.22);
      qb = approach(qb, 0.02, 0.22);
    }

    out.push({
      ps,
      pre: clamp(pre, 0, 1),
      wl: clamp(wl, 0, 1),
      sae: clamp(sae, 0, 1),
      we: clamp(we, 0, 1),
      bl,
      blb,
      q,
      qb,
      dV: Math.abs(bl - blb),
    });
  }
  return out;
}

function narration(mode: SramMode, s: Sample): string {
  if (mode === "idle") {
    return "Precharge PMOS and the equalize device clamp BL and BLB at VDD. Wordline is off, so the cross-coupled inverters see only leakage. No sense-amp decision is legal in this state — ΔV is noise.";
  }
  if (s.ps < 100) {
    return "Bitlines are still equalized. Opening the wordline onto a non-equalized pair couples the previous cycle’s residue straight into the cell. Precharge must finish, then turn off, before WL rises.";
  }
  if (s.wl < 0.9 && s.ps < 200) {
    return "WL is rising. Access NMOS leave cutoff. Their gate delay plus the local wordline RC is why the decoder is not ‘free’ — it is on the access critical path.";
  }
  if ((mode === "read0" || mode === "read1") && s.sae < 0.4) {
    const side = mode === "read0" ? "BL" : "BLB";
    return `${side} is discharging through the access device into the pull-down that holds 0. The other bitline barely moves. Fire SAE only after ΔV clears offset (~50–80 mV here) plus coupling. Too early and the latch amplifies mismatch, not data.`;
  }
  if ((mode === "read0" || mode === "read1") && s.sae >= 0.4) {
    return "The sense amp is a pair of cross-coupled inverters kicked by SAE. Positive feedback takes the small ΔV to the rails. The cell itself never full-swings the bitline — that is the entire point of the amplifier.";
  }
  if (mode === "write0" || mode === "write1") {
    if (s.q > 0.2 && s.q < 0.55) {
      return "The internal nodes are crossing. Write succeeds only if the access device can drag the high node below the trip point of the opposite inverter before WL falls. That is the pull-up ratio fight.";
    }
    if ((mode === "write0" && s.q < 0.15) || (mode === "write1" && s.q > 0.6)) {
      return "The cell has flipped and the cross-couple has regenerated full levels. WL may now fall. Precharge must not fight the write drivers — WE and PRE are mutually exclusive.";
    }
    return "Write drivers overpower precharge and force a full-rail differential onto the columns. The cell has not flipped yet; the access transistor is still losing, or just starting to win, against the PMOS pull-up.";
  }
  return "";
}

function yOf(v: number) {
  const top = 18;
  const bot = 214;
  return bot - (v / VDD) * (bot - top);
}

function xOf(i: number) {
  return 46 + (i / LAST) * 560;
}

function poly(samples: Sample[], pick: (s: Sample) => number, upto: number) {
  return samples
    .slice(0, upto + 1)
    .map((s, i) => `${xOf(i).toFixed(1)},${yOf(pick(s)).toFixed(1)}`)
    .join(" ");
}

function Mos({
  x,
  y,
  on,
  label,
  vert,
}: {
  x: number;
  y: number;
  on: boolean;
  label: string;
  vert?: boolean;
}) {
  const stroke = on ? "var(--color-accent)" : "var(--color-muted)";
  const fill = on ? "var(--color-accent)" : "transparent";
  return (
    <g>
      {vert ? (
        <>
          <line x1={x} y1={y - 16} x2={x} y2={y + 16} stroke={stroke} strokeWidth={2} />
          <line x1={x + 8} y1={y - 12} x2={x + 8} y2={y + 12} stroke={stroke} strokeWidth={3} />
        </>
      ) : (
        <>
          <line x1={x - 16} y1={y} x2={x + 16} y2={y} stroke={stroke} strokeWidth={2} />
          <line x1={x - 12} y1={y - 8} x2={x + 12} y2={y - 8} stroke={stroke} strokeWidth={3} />
        </>
      )}
      <circle cx={vert ? x + 8 : x} cy={vert ? y : y - 8} r={2.5} fill={on ? fill : "none"} stroke={stroke} />
      <text x={x} y={y + (vert ? 28 : 18)} textAnchor="middle" fill="var(--color-muted)" fontSize={9} fontFamily="IBM Plex Mono, monospace">
        {label}
      </text>
    </g>
  );
}

export function SramLab() {
  const [mode, setMode] = useState<SramMode>("read0");
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.25 | 0.5 | 1 | 2>(1);
  const samples = useMemo(() => buildWave(mode), [mode]);
  const s = samples[step] ?? samples[0];

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setStep((cur) => {
        if (cur >= LAST) {
          setPlaying(false);
          return cur;
        }
        return cur + 1;
      });
    }, Math.round(110 / speed));
    return () => window.clearInterval(id);
  }, [playing, speed]);

  function setModeAndReset(next: SramMode) {
    setPlaying(false);
    setMode(next);
    setStep(0);
  }

  const qOn = s.q > 0.45;
  const qbOn = s.qb > 0.45;
  const accessOn = s.wl > 0.45;
  const preOn = s.pre > 0.55 && s.we < 0.4;
  const saOn = s.sae > 0.45;

  const digital = [
    { name: "PRE", v: s.pre },
    { name: "WL", v: s.wl },
    { name: "SAE", v: s.sae },
    { name: "WE", v: s.we },
  ];

  return (
    <section id="lab-sram" className="scroll-mt-24 my-10 rounded-lg border border-accent/40 bg-surface">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-border px-4 py-4">
        <div>
          <p className="font-mono text-[0.7rem] tracking-[0.16em] text-accent uppercase">
            Module 1 lab — 6T cell and sense amp
          </p>
          <h3 className="text-xl font-semibold text-fg">Sense-amp waveform explorer</h3>
          <p className="max-w-2xl text-sm text-muted">
            Teaching timebase, 10 ps/step, VDD = 0.75 V. A 3 nm L1 subarray is the same sequence squeezed into ~200–350 ps. Offset trip shown at 70 mV.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded border border-border bg-bg p-0.5 font-mono text-[0.68rem]" role="group" aria-label="Playback speed">
            {([0.25, 0.5, 1, 2] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSpeed(sp)}
                className={`whitespace-nowrap rounded px-2 py-1 tabular-nums ${
                  speed === sp ? "bg-accent text-accent-fg font-semibold" : "text-muted hover:text-fg"
                }`}
              >
                {sp}×
              </button>
            ))}
          </div>
          <p className="font-mono text-xs text-muted tabular-nums">
            t = {s.ps} ps · step {step}/{LAST}
          </p>
        </div>
      </header>

      <div className="flex flex-wrap gap-2 px-4 pt-4">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setModeAndReset(m.id)}
            className={`min-h-11 rounded-md border px-3 text-sm ${
              mode === m.id
                ? "border-accent bg-accent text-accent-fg"
                : "border-border bg-surface-2 text-fg"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>
      <p className="px-4 pt-2 text-sm text-muted">{MODES.find((m) => m.id === mode)?.hint}</p>

      <div className="grid gap-4 p-4 lg:grid-cols-2">
        <div className="overflow-x-auto rounded-md border border-border bg-bg">
          <svg viewBox="0 0 640 390" className="h-auto w-full min-w-[32rem]" role="img" aria-label="6T SRAM schematic">
            <text x="20" y="22" fill="var(--color-muted)" fontSize="11" fontFamily="IBM Plex Mono, monospace">
              VDD 0.75 V
            </text>
            <line x1="70" y1="36" x2="560" y2="36" stroke="var(--color-accent)" strokeWidth="2" />
            <line x1="70" y1="250" x2="420" y2="250" stroke="var(--color-muted)" strokeWidth="2" />
            <text x="20" y="254" fill="var(--color-muted)" fontSize="11" fontFamily="IBM Plex Mono, monospace">
              VSS
            </text>

            <Mos x={168} y={78} on={!qbOn} label="P1 PU" />
            <Mos x={168} y={168} on={qbOn} label="N1 PD" />
            <line x1="168" y1="36" x2="168" y2="70" stroke="var(--color-fg)" />
            <line x1="168" y1="86" x2="168" y2="160" stroke="var(--color-trace-q)" strokeWidth="2" />
            <line x1="168" y1="176" x2="168" y2="250" stroke="var(--color-fg)" />
            <circle cx="168" cy="140" r="4" fill="var(--color-trace-q)" />
            <text x="150" y="136" fill="var(--color-trace-q)" fontSize="11" fontFamily="IBM Plex Mono, monospace">
              Q
            </text>

            <Mos x={300} y={78} on={!qOn} label="P2 PU" />
            <Mos x={300} y={168} on={qOn} label="N2 PD" />
            <line x1="300" y1="36" x2="300" y2="70" stroke="var(--color-fg)" />
            <line x1="300" y1="86" x2="300" y2="160" stroke="var(--color-trace-q)" strokeWidth="2" />
            <line x1="300" y1="176" x2="300" y2="250" stroke="var(--color-fg)" />
            <circle cx="300" cy="140" r="4" fill="var(--color-trace-q)" />
            <text x="308" y="136" fill="var(--color-trace-q)" fontSize="11" fontFamily="IBM Plex Mono, monospace">
              Qb
            </text>

            <path d="M168 100 H250 V118 H300" fill="none" stroke="var(--color-fg)" strokeDasharray="3 2" />
            <path d="M300 188 H230 V210 H168" fill="none" stroke="var(--color-fg)" strokeDasharray="3 2" />
            <text x="214" y="112" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              cross-couple
            </text>

            <Mos x={78} y={140} on={accessOn} label="AX1" vert />
            <Mos x={390} y={140} on={accessOn} label="AX2" vert />
            <line x1="86" y1="140" x2="168" y2="140" stroke="var(--color-trace-bl)" />
            <line x1="300" y1="140" x2="382" y2="140" stroke="var(--color-trace-blb)" />
            <line x1="40" y1="140" x2="70" y2="140" stroke="var(--color-trace-bl)" strokeWidth="2" />
            <line x1="398" y1="140" x2="470" y2="140" stroke="var(--color-trace-blb)" strokeWidth="2" />
            <text x="28" y="132" fill="var(--color-trace-bl)" fontSize="11" fontFamily="IBM Plex Mono, monospace">
              BL
            </text>
            <text x="474" y="132" fill="var(--color-trace-blb)" fontSize="11" fontFamily="IBM Plex Mono, monospace">
              BLb
            </text>
            <text x="200" y="196" fill="var(--color-trace-wl)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              WL {accessOn ? "HIGH" : "low"}
            </text>

            <Mos x={500} y={70} on={preOn} label="PCH" />
            <Mos x={560} y={70} on={preOn} label="PCH" />
            <line x1="470" y1="140" x2="500" y2="140" stroke="var(--color-trace-blb)" />
            <line x1="40" y1="140" x2="40" y2="70" stroke="var(--color-trace-bl)" />
            <line x1="40" y1="70" x2="500" y2="70" stroke="var(--color-trace-bl)" />
            <line x1="500" y1="78" x2="500" y2="36" stroke="var(--color-accent)" />
            <line x1="560" y1="62" x2="560" y2="36" stroke="var(--color-accent)" />
            <line x1="560" y1="78" x2="560" y2="140" stroke="var(--color-trace-blb)" />
            <text x="520" y="58" fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
              PRE {preOn ? "on" : "off"}
            </text>

            <rect x="150" y="290" width="250" height="70" rx="6" fill="none" stroke={saOn ? "var(--color-good)" : "var(--color-border)"} />
            <text x="168" y="314" fill="var(--color-good)" fontSize="11" fontFamily="IBM Plex Mono, monospace">
              latch SA · SAE {saOn ? "ENABLED" : "off"}
            </text>
            <text x="168" y="334" fill="var(--color-fg)" fontSize="11" fontFamily="IBM Plex Mono, monospace">
              ΔV = {(s.dV * 1000).toFixed(0)} mV {s.dV * 1000 > 70 ? "· > 70 mV offset" : "· below offset"}
            </text>
            <text x="168" y="350" fill="var(--color-muted)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              {s.bl < s.blb ? "decision leans 0 (BL low)" : s.bl > s.blb ? "decision leans 1 (BLb low)" : "no differential"}
            </text>
            <line x1="40" y1="140" x2="40" y2="300" stroke="var(--color-trace-bl)" strokeDasharray="2 2" />
            <line x1="470" y1="140" x2="400" y2="300" stroke="var(--color-trace-blb)" strokeDasharray="2 2" />
          </svg>
        </div>

        <div className="overflow-x-auto rounded-md border border-border bg-bg">
          <svg viewBox="0 0 640 400" className="h-auto w-full min-w-[32rem]" role="img" aria-label="Analog and digital waveforms">
            {[0, 0.25, 0.5, 0.75].map((v) => (
              <g key={v}>
                <line x1="46" y1={yOf(v)} x2="606" y2={yOf(v)} stroke="var(--color-border)" strokeDasharray="2 3" />
                <text x="4" y={yOf(v) + 4} fill="var(--color-muted)" fontSize="9" fontFamily="IBM Plex Mono, monospace">
                  {v.toFixed(2)}
                </text>
              </g>
            ))}
            <line x1={xOf(step)} y1="14" x2={xOf(step)} y2="214" stroke="var(--color-accent)" strokeDasharray="3 2" />
            <polyline fill="none" stroke="var(--color-trace-bl)" strokeWidth="2" points={poly(samples, (p) => p.bl, step)} />
            <polyline fill="none" stroke="var(--color-trace-blb)" strokeWidth="2" points={poly(samples, (p) => p.blb, step)} />
            <polyline fill="none" stroke="var(--color-trace-q)" strokeWidth="2" points={poly(samples, (p) => p.q, step)} />
            <polyline fill="none" stroke="var(--color-trace-q)" strokeWidth="1.5" strokeDasharray="4 2" points={poly(samples, (p) => p.qb, step)} />
            <text x="46" y="12" fill="var(--color-trace-bl)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              BL
            </text>
            <text x="80" y="12" fill="var(--color-trace-blb)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              BLb
            </text>
            <text x="118" y="12" fill="var(--color-trace-q)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              Q
            </text>
            <text x="140" y="12" fill="var(--color-trace-q)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              Qb dashed
            </text>

            {digital.map((d, row) => {
              const y = 248 + row * 34;
              const pts = samples
                .slice(0, step + 1)
                .map((p, i) => {
                  const level = d.name === "PRE" ? p.pre : d.name === "WL" ? p.wl : d.name === "SAE" ? p.sae : p.we;
                  return `${xOf(i).toFixed(1)},${(y + 16 - level * 14).toFixed(1)}`;
                })
                .join(" ");
              return (
                <g key={d.name}>
                  <text x="8" y={y + 14} fill="var(--color-muted)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
                    {d.name}
                  </text>
                  <line x1="46" y1={y + 16} x2="606" y2={y + 16} stroke="var(--color-border)" />
                  <polyline fill="none" stroke="var(--color-fg)" strokeWidth="1.6" points={pts} />
                </g>
              );
            })}
            <text x="46" y="392" fill="var(--color-muted)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              0 ps
            </text>
            <text x="520" y="392" fill="var(--color-muted)" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              {LAST * DT} ps
            </text>
          </svg>
        </div>
      </div>

      <div className="grid gap-3 px-4 pb-2 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["WL", s.wl > 0.5 ? "1" : "0"],
          ["BL", `${(s.bl * 1000).toFixed(0)} mV`],
          ["BLb", `${(s.blb * 1000).toFixed(0)} mV`],
          ["ΔV", `${(s.dV * 1000).toFixed(0)} mV`],
          ["Q", `${(s.q * 1000).toFixed(0)} mV`],
          ["Qb", `${(s.qb * 1000).toFixed(0)} mV`],
          ["SAE", s.sae > 0.5 ? "1" : "0"],
          ["PRE / WE", `${s.pre > 0.5 ? "1" : "0"} / ${s.we > 0.5 ? "1" : "0"}`],
        ].map(([k, v]) => (
          <div key={k} className="rounded-md border border-border bg-bg px-3 py-2">
            <p className="font-mono text-[0.65rem] tracking-[0.14em] text-muted uppercase">{k}</p>
            <p className="font-mono text-lg text-fg">{v}</p>
          </div>
        ))}
      </div>

      <p className="px-4 py-3 text-sm leading-relaxed text-fg">{narration(mode, s)}</p>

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
            setStep((n) => Math.min(LAST, n + 1));
          }}
        >
          Step Forward
        </button>
        <button
          type="button"
          className="min-h-11 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg"
          onClick={() => {
            if (step >= LAST) setStep(0);
            setPlaying((p) => !p);
          }}
        >
          {playing ? "Pause" : "Auto-Play"}
        </button>
      </div>
    </section>
  );
}
