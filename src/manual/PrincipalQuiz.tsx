import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CheckCircle2, Layers, RefreshCw, RotateCcw, ShieldAlert, Trophy, XCircle } from "lucide-react";
import { getQuestionsForRound, type QuizLevel, type SchematicKind } from "@/manual/quizData";

function QuizSchematic({ kind, verified }: { kind: SchematicKind; verified: boolean }) {
  const accent = verified ? "var(--color-good)" : "var(--color-bad)";
  const badgeText = verified ? "VERIFIED FIX / PATH" : "FAULT / SCENARIO PROBE";

  switch (kind) {
    case "sram_read_upset":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="6T SRAM read upset schematic">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "CR = W_PD / W_AX >= 1.5 keeps Q < V_M" : "Low CR lifts Q=0 above trip point V_M!"}
          </text>
          <rect x="34" y="48" width="90" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
          <text x="79" y="71" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="10" fontFamily="IBM Plex Mono, monospace">BL = 0.55 V</text>
          <path d="M 124 67 L 208 67" stroke={accent} strokeWidth="2.5" />
          <rect x="208" y="48" width="110" height="38" rx="4" fill="var(--color-surface-2)" stroke={accent} />
          <text x="263" y="65" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">AX NMOS (R_AX)</text>
          <text x="263" y="79" textAnchor="middle" fill={accent} fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Divider Current →</text>
          <path d="M 318 67 L 382 67" stroke={accent} strokeWidth="2.5" />
          <circle cx="382" cy="67" r="14" fill="var(--color-surface-2)" stroke={accent} strokeWidth="2" />
          <text x="382" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontWeight="700" fontFamily="IBM Plex Mono, monospace">Q</text>
          <path d="M 396 67 L 456 67" stroke="var(--color-good)" strokeWidth="2.2" />
          <rect x="456" y="48" width="140" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
          <text x="526" y="65" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">PD NMOS → GND</text>
          <text x="526" y="79" textAnchor="middle" fill="var(--color-good)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
            {verified ? "Strong PD holds V_Q < V_M" : "Weak PD → V_Q > V_M"}
          </text>
        </svg>
      );

    case "ddr_row_miss":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="DDR5 row miss timing">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "tRP (14ns) + tRCD (14ns) + tCAS (14ns) = 42 ns" : "Open Row Conflict inside Bank Group"}
          </text>
          <rect x="34" y="48" width="175" height="36" rx="4" fill="var(--color-bad)" fillOpacity="0.16" stroke="var(--color-bad)" />
          <text x="121" y="70" textAnchor="middle" fill="var(--color-bad)" fontSize="10" fontFamily="IBM Plex Mono, monospace">PRE (tRP = 14 ns)</text>
          <rect x="220" y="48" width="175" height="36" rx="4" fill="var(--color-accent)" fillOpacity="0.16" stroke="var(--color-accent)" />
          <text x="307" y="70" textAnchor="middle" fill="var(--color-accent)" fontSize="10" fontFamily="IBM Plex Mono, monospace">ACT (tRCD = 14 ns)</text>
          <rect x="406" y="48" width="190" height="36" rx="4" fill="var(--color-good)" fillOpacity="0.16" stroke="var(--color-good)" />
          <text x="501" y="70" textAnchor="middle" fill="var(--color-good)" fontSize="10" fontFamily="IBM Plex Mono, monospace">RD (tCAS = 14 ns) → 42ns</text>
        </svg>
      );

    case "blocking_vs_tile":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="GEMM cache tiling footprint">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "3 x 32x32 x 8B = 24 KB <= 32 KB (75% Safe Residency)" : "3 Hot Tiles Competing in 32 KB 8-Way L1D"}
          </text>
          {[
            ["A_tile (32x32)", "8.0 KB", 36, "var(--color-trace-bl)"],
            ["B_tile (32x32)", "8.0 KB", 196, "var(--color-trace-blb)"],
            ["C_tile (32x32)", "8.0 KB", 356, "var(--color-good)"],
            ["Stack + Skew", "8.0 KB Margin", 516, "var(--color-accent)"],
          ].map(([lbl, sz, x, col]) => (
            <g key={String(lbl)}>
              <rect x={Number(x)} y="48" width="108" height="38" rx="4" fill="var(--color-surface-2)" stroke={String(col)} />
              <text x={Number(x) + 54} y="65" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">{lbl}</text>
              <text x={Number(x) + 54} y="79" textAnchor="middle" fill={String(col)} fontSize="9" fontFamily="IBM Plex Mono, monospace">{sz}</text>
            </g>
          ))}
        </svg>
      );

    case "phased_vs_parallel":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Phased L2 lookup">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "Phase 1: 16x Tag -> One-Hot -> Phase 2: Fire ONLY 1 Data Way (-93% Power)" : "Parallel 16-way Data Read Burns 15 Wasted Ways"}
          </text>
          <rect x="34" y="48" width="170" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
          <text x="119" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">C1: 16x Tag + XOR</text>
          <path d="M 204 67 L 264 67" stroke={accent} strokeWidth="2.5" />
          <rect x="264" y="48" width="140" height="38" rx="4" fill="var(--color-surface-2)" stroke={accent} />
          <text x="334" y="71" textAnchor="middle" fill={accent} fontSize="10" fontFamily="IBM Plex Mono, monospace">One-Hot Hit[5]=1</text>
          <path d="M 404 67 L 456 67" stroke="var(--color-good)" strokeWidth="2.5" />
          <rect x="456" y="48" width="150" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
          <text x="531" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="10" fontFamily="IBM Plex Mono, monospace">C2: Read Way 5 Only</text>
        </svg>
      );

    case "tag_overhead":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="SRAM bit budget breakdown">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "97 Metadata Bits / 512 Data Bits (~18.9% Area Overhead)" : "Per-Line SRAM Macro Bit Anatomy"}
          </text>
          <rect x="32" y="48" width="330" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
          <text x="197" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">Data Array: 512 bits (8 x 64b QWords)</text>
          <rect x="370" y="48" width="108" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
          <text x="424" y="71" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Tag 28b + 5b Meta</text>
          <rect x="486" y="48" width="122" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
          <text x="547" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">ECC 64b (8x8b)</text>
        </svg>
      );

    case "way_halting":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Way halting 4-bit pre-tag CAM">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "4b Pre-Match Gates 15/16 Mismatched Ways Before Main Sense Amp" : "Pre-Match Guard During Row WL Setup"}
          </text>
          <rect x="34" y="48" width="160" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
          <text x="114" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">4b Pre-Tag CAM∥WL</text>
          <path d="M 194 67 L 244 67" stroke={accent} strokeWidth="2.5" />
          <rect x="244" y="48" width="170" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-bad)" />
          <text x="329" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Mismatch -&gt; HALT WL</text>
          <rect x="434" y="48" width="172" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
          <text x="520" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Match -&gt; Fire Tag+Data SA</text>
        </svg>
      );

    case "srrip_scan":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="SRRIP scan resistance vs LRU">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "SRRIP Inserts Scan Lines at RRPV=2 (Self-Evict at 3), Protecting RRPV=0 Hot Set" : "16 MB Stream Sweeping Through 4-Way Set"}
          </text>
          {[
            ["W0: Hot A", "RRPV=0 (Safe)", 34, "var(--color-good)"],
            ["W1: Hot B", "RRPV=0 (Safe)", 178, "var(--color-good)"],
            ["W2: Hot C", "RRPV=1 (Safe)", 322, "var(--color-trace-bl)"],
            ["W3: Stream", "RRPV=2→3 Evict", 466, "var(--color-bad)"],
          ].map(([t, s, x, c]) => (
            <g key={String(t)}>
              <rect x={Number(x)} y="48" width="136" height="38" rx="4" fill="var(--color-surface-2)" stroke={String(c)} />
              <text x={Number(x) + 68} y="64" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">{t}</text>
              <text x={Number(x) + 68} y="79" textAnchor="middle" fill={String(c)} fontSize="9" fontFamily="IBM Plex Mono, monospace">{s}</text>
            </g>
          ))}
        </svg>
      );

    case "amat_mlp":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="MLP 4 parallel DRAM misses">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "MLP=4 Overlaps 4x200 cyc Misses -> 50 cyc Effective Penalty/Miss" : "Pointer Chase (MLP=1) vs OoO MSHR Parallel (MLP=4)"}
          </text>
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <rect x="42" y={46 + i * 14} width="260" height="10" rx="2" fill="var(--color-good)" opacity={0.45 + i * 0.14} />
              <text x="316" y={54 + i * 14} fill="var(--color-fg)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
                MSHR#{i}: 200 cyc DRAM overlapped
              </text>
            </g>
          ))}
        </svg>
      );

    case "wt_coalesce_hazard":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Write through saturation">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "16 Cores x 4B/cyc = 256 GB/s Chokes L2 Without Write-Coalescing" : "Unmerged Scalar Stores Flooding L2 Bus"}
          </text>
          <rect x="34" y="48" width="160" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-bad)" />
          <text x="114" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">16x Core 4B/cyc</text>
          <path d="M 194 67 L 294 67" stroke="var(--color-bad)" strokeWidth="4" strokeDasharray="6 3" />
          <rect x="294" y="48" width="310" height="38" rx="4" fill="var(--color-bad)" fillOpacity="0.14" stroke="var(--color-bad)" />
          <text x="449" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">L2 Queue Full → Store Buffer Backpressure</text>
        </svg>
      );

    case "lsq_4k_alias":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="LSQ 4K aliasing hazard">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "PA[11:0]=0x080 Match Triggers False Speculative Store-Load Replay" : "0x...1080 vs 0x...9080 (32 KB Apart)"}
          </text>
          <rect x="34" y="48" width="190" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
          <text x="129" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">ST 0x...1[080]</text>
          <rect x="242" y="48" width="160" height="38" rx="4" fill="var(--color-bad)" fillOpacity="0.16" stroke="var(--color-bad)" />
          <text x="322" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">CMP [11:0] == 0x080!</text>
          <rect x="420" y="48" width="186" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
          <text x="513" y="71" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">LD 0x...9[080] Replay!</text>
        </svg>
      );

    case "bank_conflict":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="L1D bank conflict">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "Both PA[5:3] == 0b001 Collide on Bank 1 (1R1W Port)" : "Dual SIMD Load Port Arbitration"}
          </text>
          <rect x="34" y="48" width="170" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
          <text x="119" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">LD0 0x1008 → Bank 1</text>
          <rect x="224" y="48" width="170" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-bad)" />
          <text x="309" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">LD1 0x1048 → Bank 1</text>
          <rect x="414" y="48" width="192" height="38" rx="4" fill="var(--color-bad)" fillOpacity="0.16" stroke="var(--color-bad)" />
          <text x="510" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Bank 1 Busy → LD1 Stalls</text>
        </svg>
      );

    case "secded_mbu":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="4-way bit interleaving for MBU">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "MUX4 Interleaving Turns 2-Bit Burst Into 2 Independent 1-Bit SECDED Fixes" : "Adjacent Neutron Upset Across Physical Columns"}
          </text>
          {["W0[0]", "W1[0]", "W2[0]", "W3[0]", "W0[1]", "W1[1]"].map((cell, i) => {
            const hit = i === 1 || i === 2;
            return (
              <g key={cell}>
                <rect x={42 + i * 94} y="48" width="84" height="38" rx="4" fill={hit ? "var(--color-accent)" : "var(--color-surface-2)"} fillOpacity={hit ? 0.2 : 1} stroke={hit ? "var(--color-accent)" : "var(--color-border)"} />
                <text x={84 + i * 94} y="66" textAnchor="middle" fill="var(--color-fg)" fontSize="10" fontFamily="IBM Plex Mono, monospace">{cell}</text>
                <text x={84 + i * 94} y="80" textAnchor="middle" fill={hit ? "var(--color-good)" : "var(--color-muted)"} fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
                  {hit ? "1b Fixed!" : "Clean"}
                </text>
              </g>
            );
          })}
        </svg>
      );

    case "nuca_slice_hash":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="NUCA slice XOR hashing">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "XOR PA Hash Uniformly Distributes Sequential Lines Across All L3/HN-F Tiles" : "Linear Mapping vs XOR Slice Hashing"}
          </text>
          <rect x="34" y="48" width="160" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
          <text x="114" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Seq 64B PA[39:6]</text>
          <path d="M 194 67 L 244 67" stroke={accent} strokeWidth="2.5" />
          <rect x="244" y="48" width="124" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
          <text x="306" y="71" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">XOR Hash Tree</text>
          <rect x="394" y="48" width="212" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
          <text x="500" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Slice 0..31 Balanced Mesh</text>
        </svg>
      );

    case "nine_back_inv":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Inclusion back-invalidation">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "Inclusive L3 Victim Forces SnpUnique Back-Invalidation of Hot L1D M Line" : "Strict Inclusion Victim vs Hot Private L1D"}
          </text>
          <rect x="34" y="48" width="160" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-bad)" />
          <text x="114" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">L3 Evicts X (Conflict)</text>
          <path d="M 194 67 L 264 67" stroke="var(--color-bad)" strokeWidth="2.5" />
          <rect x="264" y="48" width="170" height="38" rx="4" fill="var(--color-bad)" fillOpacity="0.16" stroke="var(--color-bad)" />
          <text x="349" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">SnpUnique Back-Inv →</text>
          <rect x="454" y="48" width="152" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
          <text x="530" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">C0 L1D Flush + Stall</text>
        </svg>
      );

    case "false_sharing_mesh":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="False sharing ping-pong">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "rx(+0x00) & tx(+0x04) Share 64B Line → Endless M ↔ I Mesh RFO Ping-Pong" : "False Sharing Across Two Cores"}
          </text>
          <rect x="34" y="48" width="150" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-bad)" />
          <text x="109" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">C0 Write +0x00 (M)</text>
          <path d="M 184 61 L 456 61" stroke="var(--color-bad)" strokeWidth="2.2" />
          <path d="M 456 75 L 184 75" stroke="var(--color-accent)" strokeWidth="2.2" />
          <text x="320" y="57" textAnchor="middle" fill="var(--color-bad)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">RFO / SnpUnique Bounce (45–90 cyc)</text>
          <rect x="456" y="48" width="150" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
          <text x="531" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">C1 Write +0x04 (I→M)</text>
        </svg>
      );

    case "vipt_color_alias":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="VIPT 2 color bits hazard">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "VA[13:12] Leaks 2 Color Bits → 4 Potential Colliding L1D Sets per PA" : "64 KB 4-Way VIPT @ 4 KB Pages"}
          </text>
          <rect x="34" y="48" width="128" height="38" rx="4" fill="var(--color-bad)" fillOpacity="0.18" stroke="var(--color-bad)" />
          <text x="98" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Color VA[13:12]</text>
          <rect x="172" y="48" width="220" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
          <text x="282" y="71" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Page Offset Idx VA[11:6]</text>
          <rect x="402" y="48" width="204" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
          <text x="504" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">8-Way Shrinks Way to 4 KB</text>
        </svg>
      );

    case "tso_sb_litmus":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="TSO Store Buffer litmus test">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "Private FIFO Store Buffers Let Younger Loads Bypass Older Buffered Stores → (0,0)" : "TSO Store-Load Bypass"}
          </text>
          <rect x="34" y="48" width="250" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
          <text x="159" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">C0: ST [x]=1 in SB; LD [y]→0</text>
          <rect x="356" y="48" width="250" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
          <text x="481" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">C1: ST [y]=1 in SB; LD [x]→0</text>
        </svg>
      );

    case "pcid_tlb_shootdown":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="TLB shootdown IPI">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "munmap() Requires Cross-Core IPI + INVLPG/TLBI + Sync (~2,000+ cyc)" : "Non-Coherent Private TLBs"}
          </text>
          <rect x="34" y="48" width="160" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
          <text x="114" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">C0 Unmap → IPI</text>
          <path d="M 194 67 L 264 67" stroke="var(--color-bad)" strokeWidth="2.4" />
          <rect x="264" y="48" width="170" height="38" rx="4" fill="var(--color-bad)" fillOpacity="0.14" stroke="var(--color-bad)" />
          <text x="349" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">C1..CN INVLPG + DSB</text>
          <rect x="454" y="48" width="152" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
          <text x="530" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Ack → Free PFN</text>
        </svg>
      );

    case "sram_snm_butterfly":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="6T SRAM butterfly SNM collapse">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "WL=1 Lifts 0-Node Toward VDD, Shrinking Butterfly Eye to ~45% Hold SNM" : "Hold SNM (210 mV) vs Read SNM (95 mV)"}
          </text>
          <rect x="36" y="48" width="260" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
          <text x="166" y="65" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">WL=0 Hold Butterfly: 210 mV</text>
          <text x="166" y="79" textAnchor="middle" fill="var(--color-muted)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">Full Rail VTC · Isolated Cell</text>
          <rect x="334" y="48" width="270" height="38" rx="4" fill="var(--color-bad)" fillOpacity="0.14" stroke="var(--color-bad)" />
          <text x="469" y="65" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">WL=1 Read Butterfly: 95 mV</text>
          <text x="469" y="79" textAnchor="middle" fill="var(--color-muted)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">AX Pulls Q=0 Upward → Knee Shifts</text>
        </svg>
      );

    case "ddr5_per_bank_ref":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="DDR5 same bank refresh concurrency">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "REFsb Isolates Refresh to 1 Bank/BG While Sibling Banks Keep Streaming" : "All-Bank Freeze vs Same-Bank Concurrency"}
          </text>
          {[0, 1, 2, 3].map((b) => {
            const ref = b === 1;
            return (
              <g key={b}>
                <rect x={34 + b * 144} y="48" width="132" height="38" rx="4" fill={ref ? "var(--color-bad)" : "var(--color-good)"} fillOpacity="0.16" stroke={ref ? "var(--color-bad)" : "var(--color-good)"} />
                <text x={100 + b * 144} y="65" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Bank {b}</text>
                <text x={100 + b * 144} y="79" textAnchor="middle" fill={ref ? "var(--color-bad)" : "var(--color-good)"} fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
                  {ref ? "REFsb (tRFCsb)" : "RD/WR Active!"}
                </text>
              </g>
            );
          })}
        </svg>
      );

    case "roofline_bw_wall":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Roofline memory bandwidth wall">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "AI = 0.125 FLOP/B x 100 GB/s = 12.5 GFLOP/s (0.39% Peak ALU!)" : "Streaming Kernel Below Ridge Point (32 FLOP/B)"}
          </text>
          <rect x="34" y="48" width="172" height="38" rx="4" fill="var(--color-bad)" fillOpacity="0.14" stroke="var(--color-bad)" />
          <text x="120" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">AI=0.125 → 12.5 GF/s</text>
          <path d="M 206 67 L 266 67" stroke={accent} strokeWidth="2.4" />
          <rect x="266" y="48" width="160" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
          <text x="346" y="71" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">100 GB/s DRAM Slope</text>
          <rect x="444" y="48" width="162" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
          <text x="525" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Peak 3.2 TF/s (@ 32+)</text>
        </svg>
      );

    case "skewed_assoc":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="2-way skewed associative hashing">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "Independent XOR Hashes f0(A) & f1(A) Scatter Power-of-2 Strides Across Ways" : "Standard Set Index vs Skewed Way Hashing"}
          </text>
          <rect x="34" y="48" width="150" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
          <text x="109" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Addr A, B, C, D</text>
          <rect x="216" y="48" width="180" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
          <text x="306" y="71" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Way 0: f0(Addr) → Set #4</text>
          <rect x="424" y="48" width="182" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
          <text x="515" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Way 1: f1(Addr) → #19, #7</text>
        </svg>
      );

    case "way_pred_replay":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Way prediction fast path and misprediction replay">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "92% Fire 1 Data Way Fast; 8% Mispredict Re-Probes Winning Way K (+1-2 cyc)" : "Speculative 1-Way Data Access + Tag Verify"}
          </text>
          <rect x="34" y="48" width="170" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
          <text x="119" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Predict W3 + 16x Tag</text>
          <rect x="224" y="48" width="180" height="38" rx="4" fill="var(--color-good)" fillOpacity="0.14" stroke="var(--color-good)" />
          <text x="314" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">92%: Tag[3]==1 → 4c Hit</text>
          <rect x="424" y="48" width="182" height="38" rx="4" fill="var(--color-accent)" fillOpacity="0.14" stroke="var(--color-accent)" />
          <text x="515" y="71" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">8%: Tag[K]==1 → +2c Replay</text>
        </svg>
      );

    case "dm_vs_2way":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Direct mapped thrashing vs 2-way">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "1-Way Set #1 Evicts A/B Alternately (0% Hit) vs 2-Way W0+W1 (100% Hit)" : "32 KB Stride Conflict on 0x0040 & 0x8040"}
          </text>
          <rect x="34" y="48" width="268" height="38" rx="4" fill="var(--color-bad)" fillOpacity="0.14" stroke="var(--color-bad)" />
          <text x="168" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Direct-Mapped Set#1: A ↔ B (0%)</text>
          <rect x="338" y="48" width="268" height="38" rx="4" fill="var(--color-good)" fillOpacity="0.14" stroke="var(--color-good)" />
          <text x="472" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">2-Way Set#1: W0=A, W1=B (100%)</text>
        </svg>
      );

    case "drrip_set_duel":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="DRRIP set dueling architecture">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "64 Sample Sets Feed 10-bit PSEL Counter to Steer All Follower LLC Sets" : "SRRIP vs BIP Set-Dueling Arbitrator"}
          </text>
          <rect x="34" y="48" width="160" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
          <text x="114" y="71" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">32 Sets: SRRIP (PSEL+)</text>
          <rect x="214" y="48" width="160" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
          <text x="294" y="71" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">32 Sets: BIP (PSEL-)</text>
          <rect x="394" y="48" width="212" height="38" rx="4" fill="var(--color-good)" fillOpacity="0.14" stroke="var(--color-good)" />
          <text x="500" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">MSB(PSEL) → Follower Policy</text>
        </svg>
      );

    case "crit_word_first":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Critical word first fill beats">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "CWF Rotates Beat 2 (+0x28) to Cycle 1 + Early Restart Saves 2 Fill Cycles" : "16B/cyc L2 → L1D Line Fill Bus"}
          </text>
          {[
            ["Cyc 1: Beat 2 (+0x28)", "WAKE ROB!", "var(--color-good)"],
            ["Cyc 2: Beat 3 (+0x30)", "Fill LFB", "var(--color-trace-bl)"],
            ["Cyc 3: Beat 0 (+0x00)", "Fill LFB", "var(--color-trace-bl)"],
            ["Cyc 4: Beat 1 (+0x10)", "Line Ready", "var(--color-muted)"],
          ].map(([t, s, c], i) => (
            <g key={String(t)}>
              <rect x={32 + i * 146} y="48" width="136" height="38" rx="4" fill="var(--color-surface-2)" stroke={String(c)} />
              <text x={100 + i * 146} y="64" textAnchor="middle" fill="var(--color-fg)" fontSize="8.8" fontFamily="IBM Plex Mono, monospace">{t}</text>
              <text x={100 + i * 146} y="79" textAnchor="middle" fill={String(c)} fontSize="8.5" fontFamily="IBM Plex Mono, monospace">{s}</text>
            </g>
          ))}
        </svg>
      );

    case "nontemporal_memset":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Zero alloc and non-temporal memset">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "WC / DC ZVA Eliminates 128 MB Useless RFO Read Before Overwrite" : "Write-Allocate RFO Traffic Penalty"}
          </text>
          <rect x="34" y="48" width="268" height="38" rx="4" fill="var(--color-bad)" fillOpacity="0.14" stroke="var(--color-bad)" />
          <text x="168" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">WB+WA: 128MB RFO + 128MB WB</text>
          <rect x="338" y="48" width="268" height="38" rx="4" fill="var(--color-good)" fillOpacity="0.14" stroke="var(--color-good)" />
          <text x="472" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">NT / CLZERO: 128MB Wr Only (2x)</text>
        </svg>
      );

    case "sq_bloom_cam":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Store queue partial CAM and predictor">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "Split Fast [11:0] Match + Store-Set Predictor Beats 72x48b Full CAM Timing" : "3-Port 72-Entry Store Queue Timing Wall"}
          </text>
          <rect x="34" y="48" width="175" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
          <text x="121" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">AGU: Fast [11:0] + MDP</text>
          <path d="M 209 67 L 249 67" stroke={accent} strokeWidth="2.4" />
          <rect x="249" y="48" width="170" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
          <text x="334" y="71" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Speculative Forward</text>
          <rect x="439" y="48" width="167" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
          <text x="522" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Full 48b Check @ Retire</text>
        </svg>
      );

    case "mshr_exhaust":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="MSHR file full structural stall">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "12 Distinct MSHRs Full → Miss #13 NACKed to Replay Queue Until L2 Fill" : "MSHR Capacity Wall Under Sparse Gather"}
          </text>
          <rect x="34" y="48" width="230" height="38" rx="4" fill="var(--color-accent)" fillOpacity="0.16" stroke="var(--color-accent)" />
          <text x="149" y="71" textAnchor="middle" fill="var(--color-accent)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">MSHR[0..11]: 12/12 Active</text>
          <rect x="284" y="48" width="150" height="38" rx="4" fill="var(--color-bad)" fillOpacity="0.16" stroke="var(--color-bad)" />
          <text x="359" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Miss #13 → NACK</text>
          <rect x="454" y="48" width="152" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
          <text x="530" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">L2 Fill Frees MSHR</text>
        </svg>
      );

    case "prefetch_page_clip":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Prefetch 4KB page boundary clip">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "VA 0x...0FC0 + 64B Crosses Into Unknown PFN / MMIO → CLIP AT 4 KB!" : "Stride Prefetcher at Page Edge"}
          </text>
          <rect x="34" y="48" width="230" height="38" rx="4" fill="var(--color-good)" fillOpacity="0.14" stroke="var(--color-good)" />
          <text x="149" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Page N: ...0F80 → ...0FC0 (OK)</text>
          <line x1="286" y1="44" x2="286" y2="92" stroke="var(--color-bad)" strokeWidth="3" strokeDasharray="4 2" />
          <rect x="308" y="48" width="298" height="38" rx="4" fill="var(--color-bad)" fillOpacity="0.14" stroke="var(--color-bad)" />
          <text x="457" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">4KB Wall: ...1000 PFN Unknown → CLIP</text>
        </svg>
      );

    case "chi_vc_deadlock":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="AMBA CHI virtual channel deadlock breaking">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "4 Independent VCs Break Cyclic Dependency: DAT & RSP Always Drain!" : "Single-Queue Head-of-Line Deadlock"}
          </text>
          {[
            ["VC0: REQ", "Lowest Prio", "var(--color-trace-bl)"],
            ["VC1: SNP", "Home → RN", "var(--color-bad)"],
            ["VC2: DAT", "Always Drains", "var(--color-good)"],
            ["VC3: RSP", "CompAck Sink", "var(--color-accent)"],
          ].map(([vc, d, c], i) => (
            <g key={String(vc)}>
              <rect x={34 + i * 146} y="48" width="134" height="38" rx="4" fill="var(--color-surface-2)" stroke={String(c)} />
              <text x={101 + i * 146} y="65" textAnchor="middle" fill={String(c)} fontSize="9.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">{vc}</text>
              <text x={101 + i * 146} y="79" textAnchor="middle" fill="var(--color-muted)" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">{d}</text>
            </g>
          ))}
        </svg>
      );

    case "sf_evict_backinv":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Snoop filter capacity eviction back-invalidation">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "SF Eviction of Y MUST Send SnpUnique to C3 & C9 to Preserve Coherence!" : "Snoop Filter Capacity Pressure"}
          </text>
          <rect x="34" y="48" width="170" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-bad)" />
          <text x="119" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">SF Set Full → Evict Y</text>
          <path d="M 204 67 L 254 67" stroke="var(--color-bad)" strokeWidth="2.4" />
          <rect x="254" y="48" width="170" height="38" rx="4" fill="var(--color-bad)" fillOpacity="0.14" stroke="var(--color-bad)" />
          <text x="339" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">SnpUnique(C3, C9)</text>
          <rect x="444" y="48" width="162" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
          <text x="525" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Safe SF Reuse (SWMR)</text>
        </svg>
      );

    case "victim_cache_swap":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Victim cache swap rescue">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "8-Entry Fully-Assoc Victim CAM Rescues Hot-Set Conflicts in 1–2 Cycles" : "4-Way Set#12 Conflict Spill"}
          </text>
          <rect x="34" y="48" width="186" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
          <text x="127" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">L1D Set#12 (4 Ways)</text>
          <path d="M 220 67 L 284 67" stroke="var(--color-good)" strokeWidth="2.4" />
          <text x="252" y="61" textAnchor="middle" fill="var(--color-good)" fontSize="8" fontFamily="IBM Plex Mono, monospace">Swap</text>
          <rect x="284" y="48" width="190" height="38" rx="4" fill="var(--color-good)" fillOpacity="0.14" stroke="var(--color-good)" />
          <text x="379" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">8-Entry Victim CAM</text>
          <rect x="494" y="48" width="112" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-muted)" />
          <text x="550" y="71" textAnchor="middle" fill="var(--color-muted)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">L2 Bypassed</text>
        </svg>
      );

    case "arm_ldar_stlr":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="ARMv8 Release-Acquire one-way barrier">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "STLR → LDAR Half-Barrier Enforces Release-Acquire Causal Edge Without DMB SY" : "Weakly Ordered Producer → Consumer"}
          </text>
          <rect x="34" y="48" width="175" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
          <text x="121" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">T0: data=42; STLR flag</text>
          <path d="M 209 67 L 269 67" stroke="var(--color-good)" strokeWidth="2.5" />
          <rect x="269" y="48" width="146" height="38" rx="4" fill="var(--color-good)" fillOpacity="0.14" stroke="var(--color-good)" />
          <text x="342" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">Sync Edge (flag==1)</text>
          <path d="M 415 67 L 445 67" stroke="var(--color-good)" strokeWidth="2.5" />
          <rect x="445" y="48" width="161" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
          <text x="525" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">T1: LDAR → LD data=42</text>
        </svg>
      );

    case "page_walk_cache":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="4-level Page Walk Cache latency compression">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "PWC Hits on PML4 + PDPT + PD Compress 4-Hop Walk to 1 Leaf PTE Fetch" : "4-Level x86-64 Page Table Walk"}
          </text>
          {[
            ["PML4 (512GB)", "PWC HIT", "var(--color-good)"],
            ["PDPT (1GB)", "PWC HIT", "var(--color-good)"],
            ["PD (2MB)", "PWC HIT", "var(--color-good)"],
            ["Leaf PT (4KB)", "1 Fetch", "var(--color-accent)"],
          ].map(([lvl, s, c], i) => (
            <g key={String(lvl)}>
              <rect x={34 + i * 146} y="48" width="134" height="38" rx="4" fill="var(--color-surface-2)" stroke={String(c)} />
              <text x={101 + i * 146} y="65" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">{lvl}</text>
              <text x={101 + i * 146} y="79" textAnchor="middle" fill={String(c)} fontSize="8.5" fontFamily="IBM Plex Mono, monospace">{s}</text>
            </g>
          ))}
        </svg>
      );

    case "thp_tlb_reach":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="2MB Huge Pages expanding TLB reach 512x">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "2 MB THP Expands L2 sTLB Reach from 6 MB → 3.0 GB (Covers 1 GB Table!)" : "4 KB Page TLB Reach Thrash"}
          </text>
          <rect x="34" y="48" width="268" height="38" rx="4" fill="var(--color-bad)" fillOpacity="0.14" stroke="var(--color-bad)" />
          <text x="168" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">4KB Pages: L1 256KB · L2 6MB</text>
          <rect x="338" y="48" width="268" height="38" rx="4" fill="var(--color-good)" fillOpacity="0.14" stroke="var(--color-good)" />
          <text x="472" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">2MB THP: L1 128MB · L2 3.0GB!</text>
        </svg>
      );

    case "hbm4_2048b":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="HBM4 2048-bit interface energy efficiency">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "2048-bit Wide Short Interposer -> 1.64+ TB/s at ~3-4 pJ/bit!" : "Power Scaling: P ~ C * V^2 * f"}
          </text>
          <rect x="34" y="48" width="268" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
          <text x="168" y="71" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">HBM3e: 1024b @ 9.6 Gbps (1.2 TB/s)</text>
          <rect x="338" y="48" width="268" height="38" rx="4" fill="var(--color-good)" fillOpacity="0.14" stroke="var(--color-good)" />
          <text x="472" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">HBM4: 2048b @ 6.4+ Gbps (1.64+ TB/s)</text>
        </svg>
      );

    case "cxl3_bi_snp":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="CXL 3.x Back-Invalidation channel">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "Decoupled BI-SNP/BI-RSP Channels Maintain Multi-Host SWMR Safely" : "Host B Requests Pooled Line Modified in Host A"}
          </text>
          <rect x="34" y="48" width="160" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
          <text x="114" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Host A Cache (M)</text>
          <path d="M 244 67 L 194 67" stroke={accent} strokeWidth="2.2" />
          <rect x="244" y="48" width="152" height="38" rx="4" fill="var(--color-surface-2)" stroke={accent} />
          <text x="320" y="65" textAnchor="middle" fill={accent} fontSize="9" fontFamily="IBM Plex Mono, monospace">CXL 3 Pool Dir</text>
          <text x="320" y="79" textAnchor="middle" fill="var(--color-muted)" fontSize="8" fontFamily="IBM Plex Mono, monospace">BI-SNP -&gt; BI-DATA</text>
          <path d="M 396 67 L 446 67" stroke="var(--color-good)" strokeWidth="2.2" />
          <rect x="446" y="48" width="160" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-good)" />
          <text x="526" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Host B Fill (Clean)</text>
        </svg>
      );

    case "ucie_vc_flow":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="UCIe cross-chiplet coherence round-trip">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "D2D UCIe Hops Turn Unpadded Locks into 90-130 ns Ping-Pong Cliffs" : "Cross-Chiplet Ownership Bounce"}
          </text>
          <rect x="34" y="48" width="150" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-trace-bl)" />
          <text x="109" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">CCD 0 (L1/L2)</text>
          <rect x="220" y="48" width="200" height="38" rx="4" fill="var(--color-bad)" fillOpacity="0.14" stroke="var(--color-bad)" />
          <text x="320" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9" fontFamily="IBM Plex Mono, monospace">UCIe FDI + IOD HN (~110 ns)</text>
          <rect x="456" y="48" width="150" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
          <text x="531" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="9" fontFamily="IBM Plex Mono, monospace">CCD 1 (Snoop)</text>
        </svg>
      );

    case "smem_bank_pad":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="GPU SMEM +1 column padding">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "float tile[32][33] Spreads 32 Threads Across 32 Distinct SMEM Banks!" : "32x32 Stride -> 32-Way Bank 0 Replay"}
          </text>
          <rect x="34" y="48" width="268" height="38" rx="4" fill="var(--color-bad)" fillOpacity="0.14" stroke="var(--color-bad)" />
          <text x="168" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Stride 32: All 32 Threads -&gt; Bank[col]</text>
          <rect x="338" y="48" width="268" height="38" rx="4" fill="var(--color-good)" fillOpacity="0.14" stroke="var(--color-good)" />
          <text x="472" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Stride 33 (+1 Pad): 32 Unique Banks (1 cyc)</text>
        </svg>
      );

    case "spectre_rob_lfb":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Spectre v1 ROB squash vs persistent L1D">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "ROB Squash Reverts Registers Only — L1D Line Fill Remains Warm!" : "Speculative Bounds Bypass"}
          </text>
          <rect x="34" y="48" width="170" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
          <text x="119" y="71" textAnchor="middle" fill="var(--color-fg)" fontSize="8.8" fontFamily="IBM Plex Mono, monospace">1. s = arr1[oob_x]</text>
          <rect x="235" y="48" width="170" height="38" rx="4" fill="var(--color-bad)" fillOpacity="0.15" stroke="var(--color-bad)" />
          <text x="320" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="8.8" fontFamily="IBM Plex Mono, monospace">2. probe[s*4K] -&gt; L1D</text>
          <rect x="436" y="48" width="170" height="38" rx="4" fill="var(--color-surface-2)" stroke={accent} />
          <text x="521" y="71" textAnchor="middle" fill={accent} fontSize="8.8" fontFamily="IBM Plex Mono, monospace">3. ROB Squash (L1 Stays)</text>
        </svg>
      );

    case "cat_mte_isolation":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Intel CAT disjoint LLC way masks">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "0x00FF & 0xFF00 = 0 Overlap -> Zero Cross-VM Prime+Probe Eviction" : "Shared LLC Set Way Contention"}
          </text>
          <rect x="34" y="48" width="268" height="38" rx="4" fill="var(--color-good)" fillOpacity="0.14" stroke="var(--color-good)" />
          <text x="168" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9" fontFamily="IBM Plex Mono, monospace">CLOS0 (Tenant A): Ways 0..7 (0x00FF)</text>
          <rect x="338" y="48" width="268" height="38" rx="4" fill="var(--color-trace-bl)" fillOpacity="0.14" stroke="var(--color-trace-bl)" />
          <text x="472" y="71" textAnchor="middle" fill="var(--color-trace-bl)" fontSize="9" fontFamily="IBM Plex Mono, monospace">CLOS1 (Tenant B): Ways 8..15 (0xFF00)</text>
        </svg>
      );

    case "ras_poison_srar":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="RAS Poison bit propagation to surgical SRAR">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "POISON=1 Isolates 2-bit DUE Until Retired Consume -> Host OS Saved!" : "2-Bit DUE Detected on Dirty L3 Line"}
          </text>
          <rect x="34" y="48" width="170" height="38" rx="4" fill="var(--color-bad)" fillOpacity="0.15" stroke="var(--color-bad)" />
          <text x="119" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="8.8" fontFamily="IBM Plex Mono, monospace">2b DUE -&gt; POISON=1</text>
          <rect x="235" y="48" width="170" height="38" rx="4" fill="var(--color-surface-2)" stroke="var(--color-accent)" />
          <text x="320" y="71" textAnchor="middle" fill="var(--color-accent)" fontSize="8.8" fontFamily="IBM Plex Mono, monospace">Carry Across WB / NoC</text>
          <rect x="436" y="48" width="170" height="38" rx="4" fill="var(--color-good)" fillOpacity="0.14" stroke="var(--color-good)" />
          <text x="521" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="8.8" fontFamily="IBM Plex Mono, monospace">SRAR on Retired Consume</text>
        </svg>
      );

    case "roofline_ridge_shift":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="Roofline ridge point memory vs compute bound">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "AI 0.5 &lt;&lt; Ridge 250 FLOP/B -> Only Fusion / Tiling Raises P" : "SIMD Optimizations Left of Ridge"}
          </text>
          <rect x="34" y="48" width="268" height="38" rx="4" fill="var(--color-bad)" fillOpacity="0.14" stroke="var(--color-bad)" />
          <text x="168" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9" fontFamily="IBM Plex Mono, monospace">AI=0.5 -&gt; Cap 2 TF/s (0% SIMD Gain!)</text>
          <rect x="338" y="48" width="268" height="38" rx="4" fill="var(--color-good)" fillOpacity="0.14" stroke="var(--color-good)" />
          <text x="472" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9" fontFamily="IBM Plex Mono, monospace">Fusion / Tiling -&gt; Shifts AI Right!</text>
        </svg>
      );

    case "numa_stride_pad":
      return (
        <svg viewBox="0 0 640 120" className="h-auto w-full" role="img" aria-label="4096 B stride conflict and NUMA first touch">
          <rect x="16" y="16" width="608" height="88" rx="6" fill="var(--color-surface)" stroke="var(--color-border)" />
          <text x="28" y="34" fill={accent} fontSize="9.5" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
            {badgeText}: {verified ? "+64 B Row Skew + Parallel First-Touch Cure L1 & NUMA" : "4096 B Stride Set 0 Thrash + Socket 0 Pin"}
          </text>
          <rect x="34" y="48" width="268" height="38" rx="4" fill="var(--color-bad)" fillOpacity="0.14" stroke="var(--color-bad)" />
          <text x="168" y="71" textAnchor="middle" fill="var(--color-bad)" fontSize="9" fontFamily="IBM Plex Mono, monospace">4096B Stride (Set 0) + Serial Init</text>
          <rect x="338" y="48" width="268" height="38" rx="4" fill="var(--color-good)" fillOpacity="0.14" stroke="var(--color-good)" />
          <text x="472" y="71" textAnchor="middle" fill="var(--color-good)" fontSize="9" fontFamily="IBM Plex Mono, monospace">4160B Stride + Worker First-Touch</text>
        </svg>
      );
  }
}

