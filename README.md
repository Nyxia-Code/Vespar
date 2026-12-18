# Vespar

A lightweight browser extension for keeping up with the Twitch streamers you actually care about.

I wanted something that would let me quickly see who's live without having to open Twitch every time. Most extensions I came across were pretty basic, so I decided to make my own with more customization, better sorting, and a clean dark purple theme.

Vespar is designed to stay out of your way while you're gaming, watching streams, or just browsing.

## Features

- **Live channels** — See who's currently streaming from your Twitch following list.
- **Favorites** — Keep your favorite streamers above everyone else.
- **Pinned channels** — Pin specific streamers to the top and arrange them however you want.
- **Advanced sorting** — Sort by viewer count, uptime, game, alphabetical order, and more.
- **Multi-level sorting** — Combine primary and secondary sorting options.
- **Search and filters** — Quickly find streamers, games, and categories.
- **Hidden channels** — Hide streamers without having to unfollow them.
- **Custom nicknames** — Give streamers your own display names.
- **Right-click menu** — Manage individual channels directly from the popup.
- **Stream information** — View stream titles, viewer counts, games, and uptime.
- **Twitch integration** — Connect directly through Twitch's official authorization system.
- **Dark purple pearl theme** — A clean, dark interface with subtle purple highlights.
- **Local preferences** — Your settings and channel preferences stay in your browser.

## What's Coming

Vespar is still in active development. Here's what I'm planning to add before the full release:

- [ ] Custom streamer groups with names, colors, and icons.
- [ ] Background live stream monitoring.
- [ ] Live channel count on the extension icon.
- [ ] Desktop notifications when selected streamers go live.
- [ ] Automatically open selected channels when they go live.
- [ ] Notification quiet hours and cooldowns.
- [ ] Additional appearance customization.
- [ ] Stream thumbnail previews.
- [ ] Settings backup and restore.
- [ ] Chrome Web Store release.

Notifications and automatic stream opening will be completely optional. Nobody wants their browser opening 15 Twitch tabs in the middle of a game.

## Installation

Vespar isn't available on the Chrome Web Store just yet, but you can install it manually for testing.

### Supported Browsers

- Google Chrome
- Brave

Other Chromium-based browsers may work but haven't been officially tested.

### Manual Installation

1. Obtain or build the extension's `dist` folder.
2. Open `chrome://extensions/` or `brave://extensions/`.
3. Enable Developer mode.
4. Click **Load unpacked**.
5. Select the `dist` folder.
6. Pin Vespar to your browser toolbar.
7. Open Vespar's settings and connect your Twitch account.

Development installations may require additional Twitch OAuth redirect configuration before account connection will work.

## Privacy

Vespar is built to run locally without requiring a dedicated server or an additional account.

- Uses Twitch's official API.
- Never asks for your Twitch password.
- Only requests read access to your Twitch following list.
- Stores channel preferences locally.
- Keeps authentication credentials separate from configuration backups.
- Does not require a dedicated backend.

Your Twitch account is used to retrieve your followed channels and stream information.

## Development Progress

**Current version: 0.4.0**

| Feature | Status |
|---|---|
| Core extension | Complete |
| User interface | Complete |
| Twitch account integration | Complete |
| Favorites and pinning | Complete |
| Sorting and filtering | Complete |
| Custom groups | Planned |
| Background monitoring | Planned |
| Live notifications | Planned |
| Automatic stream opening | Planned |
| Final polish | Planned |
| Chrome Web Store release | Planned |

The current build has passed 20 automated tests and simulated-data browser UI audits in both Chrome and Brave. Normal live Twitch account use has also been tested, although some live API edge cases still need further testing.

For more information, check out the [Roadmap](ROADMAP.md) and [Changelog](CHANGELOG.md).

## Building from Source

Vespar is built with TypeScript, Vite, HTML, and CSS using Chrome's Manifest V3 extension architecture.

### Requirements

- Node.js 22.18 or newer
- npm
- Chrome or Brave

### Install Dependencies

```bash
npm ci
```

### Development Build

```bash
npm run dev
```

### Production Build

```bash
npm run build
```

The compiled extension will be located in the `dist` folder.

### Testing

```bash
npm test
```

Browser UI audits can also be run using `audit.cjs` with the required Playwright environment configured.

### Twitch API Setup

If you're building Vespar yourself, your unpacked extension may have a different extension ID.

Register the appropriate OAuth callback in the [Twitch Developer Console](https://dev.twitch.tv/console/apps).

The redirect URL should follow this format:

```text
https://<extension-id>.chromiumapp.org/twitch
```

Use a public Twitch application with the Browser Extension category. A client secret is not required and should never be included in the extension.

## Feedback and Bug Reports

If you run into a bug or have an idea that would make Vespar better, feel free to open an issue.

When reporting a bug, try to include your browser, extension version, what happened, and how to reproduce it. Screenshots are always helpful.

## About

Vespar is an independently developed project made by someone who spends way too much time on Twitch and wanted a better way to keep track of streamers.

Developed and maintained by **Yelixx** under **Nyxia**.

Vespar is not affiliated with or endorsed by Twitch.
