# Local HTTPS review

## Current preview

Rattle's local review is served from this Mac at https://Scotts-MacBook-Air-2.local:8444/. Open that address in Safari on the iPhone 13 mini and iPad mini 6 while they are on the same Wi-Fi as the Mac. Keep the Mac awake.

Mac-only address: https://localhost:8444/. If the hostname cannot be resolved, the current Wi-Fi fallback is https://192.168.4.207:8444/; the IP can change, so prefer the hostname. Use one address consistently because each origin has separate saved progress.

This preview follows the Mac's current checkout, including main after a release. It remains a separate origin from the GitHub Pages game. No router forwarding or public tunnel is used.

## Starting and stopping

From the Rattle project folder (`~/Projects/Rattle`), run:

```sh
npm run preview
```

Leave that Terminal running. Ctrl-C stops it. If Codex started it in a managed session, ask Codex to stop the preview. Check whether port 8444 is already running before starting another copy.

Port 8443 belongs to Earthword; Rattle uses 8444 so both previews can run independently.

## Existing certificate trust

The preview reuses this Mac's existing development server certificate in ~/Library/Application Support/Earthword Preview/. Scott previously confirmed that its development CA was installed and fully trusted on both mobile devices during the Earthword review on 20 December 2026.

The server reads server.pem and server-key.pem locally. Certificate material stays outside this repository. Do not copy private keys, serve the certificate folder, regenerate the CA or bypass a browser privacy warning. No trust or security settings were changed for this project.

If Safari reports a privacy warning, stop and check the exact hostname and existing certificate trust. The Earthword docs/LOCAL-HTTPS.md master records the original setup. A phone's local-network prompt, if shown, must be allowed on the device for the preview to connect.

## What is served

tools/serve.py builds a temporary directory containing only the app's public files from sw.js FILES, plus sw.js itself. Symlinks keep edits visible immediately. It rejects hidden paths, traversal and links outside the project. Git metadata, Markdown, audit fixtures, tests, development tools and private keys are not served.

The HTTPS preview is a development server on the local network. It is not a production hosting change. Offline app files and saved progress remain local to the browser/device.

## Review checklist

- Refresh the preview after each iteration; wait for the home screen's offline-ready message before testing without connectivity.
- On the phone and iPad, test portrait and landscape with Safari bars expanded and collapsed.
- Try Classic and Rainbow, two and four players, long names, holding/releasing dice, lower score selection, confirmation, Undo and passing the device.
- Open More game options, menus, all scorecards, family records and completed results. Check that closing/replay controls remain reachable while content scrolls.
- Reload mid-turn, enter a new setup, then return to the saved game. Starting a replacement must ask before replacing it.
- Use the Mac in a normal and smaller window. Listen to sound and try hardware shake/flick on mobile; these cannot be certified by viewport emulation.
- Dedicated contrast, screen-reader/keyboard, system motion/transparency and 200% text work is deferred at Scott's request. Do not treat this review as accessibility or release sign-off.

## Verified on the Mac

The HTTPS root and all 19 cached game asset URLs returned 200 with certificate validation enabled. The same hostname opened in the Mac's in-app browser and completed a full 3D roll. Requests for Git metadata and private-key paths return 404. The public-file boundary tests pass.

Scott reported that the preview looks good on his iPhone mini and Mac mini and authorized publication on 22 December 2026. Physical iPad review and detailed Safari safe-area/toolbar and hardware checks remain unverified.
