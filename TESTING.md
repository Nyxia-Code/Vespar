# Vespar 0.4.0 | 2026-12-18

Brand spelling corrected to Vespar. Keep legacy storage keys for continuity. Twitch portal already correct per owner. Build, 20 tests and Chrome and Brave UI audits passed.

Phase 4 is complete. The owner reports that Vespar 0.4.0 is working properly. Phase 5 (Groups) remains on hold until the owner explicitly approves it.

Strict build and 20 tests passed. Isolated Chrome and Brave UI audits passed with simulated data, including filters, hidden recovery and preference persistence. Native popup footer fit at 510 px in Chrome and 516 px in Brave. Live reconnect was owner-tested before this build. The owner reported successful general use after the update. Individual live scenarios were not reported separately.

## Earlier records (superseded where inconsistent)

2026-12-18 · 0.3.1. Owner verified live disconnect. Live reconnect remains pending. Disconnected Twitch Account shows Connect only. The worker supplies the public Client ID. Demo controls moved to About. Phase 4 remains on hold. Strict build, 16 tests and Chrome and Brave UI audits passed. Verified the Connect message with a simulated cancellation.

---

2026-12-18 · Vespar 0.3.0

Owner-reported result — the live Twitch account appears to work correctly. This confirms ordinary account use. Exact follow counts, manual refresh, token expiry, disconnect and reconnect were not separately reported. No new runtime tests were performed during this documentation update.

Strict TypeScript, development watch and production builds passed. 16 Node tests passed. Chrome and Brave isolated unpacked browser audits passed, including default public Client ID, redirect, connected cache, escaped untrusted fields, demo regression and pinned-channel ordering. Native action.openPopup rendered the disconnected state in both browsers. Mock tests covered PKCE, callback rejection, token isolation, sender checks, scope and identity validation, refresh, revocation, pagination, cache and failure handling. 2,100 synthetic follows sorted in about 9 ms in one Node run, excluding rendering and network. No secrets or personal profile data in the ZIP.

---

2026-12-18 · Svelte retry blocked. Registry ping and package lookup returned ENOTFOUND registry.npmjs.org in the sandbox. Offline resolution returned ENOTCACHED for @sveltejs/vite-plugin-svelte. Baseline watch and production builds in an isolated copy, strict TypeScript, 11 tests and Chrome UI audit passed on unchanged 0.2.3. Rollback tag phase1-pre-svelte-77711c1. Resume after local dependency installation. Roadmap remains unchanged.

2026-12-18 · 0.2.3 Phase 2. Native toolbar dropdown restored per user request. Removed standalone window handler. Inline icon sprite and render cards after document load. Verified pinned dropdown and click-away dismissal in installed Brave. Both browser audits and 11 unit tests passed. Await design approval.

2026-12-18 · 0.2.2 Phase 2. Reproduced unresponsive native popup in installed Brave. static/toolbar.js now opens or focuses a separate compact window on toolbar click. Reloaded in place and verified pinned click rendered 18 demo channels in the actual profile. Visual approval pending.

2026-12-18 · Phase 2 popup-only correction. Load dist. Removed loadable static manifest, stabilized asset paths and sized the popup to the available height. Isolated action.openPopup checks showed the footer at 516/516 px in Brave and 510/510 px in Chrome. Personal profile unverified. Await toolbar retest.

2026-12-18 · 0.2.1 · Strict full-app TypeScript and production build passed. 11/11 Node tests passed. Isolated Chrome and Brave unpacked runs passed source rejection, corrupt storage recovery, synthetic error and reset, preview screens, refresh under warnings, malformed hash, canceled deletion, invalid import, hidden counts, pin movement, navigation and persistence. Manual toolbar, audio, clipboard and non-Windows checks remain. Browser screenshots now go to artifacts/.

2026-12-17 · Vespar 0.2.0. npm run build passed syntax, strict model type checking and Vite bundling. npm test passed 4/4 including 15 sort modes, priority, search, hiding and 240 rotations. Playwright loaded dist as an enabled unpacked extension in isolated Chrome 159.0.8154.60 and exercised extension URLs at popup and settings sizes. Verified live/following counts, drag ordering, sorting control, search, right-click/Escape, nickname reload, favorites, group creation, refresh, compact mode. Eleven alternate states passed nonempty render smoke checks only. Inspected popup, menu and appearance screenshots. Adjusted layout and avatar variety, then reran browser checks.

Run audit.cjs with NODE_PATH pointing to the installed Playwright dependency directory. No personal profile changes. Manual verification pending for actual toolbar placement, OS scaling, clipboard, middle click, audio, imports and full accessibility. No live Twitch or background testing. Settings for future automated behavior save locally. Manual refresh alone drives transitions. Lint covers syntax and model types, formatting normalizes whitespace.

---

# Verification log

2026-12-17 · Phase 0. Check ten nonempty files, original UTF-8 content, all 24 sections and roadmap parity. No extension exists yet. Runtime, build and browser tests pending.

For Phase 2 use deterministic fixtures. For later regression tests replay offline → broadcast A → worker restart → A → offline → B. Expect one eligible action of each type per broadcast, no reopening after manual closure and no false offline transition on failed fetches. Record browser version, inputs, expected and actual results.

# 20. TESTING REQUIREMENTS

Maintain automated tests wherever practical.

Test application behavior using simulated Twitch API responses so
development does not depend on actual streamers going live.

## Required simulation scenarios

- Zero followed channels.
- Zero live channels.
- One live channel.
- 100 followed channels.
- 1,000 followed channels.
- Extremely long stream titles.
- Missing profile pictures.
- Missing game information.
- Duplicate API results.
- Multiple pages of API data.
- A streamer going live.
- A streamer going offline.
- A streamer briefly disconnecting.
- Multiple streamers going live simultaneously.
- Twitch API timeout.
- Twitch rate limiting.
- Expired access token.
- Revoked authorization.
- Browser restart.
- Service worker restart.
- Corrupted application preferences.
- Invalid imported configuration.
- Switching Twitch accounts.
- Streamer username changes.

## Quality gates

Before marking a phase complete:

1. Verify that the project builds successfully.
2. Verify TypeScript checks.
3. Verify relevant automated tests.
4. Verify implemented features against acceptance criteria.
5. Inspect applicable interface changes visually.
6. Check for regressions.
7. Check for unexpected console errors.
8. Update project documentation.
9. Document any remaining limitations.

Do not mark untested functionality as verified.

Maintain separate records for automated tests, manual tests,
and outstanding user-side verification.

---

# 21. PERFORMANCE OBJECTIVES

The extension should be lightweight enough to remain installed and
running during gaming, streaming, and normal browsing.

Prioritize:

- Minimal idle CPU usage.
- Low background memory usage.
- Fast popup opening.
- Immediate cached-data rendering.
- Efficient Twitch API usage.
- No unnecessary background loops.
- No excessive network requests.
- No accumulating memory leaks.
- Efficient rendering of large channel lists.
- Lazy loading of images and thumbnails.
- Efficient event listener cleanup.

Establish measurable performance baselines during development.

Investigate virtualized lists if profiling demonstrates a need.

Avoid optimizing prematurely at the expense of maintainability.

---
