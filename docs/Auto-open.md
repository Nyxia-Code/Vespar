# Auto-open

Auto-open automatically opens a Twitch channel in a browser tab when Vespar detects that a selected creator has started a broadcast. It is optional and disabled by default.

## Set it up

1. Open **Settings > Auto-open**.
2. Enable **Enable auto-open** and grant the requested Twitch site access.
3. Click **Choose channels**, or right-click a channel and select **Enable auto-open**.
4. Review the selected channels and configure the options below.

| Setting | What it does |
| --- | --- |
| Open in background | Opens without switching to the new tab (default on). Turn off to switch to the new tab. |
| Maximum automatic tabs | Limits tracked automatically opened tabs; default 3. |
| On browser startup | Ignore existing streams (default), or Include existing streams to consider selected creators already live at startup. |
| Respect quiet hours | Skips starts during the quiet hours configured in Notifications (default on). |

## Example

Select two favorite creators, keep background opening enabled, and set the limit to two. When either starts streaming and Vespar detects it, their Twitch page can open without interrupting your current tab.

## Safeguards

- Existing Twitch channel tabs are checked across browser windows to avoid duplicates.
- Hidden channels are skipped.
- Closing an automatically opened stream keeps it closed for that broadcast.
- Starts skipped because of quiet hours or the tab limit are not queued for later opening.
- Only selected channels are eligible; favorites alone do not enable auto-open.

Browser autoplay rules still apply. Opening a tab does not guarantee playback or audio. Vespar needs a running browser and a connected Twitch account; detection may be delayed by polling, sleep or network issues. Demo mode does not open real tabs.

To stop future automatic openings, turn off Enable auto-open or remove individual selected channels. This does not close existing tabs.

---

[Home](./index.md) · [Troubleshooting](./Troubleshooting.md) · [Report an issue](https://github.com/Nyxia-Code/Vespar/issues)
