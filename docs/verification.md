# EventProof v1.0 release verification

Date: 29 December 2026 (India local time).

## Reproduced

- Node.js 24.24.0: `npm test` — 14 tests passed.
- `npm run build` — static asset tree copied and all required inputs present.
- `node --check app.js`, `node --check model.js` — passed.
- Optional Linux Chromium 158.0.1 + Puppeteer Core 26.3.0, production static output served on localhost: browser smoke workflow passed.
- Actual downloaded .md and .csv files inspected by test; six CSV lines (header and five evidence rows). Withheld synthetic private-reference markers absent from both, and summary correctly present in Markdown.
- Responsive check at 320, 360, 390, 768 CSS px and mobile menu open/close passed.
- Service worker activation, offline reload and retained workspace navigation passed.
- No runtime page errors reported by the browser test.
- Desktop, mobile and report images in this directory were captured in the executing browser, not mockups.

- Public production URL https://eventproof-phi.vercel.app/ returned HTTP 200 to an unauthenticated request, with the intended Content Security Policy and manifest. Cloud browser opened the fictional ledger, then verified its report preview and withheld-media redaction.

## Not independently tested

Physical Android/iOS installation or standalone launch, all devices/browser engines, screen-reader/manual keyboard audit, printer/PDF driver output. No third-party identity, consent verification or evidence authenticity is provided. All observed event data was synthetic.
