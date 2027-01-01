# Repository guardrails

## Skip heavy directories

Do not scan, grep, or modify `data/books/`, `data4/`, `data5/`, `books/`, `pages/`, `authors/`, `topics/`, `seo-sitemaps/`, or `assets/assistant-index/` unless the prompt explicitly asks to touch them.

## Standing guardrails

- Never touch `android-apps/` (zero APK rebuild unless explicitly requested), `.github/workflows/send-push.yml`, `google-services.json`, live `analytics`, Admin GitHub token storage, or Studio's locked LTR `pathElya | Jali4s` stamp.
- Keep cold startup ultra-light: no heavy precaching or blocking startup scripts.
- Do not add `backdrop-filter` to new modals or standalone pages; use monochrome minimalist SVGs only (no emojis or sparkles).
- Do not add a floating mini audio player or microphone/Web Speech API.
- Do not reintroduce the removed Study Timer; keep `offlineDownloads.allowAll` locked to `false`.
- Never use `window.confirm()` (WebView compatibility).
