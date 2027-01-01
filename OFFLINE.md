# Offline reading

The web release defaults to `offlineDownloads.enabled = false` and
`offlineDownloads.allowAll = false` in `remote-config.json`. To test privately,
tap the web version seven times in Settings. This sets
`jal5is_test_downloads` in localStorage for that browser profile. Remove that
key and reload Settings to end the override. Choose a category or title in
the searchable list, then confirm the download. The reader ignores `allowAll`.
It discards full-library queues while preserving previously downloaded files.
Existing downloads, manual continuation of a title or category and deletion
remain accessible.

## Publishing changes

1. After changing a book, one of the eight reader catalogs, or the reader's
   grouping or category rules, run `node scripts/build-offline-manifest.mjs`
   from the repository root with Node 24. Commit `offline-manifest.json`
   with the changed sources. The generator resolves the same registered
   paths as the reader, groups volumes by shelf title and hashes the original
   bytes. A changed volume changes the title version. Refreshing a title
   reuses unchanged volumes.
2. For a catalog or shell change, increment `APP_SHELL_VERSION` in `sw.js`.
   Change the query version of each changed local script or stylesheet in
   its HTML and in `shellFiles` together. Update the visible web version
   in Settings. Keep the worker upgrade fixture in `tests/offline.cjs`
   in sync. A new snapshot is installed atomically for devices with saves.
   An unsuccessful install leaves the previous worker in control.
3. With Playwright installed, run `node tests/reader.cjs` and
   `node tests/offline.cjs`. Set `CHROMIUM` to the system executable if needed.
   The offline test starts and stops a loopback server and uses a temporary
   persistent Chromium profile. It verifies a category download with an
   explicit pause and resume even when the server sends `allowAll = true`.
   Test Android WebView separately before rollout.

## Storage and bandwidth

Only an explicit download starts the queue. Settings streams one volume
at a time into `offline-books-v1`. Gzip is used when the generated estimate
saves at least 60% and the browser supports both stream APIs. The worker
decodes saved JSON on demand. The displayed raw download size is before
HTTP compression. Actual traffic depends on the host. The estimated device
size covers book payloads and excludes browser overhead and the shell.

IndexedDB stores a queue and title statuses and versions. A list of completed
volume IDs in localStorage supplies the reader's existing shelf filter.
Settings compares saved state with cache keys on entry. Storage persistence
is best effort. The system can evict site data, including all evidence that
a download existed. Earlier single-volume saves remain readable and are
included in the in-page deletion confirmation.

The shell snapshot includes the reader, Settings and catalogs. It excludes
book payloads, covers, remote configuration, research assets, audio tracks
and video. The worker reads downloaded books cache-first. Ordinary reading
and search never add book responses to Cache Storage.
