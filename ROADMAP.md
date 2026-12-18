# Vespar 0.4.0 | 2026-12-18

Phase 4 is complete. The owner reports that Vespar 0.4.0 is working properly. Phase 5 (Groups) remains on hold until the owner explicitly approves it.

All ten organization tasks passed local verification. The owner reported no issues during follow-up testing.

# 19. DEVELOPMENT ROADMAP

## Phase 0 — Planning and documentation

Complete. Workspace inspected and documentation verified.

- [x] Create permanent documentation.
- [x] Preserve the complete project specification.
- [x] Establish development rules.
- [x] Establish the roadmap.
- [x] Document architectural recommendations.
- [x] Document design requirements.
- [x] Establish testing expectations.
- [x] Record outstanding decisions.

## Phase 1 — Project foundation

Authorized. Offline Vite and TypeScript build verified. Svelte intentionally removed by the owner.

- [x] Initialize Git repository if needed.
- [x] Configure TypeScript.
- ~~Configure Svelte.~~ Intentionally removed on 2026-12-18.
- [x] Configure Vite.
- [x] Configure Manifest V3.
- [x] Establish directory structure.
- [x] Configure linting and formatting.
- [x] Configure testing.
- [x] Establish build and development commands.
- [x] Verify local Chrome installation.
- [x] Verify production build.

## Phase 2 — Interactive visual prototype

Interactive demo delivered for review. Visual design approved.

- [x] Implement centralized design tokens.
- [x] Implement dark purple pearl theme.
- [x] Build extension popup.
- [x] Build header.
- [x] Build navigation.
- [x] Build search.
- [x] Build streamer cards.
- [x] Build right-click menus.
- [x] Build sorting controls.
- [x] Build favorites and pinned interactions.
- [x] Build group management interface.
- [x] Build settings page.
- [x] Implement interface animations.
- [x] Implement all relevant empty and loading states.
- [x] Generate realistic mock channel data.
- [x] Simulate at least 100 followed channels.
- [x] Simulate live and offline transitions.
- [x] Test interface interactions.
- [x] Perform visual quality audit.
- [x] Obtain design approval before real Twitch integration.

## Phase 3 — Twitch integration

Implementation complete. The owner reports normal live account use. See TESTING.md for outstanding live checks.

- [x] Register Twitch developer application with user authorization.
- [x] Configure OAuth redirects.
- [x] Implement Twitch connection.
- [x] Implement Twitch disconnection.
- [x] Implement token validation.
- [x] Implement account reconnection.
- [x] Fetch followed channels.
- [x] Fetch followed live streams.
- [x] Fetch channel metadata.
- [x] Implement pagination.
- [x] Implement API caching.
- [x] Implement API error handling.
- [x] Replace mock data in production.

- [x] Confirm live account use through the owner’s report.
- [x] Owner verified live disconnect.
- [x] Owner verified live reconnect.

## Phase 4 — Streamer organization

Complete. Local verification passed and the owner reported successful use.

- [x] Implement persistent favorites.
- [x] Implement persistent pinned channels.
- [x] Implement pinned ordering.
- [x] Implement advanced sorting.
- [x] Implement multi-level sorting.
- [x] Implement searching.
- [x] Implement filtering.
- [x] Implement hidden channels.
- [x] Complete channel context menu.
- [x] Validate preference persistence.

## Phase 5 — Groups

On hold by owner request. No Phase 5 work is authorized.

- [ ] Implement group creation.
- [ ] Implement group editing.
- [ ] Implement group deletion.
- [ ] Implement group colors and icons.
- [ ] Implement membership management.
- [ ] Implement multiple group membership.
- [ ] Implement drag-and-drop ordering.
- [ ] Implement group-specific sorting.
- [ ] Implement live member counts.
- [ ] Implement bulk management.

## Phase 6 — Background services

Requires paginated live data and durable storage.

- [ ] Implement service worker monitoring.
- [ ] Implement Chrome alarms.
- [ ] Implement refresh modes.
- [ ] Implement live transition detection.
- [ ] Implement broadcast deduplication.
- [ ] Implement cache recovery.
- [ ] Implement toolbar live count.
- [ ] Test service worker suspension.
- [ ] Test browser restarts.
- [ ] Test sleep and wake behavior.
- [ ] Test network interruption recovery.

## Phase 7 — Notifications

Requires verified broadcast transitions.

