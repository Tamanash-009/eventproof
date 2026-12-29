<p align="center"><img src="assets/mark.svg" width="82" alt="EventProof mark"></p>

<h1 align="center">EventProof</h1>

<p align="center"><strong>Evidence, not event hype.</strong><br>A private-by-default, offline-capable evidence workbench for community organizers.</p>

<p align="center"><img alt="Version 1.0" src="https://img.shields.io/badge/version-1.0-244f48"><img alt="No runtime dependencies" src="https://img.shields.io/badge/runtime_dependencies-0-244f48"><img alt="Node.js tests" src="https://img.shields.io/badge/unit_tests-14_passed-305b33"></p>

**[Open the live demo →](https://eventproof-phi.vercel.app/)** · No account required.

## App preview

![EventProof evidence ledger on desktop showing the synthetic demo](docs/preview-desktop.png)

*Actual application screenshot with fictional demonstration data.*

## Who it is for and why it matters

| Audience | Problem | What they can do |
| --- | --- | --- |
| Campus technical communities and student club leads | Post-event reports require scattered attendance and evidence records | Document counts and evidence categories without importing attendee names. |
| Meetup and workshop organizers | Missing proof or uncertain media consent can undermine a report | Mark evidence missing or withheld; review what the export excludes. |
| Community program reviewers | A narrative report may omit counting method and evidence status | Receive a portable report with explicit provenance fields and unresolved gaps. |

**Why use it alongside registration tools?** EventProof focuses on post-event documentation, not ticketing or attendance collection. Its source fields, consent gate and report projection encourage an organizer to explain what was recorded, what was withheld and why.

## Product overview

Organizing an event and proving its outcomes are different jobs. EventProof helps an organizer collect aggregate attendance and evidence references, explicitly mark missing or withheld evidence, and generate a transparent post-event report without importing a personal attendee roster.

### Why build this?

Registration and ticketing platforms are valuable for running events. [Meetup's attendee management documentation](https://help.meetup.com/hc/en-us/articles/9389668230541-Manage-attendees-and-track-attendance-for-your-Meetup-event-on-the-web) describes registration and attendance tools organized around attendee records. [Eventbrite's registration and analytics features](https://www.eventbrite.com/features/analytics/) focus on registration, check-ins, sales and analysis. EventProof complements these products with a **local, post-event evidence ledger**, provenance fields, redaction of withheld references, and portable reports. It does not claim to replace an organizer's existing check-in system.

The demo is a fully fictional code clinic with 42 RSVPs, 31 check-ins, three recorded evidence categories, a deliberately withheld media item, and one missing follow-up item. The numbers are examples, not user metrics.

## What you can do

| Workflow | Behavior |
| --- | --- |
| Independent event workspaces | Create, edit and switch events. New workspaces do not overwrite earlier ones. |
| Aggregate counts | Input RSVP and checked-in totals, a counting method, and capture timestamp. Zero is explicit; blanks remain unknown. An attendance ratio over 100% is flagged rather than silently clamped. |
| Evidence checklist | Five delivery, participation, impact, media and follow-up categories accept source references, capture time and a note. Recorded items require a source and timestamp. |
| Consent gate | Recording media requires confirmed consent for this report. Unknown or denied consent can be represented as withheld. No actual images, attendee details or media attachments are stored. |
| Readiness | Distinguishes recorded, missing, withheld and justified not-applicable items. Count changes reopen recorded attendance proof. |
| Exports | Preview exactly what a Markdown report includes, download Markdown and CSV, or use the browser's print-to-PDF dialog. Pending and withheld references/notes are excluded. CSV cells are escaped, with formula-like text neutralized. |
| Local-first PWA | Installable where the browser supports it. The service worker precaches the shell; after the first successful cache installation, the workbench can be reopened offline. |

### Portable report and mobile layout

<table>
  <tr>
    <td width="70%"><img src="docs/preview-report.png" alt="Actual report preview after the synthetic smoke test"></td>
    <td width="30%"><img src="docs/preview-mobile.png" alt="390 pixel viewport mobile evidence ledger"></td>
  </tr>
</table>

## Quick start

Use Node.js 20 or newer. The app has no runtime package dependencies.

```sh
npm test
npm run dev
```

Open <http://127.0.0.1:4176>. Begin with the fictional Code Clinic example or select **New event** to create a fresh workspace.

### Production build

```sh
npm run build
SERVE_ROOT=dist npm run dev
```

The complete static build is in `dist/`. Host it at the root of an HTTPS origin. Vercel can use the included `vercel.json`: the build command is `npm run build` and output directory is `dist`. It requires no environment variables, database, billing integration or model/API key.

## Architecture

![EventProof architecture: organizer workbench validates provenance, counts and consent, stores state locally, and projects redacted reports for local export](docs/architecture.svg)

```mermaid
flowchart LR
  UI["Organizer workbench"] --> M["Deterministic domain logic"]
  M --> V["Validate provenance, counts & consent"]
  V --> S[("Local browser storage")]
  V --> R["Report projection / redaction"]
  R --> D["Markdown · CSV · browser print"]
  W["Service worker + static app shell"] --> UI
```

```text
assets/            Original brand icon, PWA icons
index.html         Semantic application shell
styles.css         Responsive design and print stylesheet
app.js             Views, form interactions, state and local persistence
model.js           State validation, evidence rules and deterministic exports
sw.js              Offline cache and navigation fallback
manifest.webmanifest
build.mjs          Dependency-free production build
dev.mjs            Local static development server
tests/             Unit test suite and optional Chromium workflow
docs/              Actual captured application screenshots and QA notes
vercel.json        Vercel static hosting + response headers
```

## Quality evidence

Run the automated domain tests and build:

```sh
npm test
npm run build
```

The release was tested with **14 passing tests**. Coverage includes invalid events, unknown/zero counts, contradictory counts, provenance requirements, consent rejection, withheld evidence redaction, stale attendance proof, CSV escaping, invalid stored data, and editing without destroying previous evidence.

The end-to-end smoke test uses temporary external developer tooling; it is not a runtime dependency. Run in a Linux environment supported by Chromium's package using Node.js 24 or newer:

```sh
npm install --prefix /tmp/eventproof-browser @sparticuz/chromium@158.0.1 puppeteer-core@26.3.0
EVENTPROOF_BROWSER_MODULES=/tmp/eventproof-browser/node_modules npm run test:browser
```

The browser suite launches the production build locally and verifies:

- Demo and new event separation, count validation, and the warning for attendance exceeding RSVPs.
- Incomplete evidence, consent rejection, withholding, and actual report projection.
- Real downloaded Markdown and CSV content, persisted event state after reload, and workspace switching.
- Mobile menu and no horizontal overflow at 320, 360, 390 and 768 pixels.
- Offline reopen after service worker activation and no browser page errors.

See [the release verification notes](docs/verification.md) for exact scope and limitations.

## Privacy and limitations

- EventProof stores event metadata and organizer-entered references in browser local storage. It does **not** upload attendee names, photographs, evidence files or analytics. Avoid manually entering identifying information or private URLs in any field.
- "Recorded" means the organizer entered a reference; it is not evidence authentication, image inspection, legal consent verification, or proof that an event occurred. References are intentionally text labels; the app does not resolve or test links.
- Withheld and pending category details are excluded from reports, but locally stored notes remain in the browser. Review public summary, event metadata and recorded references before sharing.
- Storage is device/browser/origin specific and may be cleared by browser settings. There is no account sync or workspace backup/import in v1.0. Markdown and CSV are reports, not restorable snapshots.
- Ratio is checked-in / RSVPs, not a verified unique-attendee rate; walk-ins or discrepancies require human review.
- Print / PDF relies on the browser print dialog; standalone PDF generation and physical-device install/launch are not independently verified.
- Content Security Policy, no external runtime services, no API credentials and no authentication reduce the surface area, but this is not a security certification.

## Contributing

Reproduce an issue with a synthetic event and include browser/device details, steps, expected and actual behavior. Useful contributions include keyboard accessibility checks, language/localization improvements, structured backups, and physical PWA installation regression tests. Never include real attendee data or secrets in issues/screenshots.

Built for practical community work. Product choices prioritize privacy, explicit evidence gaps and portable reporting over speculative engagement metrics.
