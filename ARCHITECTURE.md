# Vespar 0.4.0 | 2026-12-18

Phase 4 is complete. The owner reports that Vespar 0.4.0 is working properly. Phase 5 (Groups) remains on hold until the owner explicitly approves it.

Channel preferences use stable Twitch IDs within each account. Concurrent list edits merge against the original snapshot. Search and filters run locally. Sort preferences persist while filters reset on tab changes.

## Earlier records (superseded where inconsistent)

2026-12-18 · 0.3.1. Owner verified live disconnect. Live reconnect remains pending. Disconnected Twitch Account shows Connect only. The worker supplies the public Client ID. Demo controls moved to About. Phase 4 remains on hold.

---

2026-12-18 · Vespar 0.3.0

The owner reports the live Twitch connection works with the current public-client integration. Keep the existing redirect and token storage design. No architectural changes were made.

Native TypeScript, Vite, HTML and CSS. src/worker.ts serializes extension-only requests, owns OAuth and stores credentials in trusted chrome.storage.local. src/twitch.ts implements public-client PKCE S256, OAuth state and callback checks, session validation at startup and every 55 minutes, refresh, revocation and paginated Helix requests. src/account.ts binds snapshots to the UI. Account preferences use independent localStorage keys. Responses cache for 60 seconds, follow metadata for 15 minutes and avatars for up to one day. Manual refresh refetches follows. Failed requests retain the last complete snapshot unless authorization expires. No account server. Local credentials are separate from backups but are not independently encrypted.

---

2026-12-18 · 0.2.3 Phase 2. Native toolbar dropdown restored per user request. Removed standalone window handler. Inline icon sprite and render cards after document load. Verified pinned dropdown and click-away dismissal in installed Brave. Both browser audits and 11 unit tests passed. Await design approval.

2026-12-18 · 0.2.2 Phase 2. Reproduced unresponsive native popup in installed Brave. static/toolbar.js now opens or focuses a separate compact window on toolbar click. Reloaded in place and verified pinned click rendered 18 demo channels in the actual profile. Visual approval pending.

2026-12-18 · 0.2.1 supersedes prior layout. Strict TypeScript covers app.ts, model.ts and state.ts. static/ contains the manifest and icons. Only dist combines manifest and compiled assets. Schema 1 normalizes legacy preferences and merges independently changed top-level keys. Concurrent changes to the same field still use last write wins.

Current 0.2.0 implementation uses src/model.ts for fixtures, deterministic ordering and transitions. src/app.js renders popup.html and settings.html with shared style.css. Extension localStorage key vesper persists mock data across both surfaces. No permissions, worker, API or credentials. Vite bundles into dist. The proposed architecture below remains the target.

---

# Proposed architecture

No dependencies installed or versions selected. The popup and settings share typed models. The worker validates the account, pages through Helix, merges metadata by channel ID and compares complete snapshots. Preserve the last good state on failure. Persist broadcast decisions before repeated alarms can trigger duplicate actions. Views observe storage changes.

Proposed local schema per Twitch account

- schemaVersion and settings for migrations and global defaults
- channels[channelId] for follow metadata, pin position, favorite, hidden and automation rules
- groups[groupId] for ordered member IDs and overrides
- live[channelId] for broadcast ID, start time and current metadata
- actions[broadcastId] for separate notification and tab outcomes

Keep credentials separate from exports. Audit identity, storage, alarms, notifications, Twitch hosts and tab lookup access against actual calls before requesting permissions.

# 4. TECHNICAL STACK

Recommended development stack:

- Chrome Manifest V3
- TypeScript
- Svelte
- Vite
- Custom CSS
- Lucide SVG icons
- Twitch Helix API
- Twitch OAuth
- Chrome Identity API
- Chrome Storage API
- Chrome Alarms API
- Chrome Notifications API
- Chrome Tabs API
- Chrome Extension Service Worker
- Vitest
- Playwright
- GitHub
- GitHub Actions

Use current stable, mutually compatible versions.

Verify official documentation before implementing version-sensitive
functionality.

Avoid introducing React, Electron, server infrastructure, external
databases, or additional frameworks without a demonstrated need.

Bundle all executable application code locally.

Do not depend on remote JavaScript, runtime CDN scripts, or externally
hosted executable code.

---

# 14. TWITCH INTEGRATION

Use Twitch's official Helix API.

Do not rely on scraping Twitch website content for functionality
available through supported APIs.

## Initial Twitch authorization scope

user:read:follows

Request additional permissions only when a documented feature
requires them.

## Authentication

Use Chrome Identity API and an appropriate Twitch-supported OAuth
flow for a standalone public client.

Verify current official Twitch authentication requirements before
implementation.

Requirements:

- Connect through Twitch's official authorization interface.
- Never collect Twitch passwords.
- Never embed a Twitch client secret.
- Validate OAuth state.
- Validate redirect destinations.
- Maintain secure token handling.
- Validate authorization on startup and hourly as required by Twitch.
- Handle revoked tokens.
- Handle expired tokens.
- Provide clear reconnect functionality.
- Revoke authorization when appropriate during disconnect.
- Never log sensitive authentication credentials.

