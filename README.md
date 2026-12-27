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
- **Groups** - Organize channels into overlapping lists with custom colors, icons and ordering.
- **Background monitoring** - Choose a refresh mode or update manually.
- **Optional alerts and auto-open** - Pick channels, set quiet hours and limit automatic tabs.
- **Appearance and backups** - Change themes, preview streams and export account preferences.

![Vespar toolbar with fictional channels](store/media/01-live.png)

## Install or update

See [installation and troubleshooting](documentation/INSTALL.md). Use the GitHub ZIP from [Releases](https://github.com/Nyxia-Code/Vespar/releases) when available. If there is no 1.0.0 release yet, build this checkout instead. The Chrome Web Store package is for developer submission only.

## Privacy

Twitch sign-in requests read-only access to follows. Preferences and credentials stay in your browser profile. Optional automatic opening checks Twitch tabs to avoid duplicates. Review the [privacy policy](PRIVACY.md) before connecting. To try the interface without signing in, open Settings > About > Explore demo.

## Build and test

Use Node.js 22.18 or newer (24 recommended), npm and Python 3.11 or later. From the repository root, run these commands.

~~~sh
npm ci --ignore-scripts
npm test
npm run build -- --github
~~~

Load the artifacts/github folder for the stable GitHub extension ID. A standalone default build writes a path-dependent dist folder. The app owner manages Twitch callback registration. Forks should register their own Twitch client and callback and update the build identity and corresponding tests. Never bundle a secret or signing key.

Run npm run release to test, build, validate and package both variants into artifacts/releases. See [release guide](store/RELEASE.md), [test coverage](documentation/TESTING.md), [roadmap](documentation/ROADMAP.md) and [changelog](CHANGELOG.md).

## Feedback and bug reports

[Open an issue](https://github.com/Nyxia-Code/Vespar/issues) with your browser, extension version and reproduction steps. Redact account details and never post tokens, sign-in URLs or backup files.

Developed and maintained by **Yelixx** under **Nyxia**. Vespar is independent of Twitch and is not endorsed by Twitch.
