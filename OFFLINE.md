# Offline reading

Visit `index.html` once online and let the service worker finish installing.
The reader, categories, Settings, assistant welcome screen, Studio and lecture
list are available offline. Playback, assistant research, external assets
and books that have never been saved still need a connection.

The web release defaults to `offlineDownloads.enabled = false` and
`offlineDownloads.allowAll = false` in `remote-config.json`. To test privately,
tap the web version seven times in Settings. This sets
`jal5is_test_downloads` in localStorage for that browser profile. Remove that
key and reload to end the override. Choose a category or title in Settings,
or use the reader toolbar to save the current title and all its volumes.
Tap the saved button twice to remove that title. Settings can clear all
downloads without deleting the shell. The reader ignores `allowAll` and
Settings rejects full-library queues.

## Publishing changes

1. After changing a book, one of the eight reader catalogs, or the reader's
   grouping or category rules, run `node scripts/build-offline-manifest.mjs`
   from the repository root with Node 24. Commit `offline-manifest.json`
   and `offline-catalog.json` with the changed sources. The generator resolves
   the paths used by the reader, groups volumes by shelf title and hashes
   the original bytes. Refreshing a title reuses unchanged volumes. The
   compact catalog omits tables of contents and cover images. Use
   `--catalog-only` to regenerate just that file.
2. For a catalog or shell change, increment `APP_SHELL_VERSION` in `sw.js`.
   Change the query version of each changed local script or stylesheet in
   its HTML and update the visible web version in Settings. The worker stores
   query-free keys. Keep the worker upgrade fixtures in both suites in sync.
   An unsuccessful install leaves the previous worker in control.
3. With Playwright installed, run `node tests/reader.cjs` and
   `node tests/offline.cjs`. Set `CHROMIUM` to the system executable if needed
   and `READER_SCREENSHOTS` to a directory for 360px captures. The offline
   suite checks first-visit availability with browser networking disabled
   and the loopback server stopped. It also checks persistent profile
   restarts, worker upgrades and category pause/resume.

## Storage and bandwidth

The worker uses a four-second network timeout and separate named caches.
Only the allowlist in `sw.js` can enter the shell. It excludes book content,
research shards, audio tracks and video. The reader and Settings validate
configuration and the reader validates audio metadata before storing
optional localStorage snapshots.

Only explicit downloads write to `offline-books-v1`. The shared store streams
one volume at a time and uses gzip when it saves at least 60% and both
stream APIs are supported. The worker decodes saved JSON on demand.
Size estimates exclude the shell and browser overhead.

IndexedDB stores the Settings queue and title versions. A title is complete
only after the final database commit and while all its files remain present.
Settings can repair missing titles and manually resume interrupted jobs.
Earlier single-volume saves remain readable and can be cleared in Settings.
The system may evict storage, including evidence of a previous download.
