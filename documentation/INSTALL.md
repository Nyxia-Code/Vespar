# Install Vespar on Chrome or Brave

## First installation

1. Download the asset ending in -GitHub.zip from [Vespar releases](https://github.com/Nyxia-Code/Vespar/releases) when available. The automatic source archives do not contain a built extension.
2. Extract the ZIP to a permanent folder. Confirm that manifest.json is directly inside it.
3. Open chrome://extensions/ or brave://extensions/ and enable Developer mode.
4. Choose **Load unpacked** and select that folder. Pin Vespar in the browser toolbar.
5. Open **Settings > Twitch Account > Connect**. Complete Twitch authorization. For a trial without an account, choose **Settings > About > Explore demo**.

Notifications and auto-open are off by default. Enable them separately and review each browser prompt. Right-click a channel to add individual rules. Auto-open checks open Twitch tabs and defaults to three background tabs. Browser playback settings still apply.

## Update safely

Export a private JSON backup in Settings > Backup and Restore. Keep your old folder as a rollback copy. Replace its contents at the original path with the newly extracted GitHub files and click **Reload** on the existing extension. Avoid uninstalling first. Unpacked copies require manual updates.

If switching to a different installation ID, export first, disconnect the old copy, disable it, then connect the same Twitch account in the new copy and restore your backup. Re-enable optional features as needed. Backups exclude credentials. Do not run two copies.

## Troubleshooting

- Missing manifest means the wrong folder was selected. Choose the folder containing manifest.json, never src or the ZIP.
- For sign-in errors, confirm that the GitHub build shows ID iddpgahhmialbdjcmjjpnjankilhgggh. The maintainer must register the callback for each distributed build.
- Check notification permissions, operating system focus settings, refresh mode and quiet hours if alerts do not arrive. Manual mode checks streams on demand.
- To remove access, choose Disconnect under Twitch Account and check Twitch Connections. Removing Vespar clears the browser installation's data. Delete backups separately.

[Privacy](../PRIVACY.md) · [Support](https://github.com/Nyxia-Code/Vespar/issues)