Determine and document the development and production OAuth redirect
URLs and extension ID requirements.

Keep testing possible before Chrome Web Store registration.

## Required Twitch data

Retrieve and maintain:

- Connected Twitch user information.
- Followed channels.
- Follow timestamps.
- Currently live followed channels.
- Stream IDs.
- Stream titles.
- Game IDs.
- Game names.
- Viewer counts.
- Stream start timestamps.
- Profile pictures.
- Stream thumbnails.
- Stream languages.

Support API pagination.

Correctly handle users following hundreds or thousands of channels.

Avoid repeatedly downloading unchanged channel information.

---

# 15. BACKGROUND MONITORING

Use Manifest V3-compatible background processing.

The extension must continue monitoring while its popup is closed,
subject to Chrome's background execution limitations.

## Refresh modes

| Mode | Target interval |
|---|---|
| Performance | 30 seconds |
| Balanced | 60 seconds |
| Efficiency | 2 minutes |
| Battery saver | 5 minutes |
| Manual | On demand |

Balanced should be the default.

Respect Chrome's supported alarm intervals and Twitch's rate limits.

## Monitoring requirements

- Cache successful Twitch responses.
- Display cached information immediately when opening the popup.
- Update information in the background.
- Prevent overlapping refresh requests.
- Handle pagination correctly.
- Implement retry logic with exponential backoff.
- Respect API rate-limit headers.
- Detect stale data.
- Preserve previous successful results during temporary failures.
- Persist relevant state across service worker suspension.
- Reconcile browser startup and wake events.

Separate followed-channel metadata refreshes from live-status refreshes.

Calculate stream uptime locally using Twitch's stream start timestamp.

Do not make additional network requests simply to update uptime.

## Live detection

Implement a reliable broadcast state management system using:

- Twitch user ID.
- Stream ID.
- Stream start time.
- Previous confirmed live state.
- Last successful refresh.
- Last notification.
- Last automatic opening.
- Relevant cooldowns.

Do not treat missing data from incomplete or failed requests as a
confirmed offline transition.

Investigate Twitch EventSub for a future release if it can provide
meaningful improvements without unnecessary infrastructure.

---

# 16. STORAGE AND PRIVACY

Use local-first storage through supported Chrome APIs.

Maintain account-specific preferences.

Suggested storage categories:

- Application settings.
- Connected account metadata.
- Channel preferences.
- Pinned ordering.
- Favorites.
- Group definitions.
- Group memberships.
- Notification preferences.
- Auto-open preferences.
- Cached stream information.
- Broadcast history required for deduplication.
- Optional activity history.
- Storage schema version.

Keep credentials isolated from normal configuration data.

Restrict sensitive storage access appropriately.

Exclude sensitive data from:

- Configuration exports.
- Diagnostic reports.
- Console logs.
- Error messages.
- Test fixtures.
- Git commits.

## Privacy principles

- No mandatory external backend.
- No advertising.
- No analytics by default.
- No sale of user data.
- No unnecessary browsing history collection.
- No unnecessary website access.
- No collection of Twitch passwords.
- No embedded client secrets.
- No unnecessary third-party services.

Use the minimum Chrome permissions necessary.

Document the purpose of every requested permission.

---

# 18. RECOMMENDED PROJECT STRUCTURE

Use a modular project structure similar to the following.

Adapt it when justified by the chosen build system.

project/
├── AGENTS.md
├── PROJECT_PLAN.md
├── ROADMAP.md
├── ARCHITECTURE.md
├── DESIGN_SYSTEM.md
├── CHANGELOG.md
├── CONTEXT.md
├── DECISIONS.md
├── TESTING.md
├── BACKLOG.md
├── package.json
├── tsconfig.json
├── vite.config.ts
├── public/
│   ├── icons/
│   ├── fonts/
│   └── sounds/
├── src/
│   ├── manifest/
│   ├── background/
│   ├── popup/
│   ├── settings/
│   ├── sidepanel/
│   ├── components/
│   ├── features/
│   │   ├── favorites/
│   │   ├── pinning/
│   │   ├── groups/
│   │   ├── sorting/
│   │   ├── notifications/
│   │   └── auto-open/
│   ├── services/
│   │   ├── twitch/
│   │   ├── authentication/
│   │   ├── monitoring/
│   │   └── storage/
│   ├── stores/
│   ├── styles/
│   ├── types/
│   ├── utils/
│   └── mocks/
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
└── dist/

Keep Twitch API logic separate from user interface components.

Keep monitoring logic independent of the popup lifecycle.

Maintain a single source of truth for application state.

---

# 22. COST AND INFRASTRUCTURE REQUIREMENTS

The project should initially operate with:

- $0 development expenses.
- $0 local testing expenses.
- $0 mandatory hosting expenses.
- $0 mandatory database expenses.
- $0 mandatory monthly operating expenses.

Chrome Web Store developer registration will be handled later,
after the extension has been developed and tested locally.

Do not introduce paid services without my explicit approval.

The extension must remain usable through Chrome's Load Unpacked
development workflow throughout development.

---
