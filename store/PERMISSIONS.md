# Privacy practices and permission justifications

## Single purpose

Keep track of followed Twitch channels and act on live status from the toolbar. Grouping, alerts and opening selected streams serve that purpose.

| Access | Why Vespar requests it |
|---|---|
| identity | Launch Twitch authorization and receive the browser-generated redirect. Vespar does not request Google profile access. |
| storage | Persist a local session, follow snapshot, preferences, cooldowns and broadcast records across browser worker restarts. |
| alarms | Schedule live checks and session validation while the popup is closed. |
| offscreen | Play the local, volume-controlled alert sound when the toolbar popup is closed. |
| https://id.twitch.tv/* | Exchange, validate, refresh and revoke the Twitch token. |
| https://api.twitch.tv/* | Read followed channels, profile data and live status from Twitch Helix. |
| notifications (optional) | Show desktop alerts when selected channels go live. Requested on enable. |
| https://www.twitch.tv/* and https://twitch.tv/* (optional) | Recognize existing Twitch channel tabs and avoid opening duplicates. |
| https://m.twitch.tv/* and https://player.twitch.tv/* (optional) | Recognize mobile and player links to the same stream across windows. |

## Data review

Twitch scope is user:read:follows. The extension processes account identifiers, authentication tokens, follow and stream data, optional private notes and preferences. Twitch addresses are checked locally for auto-open. There is no general history permission, analytics, advertising, data broker or Nyxia backend. Twitch receives authenticated requests and image requests. Chrome and the OS can display notification content. No remote executable code is loaded. Scripts and sounds are local.

Before certification, compare the current dashboard definitions with these flows, including account identifiers, authentication information and Twitch page addresses. Review the full [policy](../PRIVACY.md). Only the publisher may certify and submit.
