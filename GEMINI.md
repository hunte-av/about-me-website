# PCB Portfolio — Persistent Project Context

## Tech Stack
- **Build & Runtime:** Vite 6+, React 19, TypeScript 5, Tailwind CSS v4 (`@tailwindcss/vite`)
- **Motion & Physics:** `motion` (`motion/react`) spring physics + `useMotionValue`/`useSpring`/`useTransform`
- **Icons:** `@phosphor-icons/react`
- **Audio:** Native Web Audio API synthesizer (`src/utils/soundEngine.ts`)

## Photorealistic Layered Architecture (1344×756 16:9)
- `public/assets/motherboard-base.jpg` — Approved photorealistic emerald-green FR-4 standalone motherboard (VRM heatsink, copper heatpipe, LGA-1700 CPU, bare black DDR5 RAMs, bare black M.2 NVMe SSD, QFP-64 BIOS, CR2032 CMOS battery, BATT_CONN 15.4V + PWR_OK LED, red DIP switch + POST Debug LED)
- `public/assets/{cpu,ram1,ram2,ssd,bios,cmos,fan-rotor}.png` — Pixel-exact hardware cutouts layered on top of hidden underlying sockets
- `src/data/portfolioData.ts` — Full bilingual (`tr` / `en`) portfolio dataset across all 9 modules (`cpu`, `ram-1`, `ram-2`, `ssd`, `bios`, `cmos`, `battery`, `io`, `fan`)
- `src/components/HardwareComponents.tsx` — Seamless spinning real fan rotor, interactive TR/EN + SFX red DIP switch, live 2-digit 7-segment POST LED, and ejectable hardware cutouts with dynamically revealed gold edge pins (hidden when seated!) and underlying sockets
- `src/components/PcbTracesLayer.tsx` — 1344×756 SVG signal flow overlay aligned with real PCB bus traces
- `src/components/ComponentModal.tsx` — Opposite-side bilingual hardware datasheet drawers
- `src/App.tsx` — Exact 1344×756 scaled zero-scroll motherboard stage with 3D hover tilt, BIOS POST sweep, ESC snap-back, and accessible bottom dock