- [ ] Implement notification settings.
- [ ] Implement desktop notifications.
- [ ] Implement individual rules.
- [ ] Implement group rules.
- [ ] Implement quiet hours.
- [ ] Implement cooldowns.
- [ ] Implement duplicate prevention.
- [ ] Implement notification click behavior.
- [ ] Implement supported notification sounds.
- [ ] Test notification edge cases.

## Phase 8 — Automatic opening

Requires broadcast tracking and quiet hours.

- [ ] Implement per-channel auto-open.
- [ ] Implement global automation settings.
- [ ] Implement background tab creation.
- [ ] Implement duplicate tab prevention.
- [ ] Implement broadcast ID tracking.
- [ ] Implement startup preferences.
- [ ] Implement simultaneous tab limits.
- [ ] Implement quiet-hour integration.
- [ ] Verify manually closed tabs remain closed.
- [ ] Test automation edge cases.

## Phase 9 — Customization and polish

Requires working popup, settings and automation.

- [ ] Implement compact mode.
- [ ] Implement appearance controls.
- [ ] Implement stream previews.
- [ ] Implement configuration backup.
- [ ] Implement configuration restoration.
- [ ] Implement storage migrations.
- [ ] Improve accessibility.
- [ ] Refine animations.
- [ ] Refine loading states.
- [ ] Perform final visual audit.

## Phase 10 — Quality assurance

Exercise the integrated production build.

- [ ] Complete unit testing.
- [ ] Complete integration testing.
- [ ] Complete browser testing.
- [ ] Complete regression testing.
- [ ] Complete security review.
- [ ] Complete privacy review.
- [ ] Complete permission audit.
- [ ] Complete performance profiling.
- [ ] Complete memory usage testing.
- [ ] Complete large-following-list testing.
- [ ] Validate production package.
- [ ] Resolve release-blocking issues.

## Phase 11 — Release preparation

Requires QA sign-off and separate submission approval.

- [ ] Finalize application name.
- [ ] Finalize branding.
- [ ] Create application icons.
- [ ] Create Chrome Web Store screenshots.
- [ ] Create promotional assets.
- [ ] Write store description.
- [ ] Write privacy policy.
- [ ] Document permission justifications.
- [ ] Prepare GitHub repository.
- [ ] Configure automated release packaging.
- [ ] Prepare installation documentation.
- [ ] Generate clean release ZIP.
- [ ] Obtain explicit publishing authorization.
- [ ] Submit for Chrome Web Store review.

## Phase 12 — Future development

Optional after core release. Reassess each item independently.

- [ ] Smart groups.
- [ ] Chrome side panel.
- [ ] Optional viewing statistics.
- [ ] Game change notifications.
- [ ] Favorite games.
- [ ] Advanced notification customization.
- [ ] Investigate Twitch EventSub.
- [ ] Investigate optional Aetheris integration.
- [ ] Investigate additional browser support.

---

## Superseded status history

2026-12-18 · 0.3.1. Owner verified live disconnect. Live reconnect remains pending. Disconnected Twitch Account shows Connect only. The worker supplies the public Client ID. Demo controls moved to About. Phase 4 remains on hold.

---

# Vespar 0.3.0 · 2026-12-18

Phases 1–3 implemented. The owner reports successful live Twitch use. **Phase 4 is on hold pending explicit approval.**

### Earlier status entries

2026-12-18 · 0.2.3 Phase 2. Native toolbar dropdown restored per user request. Removed standalone window handler. Inline icon sprite and render cards after document load. Verified pinned dropdown and click-away dismissal in installed Brave. Both browser audits and 11 unit tests passed. Await design approval.

2026-12-18 · 0.2.2 Phase 2. Reproduced unresponsive native popup in installed Brave. static/toolbar.js now opens or focuses a separate compact window on toolbar click. Reloaded in place and verified pinned click rendered 18 demo channels in the actual profile. Visual approval pending.

2026-12-18 · Phase 2 popup-only correction. Load dist. Removed loadable static manifest, stabilized asset paths and sized the popup to the available height. Isolated action.openPopup checks showed the footer at 516/516 px in Brave and 510/510 px in Chrome. Personal profile unverified. Await toolbar retest.

2026-12-18 · Phase 2 maintenance · 0.2.1 startup and bug-report pass verified. Visual approval still outstanding. Phase 3 blocked.
