# Testing Vespar

Use Node.js 24 and Python 3.11 or newer in a standalone checkout.

~~~sh
npm ci --ignore-scripts
npm run build
npm run release
npm audit
~~~

Release runs the Node tests, strict TypeScript checks, both builds, package allowlist checks, ZIP extraction and byte comparisons. Regression tests cover retry timing, OAuth errors, alarm recovery, permission removal, damaged preferences and account isolation.

## Browser audits

Use installed Chrome with Playwright. Set BRAVE to the Brave executable to repeat checks there. Set VESPAR_QA_DIR to the absolute GitHub output directory. Repeat the UI audit with the Store directory. OAuth checks run Chrome and additionally Brave when configured.

~~~sh
node tests/audits/audit-oauth.cjs artifacts/github artifacts/store
npm run audit:ui
npm run audit:monitor
npm run audit:alerts
npm run audit:auto
node tests/audits/audit-performance.cjs artifacts/github
~~~

These checks use isolated profiles and synthetic data. Alerts and auto-open fixtures pregrant permissions in temporary copies. Notification API success cannot confirm audible playback or OS banner visibility. Performance cases range from zero to 2,100 follows.

## Release verification

Use the matching SHA256SUMS file from CI after the Windows and Linux comparison passes. Local checksums describe local artifacts only.

Before submission verify the public policy URL, assigned Store callback, long two-factor sign-in, reconnect, Twitch Connections removal, browser permission prompts and revocation, disable and re-enable monitoring, audible alerts, keyboard navigation and screen reader announcements. See the [release guide](../store/RELEASE.md).
