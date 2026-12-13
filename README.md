# Profile Showcase — Vu Vo Hoang (`https://profile.hexbox.vn`)

Interactive 3D distributed systems and AI platform architecture showcase for **Vu Vo Hoang** (Senior Software Engineer, 8+ years, Ho Chi Minh City, Vietnam).

Built as a static WebGL application (`apps/web`) with zero custom backend API: it renders a **7-Tier CNC Hardware Stack (`T1`–`T7`)** across **14 continuous scroll-driven sessions (`S01`–`S14`)** using demand-driven rendering (`frameloop="demand"`, 0 idle WebGL draw calls) and connects directly to an isolated `profile-assistant` agent over gRPC-Web (`/copilot.v1.ChatService/Stream`) proxied by Nginx.

## Architecture Overview

- `content/`: Approved public profile data (`profile.json`, `cv-template.json`, `qa-policy.json`).
- `apps/web/`: Static `Vite` + `React 19` + `TypeScript` + `Three.js` / `@react-three/fiber` + `Tailwind CSS` application featuring:
  - Full-bleed unboxed widescreen editorial typography (`1440px` to `3440px`) with 2-column architectural breakdown grids and responsive mobile bottom-sheet layout.
  - 7 physical CNC tiers (`T1` Edge Mesh Chassis, `T2` Polyglot Persistence, `T3` Broker Messaging Bus, `T4` Stream Ingestion Rotor, `T5` 4-Blade Polyglot Compute Bay, `T6` Hybrid Grounding Matrix, `T7` Control Plane & X-Ray Canopy).
  - Direct gRPC-Web streaming client (`apps/web/src/lib/copilotClient.ts`) with runtime configuration (`apps/web/public/copilot-runtime.json`) and browser-native A4 printable CV builder (`apps/web/src/lib/cvPrintBuilder.ts`).
- `deploy/k8s/`: Kubernetes manifests for the `profile` namespace (`profile-web` Nginx static proxy to MinIO `profile-site` + `/copilot.v1.ChatService/` gRPC-Web proxy, plus Traefik TLS Ingress).
- `tools/`: Automated verification gates (`gates.sh`, `check-no-comments.mjs`, `check-privacy-leaks.mjs`, `check-gemini-only.mjs`).

## Local Development & Verification

```bash
npm ci
npm run build
./tools/gates.sh
```

`./tools/gates.sh` enforces four automated repository gates:
1. TypeScript typecheck & Vite production bundle (`npm run build`)
2. Zero-comment AST check across all `.ts` / `.tsx` sources (`tools/check-no-comments.mjs`)
3. Privacy, credential, and copy-hygiene scanner (`tools/check-privacy-leaks.mjs`)
4. Direct-Copilot-Only AI boundary check (`tools/check-gemini-only.mjs`)
