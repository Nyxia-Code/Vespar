# Privacy and Permissions

Vespar uses Twitch's official authorization system and requests `user:read:follows` to read your following list. It does not need your Twitch password directly and does not follow or unfollow channels for you.

| Access | Purpose |
| --- | --- |
| Twitch authorization | Read follows and live stream information. |
| Local browser storage | Save preferences, credentials and cached information. |
| Optional notifications | Display live alerts through the browser and OS. |
| Optional Twitch site access | Check existing Twitch tabs and avoid duplicate auto-open tabs. |

Nyxia does not operate a server receiving your account data. Vespar has no analytics, advertising or data sale service. Tokens are stored locally in trusted extension contexts; Vespar does not add its own storage encryption. Twitch requests and images go directly to Twitch services.

## Control your data

Disconnect under **Settings > Twitch Account** to clear active credentials, cache and monitoring records while preserving preferences. If token revocation fails, remove access in [Twitch Connections](https://www.twitch.tv/settings/connections). Use **Settings > Privacy > Reset preferences** while connected to reset the current account. Removing the extension clears its local data; exported backups and OS notification history must be removed separately.

Read the full [Privacy Policy](https://github.com/Nyxia-Code/Vespar/blob/main/PRIVACY.md) for details.

---

[Home](./index.md) · [Troubleshooting](./Troubleshooting.md) · [Report an issue](https://github.com/Nyxia-Code/Vespar/issues)
