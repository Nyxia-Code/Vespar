# Vespar 0.4.0 | 2026-12-18

Brand spelling corrected to Vespar. Keep legacy storage keys for continuity. Twitch portal already correct per owner. Build, 20 tests and Chrome and Brave UI audits passed.

Phase 4 is complete. The owner reports that Vespar 0.4.0 is working properly. Phase 5 (Groups) remains on hold until the owner explicitly approves it.

Added combined filters, secondary sorting controls, hidden-channel recovery and safer concurrent preference edits. Improved pin ordering, nickname search and channel menus. No OAuth or permission changes.

## Earlier records (superseded where inconsistent)

2026-12-18 · 0.3.1. Owner verified live disconnect. Live reconnect remains pending. Disconnected Twitch Account shows Connect only. The worker supplies the public Client ID. Demo controls moved to About. Phase 4 remains on hold.

---

2026-12-18 · Vespar 0.3.0

The owner reported successful live Twitch account use. Updated the verification record and retained the Phase 4 hold. Documentation only, with no new build.

Phase 3. Added Twitch public-client OAuth, scoped follow data, live streams, avatars, session handling, manual refresh, caching, per-account isolation and error states. Demo is opt-in. Removed Svelte requirement by owner decision.

---

2026-12-18 · Svelte retry blocked. Registry ping and package lookup returned ENOTFOUND registry.npmjs.org in the sandbox. Offline resolution returned ENOTCACHED for @sveltejs/vite-plugin-svelte. Baseline watch and production builds in an isolated copy, strict TypeScript, 11 tests and Chrome UI audit passed on unchanged 0.2.3. Rollback tag phase1-pre-svelte-77711c1. Resume after local dependency installation. Roadmap remains unchanged.

2026-12-18 · 0.2.3 Phase 2. Native toolbar dropdown restored per user request. Removed standalone window handler. Inline icon sprite and render cards after document load. Verified pinned dropdown and click-away dismissal in installed Brave. Both browser audits and 11 unit tests passed. Await design approval.

2026-12-18 · 0.2.2 Phase 2. Reproduced unresponsive native popup in installed Brave. static/toolbar.js now opens or focuses a separate compact window on toolbar click. Reloaded in place and verified pinned click rendered 18 demo channels in the actual profile. Visual approval pending.

2026-12-18 · Phase 2 popup-only correction. Load dist. Removed loadable static manifest, stabilized asset paths and sized the popup to the available height. Isolated action.openPopup checks showed the footer at 516/516 px in Brave and 510/510 px in Chrome. Personal profile unverified. Await toolbar retest.

2026-12-18 · 0.2.1 · Corrected blank startup and recovery, hidden counts, dialogs, preview state persistence, settings input and account navigation, imported data, accessibility and packaging. Added Brave coverage. No Twitch integration.

2026-12-17 · 0.2.0. Added unpacked Chrome prototype, sorting, manual transitions, group editing, channel rules, simulated states, settings, local backup, tests and install guide. Adjusted card spacing and varied avatar art after screenshot review.

---

# Changelog

## 2026-12-17 · Phase 0

Preserved the original v1.0 plan and established the live roadmap, development rules, proposed architecture, design guidance, testing criteria, decision log, backlog and session handoff. Documentation only.
