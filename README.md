# Profile Showcase — Vu Vo Hoang (`https://profile.hexbox.vn`)

Interactive 3D distributed systems and applied AI engineering profile for **Vu Vo Hoang** (Senior Software Engineer, 8+ years, Ho Chi Minh City, Vietnam).

Built as a static WebGL application (`apps/web`) with zero custom backend API: it renders an industrial **42U Open Modular Server Rack (`01`–`16`)** with brushed titanium EIA-310 posts, 16 distinct hot-swap sled bays, internal etched PCBs/heatsinks, and a glowing rear violet `Backplane Bus Spine` navigated via a `CatmullRomCurve3` scroll-guided camera tour over a transparent WebGL canvas (`frameloop="demand"`, 0 idle WebGL draw calls) and connects directly to an isolated `profile-assistant` agent over gRPC-Web (`/copilot.v1.ChatService/Stream`) proxied by Nginx.

## Architecture Overview

- `content/`: Approved public profile data (`profile.json`, `cv-template.json`, `qa-policy.json`).
- `apps/web/`: Static `Vite` + `React 19` + `TypeScript` + `Three.js` / `@react-three/fiber` + `Tailwind CSS` application featuring:
  - `hexbox.vn` dark zinc palette (`#09090b` base, `.dot-grid`, `#8b5cf6` / `#a78bfa` violet accents) with transparent WebGL compositing and responsive mobile Peek/Expanded bottom sheet.
  - 42U open modular server rack with 16 navigable hot-swap sleds (`01` U42–U41 Rack Overview through `16` U02–U01 Career & Direct Connect), hot-swap `+Z` slide-out, vertical/staggered `EXPLODE`, and translucent cover `X-RAY` modes.
  - Direct gRPC-Web streaming client (`apps/web/src/lib/copilotClient.ts`) with `localStorage` session persistence (`profile.chat.session.v1`) and client-side binary 2-page A4 Lato PDF CV generator (`apps/web/src/lib/cvPdfCore.ts`).
- `deploy/k8s/`: Kubernetes manifests for the `profile` namespace (`profile-web` Nginx static proxy to MinIO `profile-site` + `/copilot.v1.ChatService/` gRPC-Web proxy, plus Traefik TLS Ingress).
- `tools/`: Six automated verification gates orchestrated by `tools/gates.sh` (build/typecheck, zero-comment AST, privacy/copy hygiene, direct-Copilot boundary, clean 2-page PDF, and 64-state mobile + desktop verification).

## Local Development & Verification

```bash
npm ci
npm run build
bash tools/gates.sh
```

`tools/gates.sh` enforces six automated repository gates:
1. Vite production bundle & TypeScript typecheck (`tsc --noEmit`)
2. Zero-comment AST check across all `.ts` / `.tsx` sources (`tools/check-no-comments.mjs`)
3. Privacy, credential, banned legacy copy, and palette hygiene scanner (`tools/check-privacy-leaks.mjs`)
4. Direct-Copilot-Only AI boundary check (strict `/copilot.v1.ChatService/Stream` enforcement)
5. Clean 2-page A4 Lato PDF metadata and artifact verification (`tools/verify-cv-pdf.mjs`)
6. Real-pixel 64-state mobile framing + mobile `EXPLODE`, desktop 16-sled tour, hot-swap slide-out, `frameloop="demand"` idle draw check, `X-RAY`, theme, favicon, and chat reload persistence gate (`tools/verify-mobile-ui.mjs`)
