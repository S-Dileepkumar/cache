# Silicon Trenches — Cache & Memory Technical Reference Manual

Interactive, first-principles Computer Architecture reference manual covering **62 topics across 6 modules**, **6 hardware simulators with adjustable playback speed**, and a **multi-level architectural quiz with immediate SVG schematic verification**.

## Features

- **62 Autonomous Engineering Chapters (Modules 1–6)**: 6T SRAM cell physics, DRAM row buffers, set-associativity, replacement & write policies, MSHRs & Store Buffers, AMBA CHI coherence (MOESI/MESIF), NUCA, VIPT/PIPT aliasing, TLBs, and TSO/ARMv8 memory consistency models.
- **6 Interactive Simulators** (`0.25×` / `0.5×` / `1×` / `2×` playback speeds):
  1. 6T SRAM Cell & Sense-Amp Analog/Digital Waveform Explorer
  2. Interactive Address Bit-Slicer & Set-Associative Tag Matcher
  3. Replacement & Write-Policy Engine (LRU, Tree-PLRU, FIFO, SRRIP)
  4. Non-Blocking L1D, MSHR Coalescing & Store-to-Load Forwarding Datapath
  5. 4-Core AMBA CHI Virtual-Channel Flit & MOESI/MESIF Coherence Workbench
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
