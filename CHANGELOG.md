# Changelog

## 1.0.2 release candidate

- Restore channel preferences and group membership when a followed channel returns.
- Skip malformed Twitch rows and avoid treating already-live new follows as new broadcasts.
- Indicate expired sessions with a ! badge and clear stale connection errors on successful validation.
- Preserve the current screen after nonfatal errors and retain compatibility with older backup files.
- Include the MIT license and update documentation build dependencies.

## 1.0.1

- Default to Live, show the toolbar count and open streams in background tabs.
- Keep Choose channels above the Auto-open list.

## 1.0.0 release candidate

- Browse, search and sort followed Twitch channels. Organize groups, pins, favorites and notes.
- Customize appearance, previews, polling, optional desktop alerts and automatic tabs.
- Export and restore preferences. Recover valid settings when a stored field is damaged.
- Retry transient failures while respecting Twitch rate limits. Show sign-in failures and prevent negative uptime.
- Recheck optional permissions and restore monitoring alarms on worker wake.
- Package GitHub and Chrome Web Store variants separately with Windows and Linux checksum comparison in CI.