interface CompletedRoundRecord {
  round: number;
  levelLabel: string;
  correct: number;
  total: number;
}

interface PersistedQuizState {
  round: number;
  answers: Record<string, number>;
  history: CompletedRoundRecord[];
}

const STORAGE_KEY = "st-principal-quiz-v2";
const LEVELS: Array<"All" | QuizLevel> = ["All", "Staff", "Principal", "Fellow"];

export function PrincipalQuiz({
  onJumpToTopic,
  advancedUnlocked = false,
}: {
  onJumpToTopic: (anchor: string) => void;
  advancedUnlocked?: boolean;
}) {
  const [round, setRound] = useState(1);
  const [levelFilter, setLevelFilter] = useState<"All" | QuizLevel>("All");
  const [modFilter, setModFilter] = useState<number>(0); // 0 = All
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [history, setHistory] = useState<CompletedRoundRecord[]>([]);
  const [autoRotate, setAutoRotate] = useState(true);
  const [countdown, setCountdown] = useState<number | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedQuizState>;
        if (typeof parsed.round === "number" && parsed.round >= 1) setRound(parsed.round);
        if (parsed.answers && typeof parsed.answers === "object") setAnswers(parsed.answers);
        if (Array.isArray(parsed.history)) setHistory(parsed.history.slice(0, 8));
      }
    } catch {
      /* ignore */
    }
  }, []);

  const saveState = (nextRound: number, nextAnswers: Record<string, number>, nextHistory: CompletedRoundRecord[]) => {
    setRound(nextRound);
    setAnswers(nextAnswers);
    setHistory(nextHistory);
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ round: nextRound, answers: nextAnswers, history: nextHistory }),
      );
    } catch {
      /* ignore */
    }
  };

  const roundQuestions = useMemo(
    () => getQuestionsForRound(round, advancedUnlocked),
    [round, advancedUnlocked],
  );

  const filtered = useMemo(
    () =>
      roundQuestions.filter(
        (q) =>
          (modFilter === 0 || q.moduleNum === modFilter) &&
          (levelFilter === "All" || q.difficulty === levelFilter),
      ),
    [roundQuestions, modFilter, levelFilter],
  );

  const safeIdx = Math.min(qIndex, Math.max(0, filtered.length - 1));
  const cur = filtered[safeIdx] ?? roundQuestions[0];
  const selected = answers[cur.id];
  const isAnswered = typeof selected === "number";
  const isCorrect = isAnswered && selected === cur.correctIdx;

  const stats = useMemo(() => {
    let totalAnswered = 0;
    let totalCorrect = 0;
    const perMod: Record<number, { total: number; answered: number; correct: number }> = {
      1: { total: 0, answered: 0, correct: 0 },
      2: { total: 0, answered: 0, correct: 0 },
      3: { total: 0, answered: 0, correct: 0 },
      4: { total: 0, answered: 0, correct: 0 },
      5: { total: 0, answered: 0, correct: 0 },
      6: { total: 0, answered: 0, correct: 0 },
      7: { total: 0, answered: 0, correct: 0 },
      8: { total: 0, answered: 0, correct: 0 },
      9: { total: 0, answered: 0, correct: 0 },
    };
    const perLevel: Record<QuizLevel, { total: number; answered: number; correct: number }> = {
      Staff: { total: 0, answered: 0, correct: 0 },
      Principal: { total: 0, answered: 0, correct: 0 },
      Fellow: { total: 0, answered: 0, correct: 0 },
    };
    const missedQuestions: typeof roundQuestions = [];

    for (const q of roundQuestions) {
      perMod[q.moduleNum].total += 1;
      perLevel[q.difficulty].total += 1;
      const a = answers[q.id];
      if (typeof a === "number") {
        totalAnswered += 1;
        perMod[q.moduleNum].answered += 1;
        perLevel[q.difficulty].answered += 1;
        if (a === q.correctIdx) {
          totalCorrect += 1;
          perMod[q.moduleNum].correct += 1;
          perLevel[q.difficulty].correct += 1;
        } else {
          missedQuestions.push(q);
        }
      }
    }

    const filteredAnswered = filtered.filter((q) => typeof answers[q.id] === "number").length;
    const filteredCorrect = filtered.filter((q) => answers[q.id] === q.correctIdx).length;
    const allFilteredDone = filtered.length > 0 && filteredAnswered === filtered.length;

    return {
      totalAnswered,
      totalCorrect,
      perMod,
      perLevel,
      missedQuestions,
      filteredAnswered,
      filteredCorrect,
      allFilteredDone,
    };
  }, [roundQuestions, filtered, answers]);

  const advanceToFreshRound = () => {
    const rec: CompletedRoundRecord = {
      round,
      levelLabel: levelFilter === "All" ? "All Levels" : `${levelFilter} Level`,
      correct: stats.filteredCorrect,
      total: filtered.length,
    };
    const nextHistory = [rec, ...history].slice(0, 8);
    setCountdown(null);
    setQIndex(0);
    saveState(round + 1, {}, nextHistory);
  };

  // Start automatic 4s countdown to change ALL questions when the active set completes
  useEffect(() => {
    if (!stats.allFilteredDone || !autoRotate) {
      setCountdown(null);
      return;
    }
    setCountdown(4);
    const id = window.setInterval(() => {
      setCountdown((c) => {
        if (c === null) return null;
        if (c <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [stats.allFilteredDone, autoRotate, round, levelFilter, modFilter]);

  useEffect(() => {
    if (countdown === 0 && stats.allFilteredDone) {
      advanceToFreshRound();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countdown]);

  const handleSelectOption = (idx: number) => {
    const nextAnswers = { ...answers, [cur.id]: idx };
    saveState(round, nextAnswers, history);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 md:px-8">
      {/* Header summary */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="font-mono text-xs tracking-[0.16em] text-accent uppercase">
            Scenario Set #{round} · {roundQuestions.length} Silicon Scenarios · {advancedUnlocked ? "Modules 1–9 (Full Unlocked)" : "Modules 1–6 (Complete 62 Topics for M7–M9)"}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-fg md:text-3xl">
            Multi-Level Architectural Quiz &amp; Schematic Verification
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Select your engineering tier (Staff, Principal, or Fellow) and module scope. Completing every question in the active set automatically rotates in a brand-new set of scenarios.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="rounded-md border border-border bg-surface px-3.5 py-2 text-right font-mono">
            <p className="text-[0.65rem] text-muted uppercase">Set #{round} Score</p>
            <p className="text-base font-semibold text-fg tabular-nums">
              {stats.filteredCorrect} / {filtered.length}{" "}
              <span className="text-xs text-muted">({stats.filteredAnswered} tried)</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setCountdown(null);
              setQIndex(0);
              saveState(round + 1, {}, history);
            }}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-accent/60 bg-accent/10 px-3 text-xs font-mono text-accent hover:bg-accent/20"
            title="Switch to next scenario set immediately"
          >
            <RefreshCw className="size-3.5" />
            New Set
          </button>
          <button
            type="button"
            onClick={() => {
              setCountdown(null);
              setQIndex(0);
              saveState(round, {}, history);
            }}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-surface-2 px-3 text-xs font-mono text-fg hover:border-accent"
          >
            <RotateCcw className="size-3.5" />
            Reset Set
          </button>
        </div>
      </div>

      {/* Engineering Level Selector + Auto-Rotate Toggle */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface p-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 px-2 font-mono text-[0.7rem] tracking-wider text-muted uppercase">
            <Layers className="size-3.5 text-accent" />
            Level:
          </span>
          {LEVELS.map((lvl) => {
            const counts =
              lvl === "All"
                ? `${stats.totalCorrect}/${roundQuestions.length}`
                : `${stats.perLevel[lvl].correct}/${stats.perLevel[lvl].total}`;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  setLevelFilter(lvl);
                  setQIndex(0);
                }}
                className={`min-h-9 rounded px-3 font-mono text-xs transition-colors tabular-nums ${
                  levelFilter === lvl
                    ? "bg-accent text-accent-fg font-semibold"
                    : "border border-border/60 bg-bg text-muted hover:text-fg"
                }`}
              >
                {lvl === "All" ? "All Levels" : lvl} ({counts})
              </button>
            );
          })}
        </div>

        <label className="flex cursor-pointer items-center gap-2 px-2 font-mono text-xs text-muted">
          <input
            type="checkbox"
            checked={autoRotate}
            onChange={(e) => setAutoRotate(e.target.checked)}
            className="size-4 accent-accent"
          />
          Auto-change all on completion
        </label>
      </div>

      {/* Module filter segmented controls */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 rounded-lg border border-border bg-surface p-1.5">
        <button
          type="button"
          onClick={() => {
            setModFilter(0);
            setQIndex(0);
          }}
          className={`min-h-9 rounded px-3 font-mono text-xs transition-colors ${
            modFilter === 0 ? "bg-accent text-accent-fg font-semibold" : "text-muted hover:text-fg"
          }`}
        >
          All Modules ({roundQuestions.filter((q) => levelFilter === "All" || q.difficulty === levelFilter).length})
        </button>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((m) => {
          const lockedMod = m >= 7 && !advancedUnlocked;
          const matching = roundQuestions.filter(
            (q) => q.moduleNum === m && (levelFilter === "All" || q.difficulty === levelFilter),
          );
          const corr = matching.filter((q) => answers[q.id] === q.correctIdx).length;
          return (
            <button
              key={m}
              type="button"
              disabled={lockedMod || matching.length === 0}
              title={lockedMod ? "Complete all 62 foundation topics to unlock Modules 7–9 quiz scenarios" : `Filter Module ${m}`}
              onClick={() => {
                setModFilter(m);
                setQIndex(0);
              }}
              className={`min-h-9 rounded px-3 font-mono text-xs transition-colors tabular-nums disabled:opacity-40 ${
                modFilter === m ? "bg-accent text-accent-fg font-semibold" : "text-muted hover:text-fg"
              }`}
            >
              M{m} {lockedMod ? "(Lock)" : `(${corr}/${matching.length})`}
            </button>
          );
        })}
      </div>

      {/* Completion Banner when all filtered questions in the set are answered */}
      {stats.allFilteredDone ? (
        <div className="mt-4 rounded-lg border border-good/60 bg-good/10 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Trophy className="mt-0.5 size-5 shrink-0 text-good" />
              <div>
                <p className="font-mono text-xs font-semibold tracking-wider text-good uppercase">
                  Scenario Set #{round} Complete · {stats.filteredCorrect}/{filtered.length} Verified (
                  {Math.round((stats.filteredCorrect / Math.max(1, filtered.length)) * 100)}%)
                </p>
                <p className="mt-1 text-sm text-fg">
                  {countdown !== null
                    ? `All ${filtered.length} scenarios answered! Rotating to fresh Scenario Set #${round + 1} in ${countdown}s...`
                    : `All ${filtered.length} scenarios in this set are complete. Load Scenario Set #${round + 1} for an entirely new question bank.`}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {countdown !== null ? (
                <button
                  type="button"
                  onClick={() => setCountdown(null)}
                  className="min-h-9 rounded border border-border bg-surface px-3 font-mono text-xs text-fg hover:border-accent"
                >
                  Stay &amp; Review
                </button>
              ) : null}
              <button
                type="button"
                onClick={advanceToFreshRound}
                className="inline-flex min-h-9 items-center gap-1.5 rounded bg-accent px-3.5 font-mono text-xs font-semibold text-accent-fg"
              >
                <RefreshCw className="size-3.5" />
                Change All to Set #{round + 1} Now
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Question selector strip */}
      <div className="mt-4 flex flex-wrap gap-1.5">
        {filtered.map((q, idx) => {
          const ans = answers[q.id];
          const done = typeof ans === "number";
          const ok = done && ans === q.correctIdx;
          const active = idx === safeIdx;
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => setQIndex(idx)}
              className={`min-h-9 rounded border px-2.5 font-mono text-xs transition-colors tabular-nums ${
                active
                  ? "border-accent bg-accent/15 text-fg font-semibold"
                  : done
                    ? ok
                      ? "border-good/50 bg-good/10 text-good"
                      : "border-bad/50 bg-bad/10 text-bad"
                    : "border-border bg-surface text-muted hover:text-fg"
              }`}
            >
              Q{idx + 1} · {q.difficulty[0]} · T{String(q.topicNum).padStart(2, "0")}
            </button>
          );
        })}
      </div>

      {/* Active Scenario Card */}
      <article className="mt-5 rounded-lg border border-border bg-surface p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-muted">
          <span>
            Set #{round} · Module {cur.moduleNum}: {cur.moduleName} · Topic {String(cur.topicNum).padStart(2, "0")} ·{" "}
            <strong className="text-accent">{cur.difficulty} Level</strong>
          </span>
          <span className="tabular-nums">
            Scenario {safeIdx + 1} of {filtered.length}
          </span>
        </div>

        <h2 className="mt-2 text-xl font-semibold text-fg">{cur.title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-fg/95 md:text-[0.97rem]">{cur.scenario}</p>

        {/* Interactive / Verification Schematic */}
        <div className="mt-4">
          <QuizSchematic kind={cur.schematic} verified={isAnswered} />
        </div>

        {/* Multiple choice options */}
        <div className="mt-5 space-y-2.5" role="radiogroup" aria-label={cur.title}>
          {cur.options.map((opt, idx) => {
            const picked = selected === idx;
            const rightOpt = idx === cur.correctIdx;
            let tone = "border-border bg-bg text-fg hover:border-accent";
            if (isAnswered) {
              if (rightOpt) tone = "border-good bg-good/10 text-fg";
              else if (picked) tone = "border-bad bg-bad/10 text-fg";
              else tone = "border-border bg-bg/60 text-muted opacity-75";
            }
            return (
              <button
                key={opt}
                type="button"
                onClick={() => handleSelectOption(idx)}
                className={`flex w-full min-h-12 items-start gap-3 rounded-md border px-4 py-3 text-left text-sm transition-colors ${tone}`}
              >
                <span className="mt-0.5 shrink-0 font-mono text-xs font-semibold text-accent">
                  {String.fromCharCode(65 + idx)}.
                </span>
                <span className="flex-1 leading-relaxed">{opt}</span>
                {isAnswered && rightOpt ? (
                  <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-semibold text-good">
                    <CheckCircle2 className="size-4" />
                    PASS
                  </span>
                ) : null}
                {isAnswered && picked && !rightOpt ? (
                  <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-semibold text-bad">
                    <XCircle className="size-4" />
                    FAIL
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Immediate Verification Feedback */}
        {isAnswered ? (
          <div
            className={`mt-5 rounded-lg border p-4 ${
              isCorrect ? "border-good/50 bg-good/10" : "border-bad/50 bg-bad/10"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className={`inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase ${isCorrect ? "text-good" : "text-bad"}`}>
                {isCorrect ? <CheckCircle2 className="size-4" /> : <ShieldAlert className="size-4" />}
                {isCorrect ? "Verified — Silicon Root Cause Confirmed" : "Mismatch — Review Architectural Invariant"}
              </p>
              <button
                type="button"
                onClick={() => onJumpToTopic(cur.topicAnchor)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded border border-border bg-surface px-3 font-mono text-xs text-fg hover:border-accent"
              >
                Open Topic {String(cur.topicNum).padStart(2, "0")}
                <ArrowRight className="size-3.5" />
              </button>
            </div>
            <p className="mt-2 rounded border border-border bg-bg px-3 py-2 font-mono text-xs text-accent">
              {cur.equation}
            </p>
            <p className="mt-2.5 text-sm leading-relaxed text-fg">{cur.rootCause}</p>
          </div>
        ) : null}

        {/* Navigation footer */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <button
            type="button"
            disabled={safeIdx === 0}
            onClick={() => setQIndex((i) => Math.max(0, i - 1))}
            className="min-h-11 rounded-md border border-border bg-surface-2 px-4 text-sm text-fg disabled:opacity-40"
          >
            Previous Scenario
          </button>
          <div className="flex flex-wrap items-center gap-2">
            {stats.allFilteredDone ? (
              <button
                type="button"
                onClick={advanceToFreshRound}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-md bg-good px-4 text-sm font-medium text-bg"
              >
                <RefreshCw className="size-4" />
                Complete &amp; Load All New Questions (Set #{round + 1})
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                if (safeIdx < filtered.length - 1) setQIndex((i) => i + 1);
                else {
                  const firstUnanswered = filtered.findIndex((q) => typeof answers[q.id] !== "number");
                  setQIndex(firstUnanswered !== -1 ? firstUnanswered : 0);
                }
              }}
              className="min-h-11 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg"
            >
              {safeIdx < filtered.length - 1
                ? "Next Scenario"
                : stats.allFilteredDone
                  ? "Jump to First"
                  : "Next Unanswered"}
            </button>
          </div>
        </div>
      </article>

      {/* Weak-Topic & Module Diagnostic Breakdown */}
      {stats.totalAnswered > 0 ? (
        <div className="mt-5 rounded-lg border border-border bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[0.7rem] tracking-[0.14em] text-accent uppercase">
              Weak-Topic &amp; Module Diagnostic Report
            </p>
            <span className="font-mono text-xs text-muted tabular-nums">
              {stats.totalCorrect}/{stats.totalAnswered} verified ({Math.round((stats.totalCorrect / stats.totalAnswered) * 100)}%)
            </span>
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-3 md:grid-cols-5">
            {(advancedUnlocked ? [1, 2, 3, 4, 5, 6, 7, 8, 9] : [1, 2, 3, 4, 5, 6]).map((m) => {
              const rec = stats.perMod[m];
              if (!rec || rec.answered === 0) return null;
              const pct = Math.round((rec.correct / rec.answered) * 100);
              const tone = pct === 100 ? "border-good/50 text-good" : pct >= 50 ? "border-accent/50 text-accent" : "border-bad/50 text-bad";
              return (
                <div key={m} className={`rounded border bg-bg px-2.5 py-2 font-mono text-xs ${tone}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">M{m}</span>
                    <span className="tabular-nums">{rec.correct}/{rec.answered} ({pct}%)</span>
                  </div>
                </div>
              );
            })}
          </div>

          {stats.missedQuestions.length > 0 ? (
            <div className="mt-3 border-t border-border pt-3">
              <p className="font-mono text-[0.68rem] tracking-wider text-bad uppercase">
                Missed Scenarios — Recommended Chapter Remediation ({stats.missedQuestions.length})
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {stats.missedQuestions.map((mq) => (
                  <button
                    key={mq.id}
                    type="button"
                    onClick={() => onJumpToTopic(mq.topicAnchor)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded border border-bad/40 bg-bad/10 px-2.5 py-1 text-left font-mono text-xs text-fg hover:border-accent"
                  >
                    <span className="font-semibold text-bad">Topic {String(mq.topicNum).padStart(2, "0")}</span>
                    <span className="max-w-[16rem] truncate font-sans text-muted">{mq.title}</span>
                    <ArrowRight className="size-3 text-accent" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="mt-2.5 text-xs text-good">
              Zero missed scenarios in this round — every attempted invariant verified cleanly.
            </p>
          )}
        </div>
      ) : null}

      {/* Past Completed Rounds Ledger */}
      {history.length > 0 ? (
        <div className="mt-5 rounded-lg border border-border bg-surface p-4">
          <p className="font-mono text-[0.7rem] tracking-[0.14em] text-muted uppercase">
            Completed Scenario Sets Ledger
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {history.map((h, i) => (
              <span
                key={`${h.round}-${i}`}
                className="rounded border border-border bg-bg px-2.5 py-1 font-mono text-xs text-fg tabular-nums"
              >
                Set #{h.round} ({h.levelLabel}): <strong className="text-good">{h.correct}/{h.total}</strong>
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
