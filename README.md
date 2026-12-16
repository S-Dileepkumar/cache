# Silicon Trenches — Cache & Memory Technical Reference Manual

Interactive, first-principles Computer Architecture reference manual covering **73 topics across 9 modules** (Modules 1–6 Foundation + gated Advanced Modules 7–9 unlocked upon completing all 62 foundation topics), **9 hardware simulators with adjustable playback speed**, a **self-contained Coherence Visualization Lab (`coherence-lab.html`)**, and a **multi-level architectural quiz with immediate SVG schematic verification**.

## Features

- **62 Foundation + 11 Advanced Chapters (Modules 1–9)**:
  - **Modules 1–6 (Topics 01–62)**: 6T SRAM physics, DRAM row buffers, set-associativity, replacement & write policies, MSHRs & Store Buffers, AMBA ACE/CHI & TileLink coherence (MOESI/MESIF), NUCA, VIPT/PIPT aliasing, TLBs, and TSO/ARMv8 memory consistency models.
  - **Modules 7–9 (Topics 63–73 — Unlock after completing Topics 01–62)**: HBM & 2.5D/3D TSV packaging, CXL 3.x memory pooling, UCIe chiplet interconnects, Scratchpads/PIM/CIM, cache timing side channels & Spectre/Meltdown transient leaks, Intel CAT/MTE & cache RAS/poison containment, Roofline modeling, PMU/TMA profiling, and compiler/OS co-design.
- **Interactive Hardware Simulators** (`0.25×` / `0.5×` / `1×` / `2×` playback speeds):
  1. 6T SRAM Cell & Sense-Amp Analog/Digital Waveform Explorer
  2. Interactive Address Bit-Slicer & Set-Associative Tag Matcher
  3. Replacement & Write-Policy Engine (LRU, Tree-PLRU, FIFO, SRRIP)
  4. Non-Blocking L1D, MSHR Coalescing & Store-to-Load Forwarding Datapath
  5. **Coherence Suite (Labs 5a–5d + `coherence-lab.html`)**: State-Transition & SWMR Animator, Snooping vs. Directory Hop Visualizer, False-Sharing Line-Ping-Pong Timeline, and CHI Flit & Atomic RMW Tracer
  6. Parallel TLB–Cache VIPT vs. PIPT Pipeline & Virtual Synonym Detector
- **Multi-Level Architectural Quiz**: Filter by engineering tier (`Staff`, `Principal`, `Fellow`) or module (`M1–M6`) with 36 scenarios across rotating question sets and per-question SVG schematic verification.

## Local Development

```bash
npm install
npm run dev
```

Run verification checks:

```bash
npm run typecheck
npm run lint
```

https://s-dileepkumar.github.io/cache/

## Hosting on GitHub Pages

This repository is pre-configured for zero-config static GitHub Pages hosting using relative asset paths (`base: "./"`), so it works under any repository name (`https://<username>.github.io/<repo>/`) or custom domain.

### Automatic Deployment (GitHub Actions)

1. Push this repository to GitHub (`main` branch).
2. In your GitHub repository, open **Settings → Pages → Build and deployment**.
3. Set **Source** to **GitHub Actions**.
4. Every push to `main` runs `.github/workflows/deploy-pages.yml`, builds the standalone static bundle into `./dist`, and publishes it automatically.

### Manual Static Build

To generate the standalone static site locally in `./dist`:

```bash
npm run build:gh-pages
npm run preview:gh-pages
```
