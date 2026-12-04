# Lyrics & Beats (pipeline notes)

## Beats catalog

Shipped / in progress as a feature guide:

→ [`../features/beats-catalog.md`](../features/beats-catalog.md)

Do not treat this pipeline file as the beats SSOT.

---

## Lyrics (deferred)

Artist-uploaded + tap-to-sync lyrics (no third-party transcription) remain **planned only**. Not in the beats-catalog milestone.

High-level idea when revisited:

1. Artist pastes lines on publish/edit.
2. Tap-to-sync stamps `timeMs` per line while the mix plays.
3. Store `lyricsText` + `lyricsSynced` on `Track`.
4. Social player highlights the active line.

Until a `docs/features/lyrics.md` exists, do not invent schema or APIs for lyrics.
