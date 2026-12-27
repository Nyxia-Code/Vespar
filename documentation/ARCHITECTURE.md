# Vespar architecture

The Manifest V3 popup and settings page share a TypeScript entry point, DOM rendering and local CSS. TypeScript checks the source. Rolldown bundles the UI and worker directly. The build copies static assets, embeds the icon sprite and includes an offline privacy policy. See [release packaging](../store/RELEASE.md).

## Account and storage

The worker accepts a fixed message set from popup and settings URLs. Account changes and test alerts are limited to settings. Twitch authorization uses a public client, PKCE, per-request state, a browser identity callback and the user:read:follows scope. The worker validates the account and scope and keeps tokens out of UI responses.

Trusted extension contexts use chrome.storage.local for the session, recent snapshot and monitoring data. Account-specific localStorage holds preferences and notes. Writes wait for an identified snapshot. Local recovery keeps one original account string and defaults invalid fields individually. Explicit imports remain strict. Reset clears the recovery copy.

## Monitoring

The worker serializes tasks, coalesces overlapping refreshes and restores alarms on wake. Manual mode stops scheduled stream checks while validation continues. Automatic retries back off up to 15 minutes. Refresh bypasses transient failures while respecting Twitch rate limits. Errors preserve cached data unless the session expires.

Notifications and automatic tabs default to off. Validated preferences, broadcast records, quiet hours and permissions govern delivery. Permission removal disables affected worker rules. The UI checks grants on load. An offscreen document plays bundled sounds with Web Audio.

## Dependency review

Vite and source-map-js were removed from the lockfile. The local npm audit attempt could not resolve the registry. A separate online audit job is configured in CI. Its result is pending.
