# Vespar privacy policy

Version 1.0.0 | December 19, 2026 | Nyxia / Yelixx

Vespar helps you view and organize your Twitch follows and act when selected channels go live. Nyxia does not operate a server that receives your account data. Vespar has no analytics, advertising, data sale or tracking service.

## Data and purpose

- When you connect, Twitch handles sign-in. Vespar requests user:read:follows to read your follow list and live status. It uses your Twitch user ID, profile, follow dates, channel names, stream IDs, titles, games, languages, start times and viewer counts to display, search and sort streams.
- The browser stores access and refresh tokens, account details, a recent snapshot, refresh status, broadcast and cooldown records, and the identifiers needed to avoid opening duplicate tabs. Tokens are restricted to trusted extension contexts. Vespar does not add its own encryption to browser storage.
- Your groups, pinned channels, favorites, hidden channels, nicknames, notes, alert rules and appearance choices stay in this browser profile. They are not synced to Nyxia or other devices.
- While connected, scheduled checks contact Twitch even with the popup closed. Manual mode stops scheduled stream checks. Session validation continues. Twitch API and authorization requests go directly to api.twitch.tv and id.twitch.tv. Images and previews load from Twitch image servers. These services receive normal network information such as your IP address.
- Optional notifications send channel and stream information to your browser and operating system for display. Notifications can be visible on a lock screen. Turn them off in Settings > Notifications if needed.
- Optional auto-open checks current and pending Twitch page addresses across windows for duplicate channels. It uses access to twitch.tv, www.twitch.tv, m.twitch.tv and player.twitch.tv. Vespar keeps local tab IDs and channel logins for automatic tabs. It does not build a browsing history or send tab data to Nyxia. Opening a stream navigates to Twitch. You can disable auto-open or revoke site access in your browser.
- Exported JSON files contain your account identifier, channel preferences and private notes. They exclude tokens and live snapshots. Keep them private. Opening a GitHub link or submitting a support issue shares information directly with GitHub under its own policies.

## Limited use

Vespar uses data only to provide the features described above. Vespar does not sell data, use it for advertising or transfer it to data brokers. Vespar follows the Chrome Web Store User Data Policy, including its Limited Use requirements.

## Retention and control

Use Settings > Twitch Account > Disconnect to clear the active credentials, monitoring records and cache. Vespar also requests token revocation from Twitch. If that fails, remove access in Twitch Connections. Disconnecting preserves preferences. For full removal of the Twitch authorization, remove Vespar in Twitch Connections. If stored preferences are damaged, Vespar retains one local recovery copy of the original account settings. Resetting that account’s preferences also deletes its recovery copy. Use Settings > Privacy > Reset preferences while connected to reset the current account. Remove the extension to clear its browser-local data for all accounts. Delete exported files and clear any system notification history separately.

## Contact

For privacy questions use https://github.com/Nyxia-Code/Vespar/issues. Issues are public. Never post access tokens, private notes, exported files or sign-in URLs. Twitch and GitHub operate independently under their respective privacy policies.

Vespar keeps notes, nicknames, group membership, pins, favorites, hidden status, notification choices and auto-open selections locally for missing channels. They return if you follow the channel again on the same account. Reset preferences clears this saved data.
