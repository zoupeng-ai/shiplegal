# ShipLegal — 100% Offline Indie Dev & SaaS Launch Legal + Open-Source Attribution Generator

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/Runtime_Dependencies-0-10b981.svg)](./package.json)
[![Live Zero-Upload Workbench](https://img.shields.io/badge/GitHub_Pages-Live_Workbench-2563eb.svg)](https://zoupeng-ai.github.io/shiplegal/)

**Live Zero-Upload Browser Workbench:** https://zoupeng-ai.github.io/shiplegal/

> **Disclaimer (Not Legal Advice):** ShipLegal generates structured, zero-placeholder operational compliance templates and offline open-source attribution notices for indie developers, SaaS builders, and open-source maintainers. Generated templates are provided for informational and operational convenience only and do not constitute formal legal advice.

---

## Core Features / 核心特性

1. **5 Launch-Ready Legal & Compliance Templates (`shiplegal generate`)** — English, Chinese (`zh`), or Bilingual (`both`), Markdown + zero-CDN printable HTML:
   - `PRIVACY_POLICY.md` — Strictly toggles **GDPR (Art. 13–22)**, **CCPA/CPRA**, and **China PIPL (《个人信息保护法》第 17 / 39 / 44–49 条)** clauses by selected regions, with exact sub-processor disclosure tables (`Stripe`, `Paddle`, `Vercel`, `GitHub Pages`, `Cloudflare`, `OpenAI`) and local-only/zero-upload assurances.
   - `TERMS_OF_SERVICE.md` — Product-type-specific clauses (`web-saas`, `mobile-app`, `chrome-extension`, `cli-oss`, `desktop-app`).
   - `REFUND_POLICY.md` — Exact refund window (`0`, `7`, `14`, or `30` days) + billing processor details.
   - `SECURITY.md` — Responsible vulnerability disclosure workflow, response SLAs (48h ack / 5d triage), and safe harbor.
   - `LAUNCH_CHECKLIST.md` — Tailored pre-flight checklist for App Store, Chrome Web Store, Stripe/Paddle, GDPR/PIPL, Product Hunt, and GitHub.
2. **Offline Multi-Ecosystem `THIRD_PARTY_NOTICES.md` Scanner (`shiplegal notices <dir>`)**:
   - Scans `package.json` + `package-lock.json` (`node_modules/`), `requirements.txt`, `pyproject.toml`, `Cargo.toml`, and `go.mod` completely offline.
   - Groups runtime dependencies by ecosystem and flags **Copyleft (`GPL`/`AGPL`/`LGPL`/`SSPL`/`MPL-2.0`)** and **`MISSING_LICENSE` (`UNKNOWN`)** risks before shipping.
3. **Zero-CDN Bilingual Browser Workbench (`docs/index.html`)**:
   - 100% offline client-side workbench with 4 one-click presets, live toggles, pasted manifest scanner, Copy Markdown, Download Standalone HTML, and `@media print` Save-as-PDF.

---

## Quick Start (Node.js 18+, Zero `npm install` Required)

```bash
git clone https://github.com/zoupeng-ai/shiplegal.git
cd shiplegal

# Run all 24 native Node.js tests (zero external dependencies!)
npm test

# Generate a bilingual AI SaaS launch pack (Markdown + Printable HTML)
node bin/shiplegal.mjs generate \
  --preset ai-saas \
  --lang both \
  --regions gdpr,ccpa,pipl \
  --html \
  --out ./legal-pack

# Scan any local project for THIRD_PARTY_NOTICES.md + Copyleft/Unknown license warnings
node bin/shiplegal.mjs notices . --out ./THIRD_PARTY_NOTICES.md
```

---

## Part of the `zoupeng-ai` Local-First Indie & DevTools Suite

- **Portal Hub:** https://zoupeng-ai.github.io/
- **ContractLens:** https://zoupeng-ai.github.io/contractlens/ (Offline Contract & ToS Red-Flag Auditor)
- **InvoiceCraft:** https://zoupeng-ai.github.io/invoicecraft/ (Offline Bilingual Multi-Currency Invoice & Ledger)
- **WorkProof:** https://zoupeng-ai.github.io/workproof/ (Git-to-Client Proof-of-Delivery Generator)
- **AgentGuard / TokenLens / MCPCheck:** AI Coding Security & FinOps Suite
