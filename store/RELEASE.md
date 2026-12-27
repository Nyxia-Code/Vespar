# Vespar release guide

## Candidate builds

Run npm ci --ignore-scripts, then npm run release. Use the manual Build Vespar release candidates workflow for GitHub Actions artifacts after merge. It has read-only repository access and never publishes. The Python packager checks an exact file list, permissions, key placement and entry points, then extracts and rechecks each archive. The checksum file covers both ZIPs. Require a passing advisory scan and matching Windows and Linux digests before publishing. Use the verified CI checksum file for release hashes.

- GitHub ZIP — stable public key, ID iddpgahhmialbdjcmjjpnjankilhgggh. Keep https://iddpgahhmialbdjcmjjpnjankilhgggh.chromiumapp.org/twitch registered.
- ChromeStore ZIP — no development key. Only upload this archive to the developer dashboard after authorization. Once the dashboard assigns an ID, add https://STORE_ID.chromiumapp.org/twitch to the same Twitch application, substituting the actual ID. Keep the GitHub callback. Verify live sign-in, disconnect and reconnect before submission.

In a standalone checkout, builds are in artifacts/github and artifacts/store and ZIPs in artifacts/releases. Run node scripts/build/icons.cjs only to regenerate branded icons from static/mark.svg. Run node store/capture.cjs after building the GitHub target to regenerate demo listing images with local Chrome. Keep listing assets out of the install archives.

## Review and approval

1. Inspect the diff against Nyxia-Code/Vespar main. Confirm the repository, support link, dependency review, contact details and privacy wording with the owner.
2. After explicit approval, merge and verify that the privacy policy and support links are publicly accessible. Publish only the approved GitHub build and its matching digest.
3. Prepare the store listing from LISTING.md and PERMISSIONS.md. Include all numbered screenshots and promotional tiles. Verify permissions and privacy disclosures against the actual build.
4. Reviewer path without an account is Settings > About > Explore demo. For connected testing use Twitch Account > Connect. Auto-open and notifications require separate consent. Do not submit until the publisher approves.

Reference links: [Chrome images](https://developer.chrome.com/docs/webstore/images), [privacy disclosures](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy), [privacy policy](https://developer.chrome.com/docs/webstore/program-policies/privacy).
