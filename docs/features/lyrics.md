# Track Lyrics — Implementation Guide

**Audience:** teammates and AI agents implementing this feature end-to-end.  
**Repos:** backend (`audio-social-backend`) + mobile app (`audio-social-app`).  
**Status:** `Done` — owner edit + APIs + Now Playing Lyrics|Comments dock.  
**Do not** invent Prisma models or alternate APIs; read `prisma/schema.prisma` and this doc.

**Related docs:** `../project-context.md`, `./publish.md`, `./track-comments.md`, `./global-player.md`

**Naming:**

| Term | Meaning |
|------|---------|
| **Lyrics** | Owner-pasted lines with optional per-line `timeMs` (`TrackLyrics`) |
| **Synced** | Derived: every line has non-null `timeMs` (not a DB column) |
| **hasLyrics** | Row exists and `lines.length > 0` |

---

## 1. Goal

1. Owners paste lyrics and tap-to-sync timestamps while the mix plays (no STT)
2. Persist 1:1 `TrackLyrics` JSON lines on the track
3. Freeze writes while `PUBLISHED` (unpublish to edit)
4. Now Playing dock: **Lyrics | Comments (N)** when lyrics exist; comments-only otherwise

```mermaid
flowchart TB
  owner[Owner EditLyricsScreen]
  api[lyrics.service]
  db[(TrackLyrics)]
  np[Now Playing dock]
  owner -->|PUT DRAFT| api
  api --> db
  np -->|GET| api
```

---

## 2. Scope

### In scope

| # | Item |
|---|------|
| 1 | Prisma `TrackLyrics` 1:1 with `Track` |
| 2 | `GET` / `PUT` / `DELETE` `/api/tracks/:id/lyrics` |
| 3 | `hasLyrics` on public/list track DTOs |
| 4 | Library ⋮ → Lyrics owner screen (paste + tap-sync) |
| 5 | Now Playing Lyrics\|Comments dock (default Comments) |

### Out of scope

- STT / AI auto-align / third-party lyrics APIs  
- Song/Details third tab  
- Admin lyrics UI  
- Per-line Prisma rows  
- Superpowered / studio DSP changes  

---

## 3. Locked product decisions

1. Manual paste + tap-to-sync only (no STT / AI sync).
2. Writes only while track is **DRAFT** (same freeze as other publish metadata).
3. No `synced` column — derive: every line has non-null `timeMs`.
4. Now Playing segments: **Lyrics | Comments (N)** — no Song tab.
5. Lyrics segment only when lyrics exist; otherwise comments-only.
6. When both exist, **default tab = Comments**.
7. `N` = `Track.commentCount` (includes replies).
8. Owner entry: Library ⋮ → **Lyrics** once cloud-synced (`synced`), not publish-only.
9. Published: screen read-only with “Unpublish to edit”; PUT/DELETE still `400`.
10. Missing lyrics row → GET `404` (no empty row until first PUT).
11. Unpublish does **not** delete lyrics.

---

## 4. Data model (reference only)

Source of truth: `prisma/schema.prisma`.

| Model / field | Role |
|---------------|------|
| `TrackLyrics.trackId` | PK/FK → `Track`, cascade delete |
| `TrackLyrics.lines` | Json: `{ text: string; timeMs: number \| null }[]` |
| `Track.lyrics` | Optional reverse 1:1 |

**Line rules (Zod):** trim text 1–200 chars; drop blanks on write; max 300 lines; `timeMs` null or `>= 0` capped at `durationMs + 1000`.

---

## 5. Backend APIs

Auth + envelope: `{ success, message, data }` / `AppError`. Follow `.agents/skills/audio-backend-api-patterns`.

| Method | Path | Notes |
|--------|------|-------|
| `GET` | `/api/tracks/:id/lyrics` | `PUBLISHED`: any authed user. `DRAFT`: owner only. Missing → `404` |
| `PUT` | `/api/tracks/:id/lyrics` | Owner + DRAFT; upsert full `lines` |
| `DELETE` | `/api/tracks/:id/lyrics` | Owner + DRAFT; delete row |

### DTOs

```ts
type TrackLyricsLineDto = { text: string; timeMs: number | null };

type TrackLyricsDto = {
  trackId: string;
  lines: TrackLyricsLineDto[];
  synced: boolean; // derived
  updatedAt: string;
};
```

Track social DTOs also expose `hasLyrics: boolean`.

---

## 6. Business rules (service)

- Ownership: 404 when non-owner probes DRAFT track.
- Published freeze: PUT/DELETE → `AppError` 400 (“Published tracks are frozen. Unpublish to edit.”).
- Validate line count / text / `timeMs` against track `durationMs`.
- `synced` always derived in DTO mapper; never stored.

---

## 7. Architecture notes

```text
App → /api/tracks/:id/lyrics → lyrics.service → Prisma TrackLyrics
Library menu → EditLyricsScreen (expo-audio preview, not Superpowered)
Now Playing → PlayerContentDock → PlayerLyrics | PlayerComments
```

---

## 8. Backend code map

| Area | Path |
|------|------|
| Service | `src/server/modules/lyrics/lyrics.service.ts` |
| Validator | `src/server/modules/lyrics/lyrics.validator.ts` |
| Routes | `src/app/api/tracks/[id]/lyrics/route.ts` |
| OpenAPI | `src/server/openapi/paths/lyrics.paths.ts` |

### Backend implement order

1. Docs + Prisma migrate  
2. Validator → service → route  
3. `hasLyrics` on track DTOs  
4. OpenAPI  

---

## 9. Mobile app

### Flows

- Library ⋮ (synced) → Edit Lyrics → paste → tap-sync → Save (DRAFT)  
- Now Playing: Comments default; Lyrics tab when `hasLyrics`  

### Code map

| Area | Path |
|------|------|
| Feature | `src/features/lyrics/` |
| Edit screen | `src/features/lyrics/screens/edit-lyrics-screen.tsx` |
| Route | `src/app/edit-lyrics.tsx` |
| Dock | `src/features/player/components/player-content-dock.tsx` |

---

## 10. Defaults

| Topic | v1 default |
|-------|------------|
| Dock default tab | Comments |
| Missing lyrics GET | 404 |
| Max lines | 300 |
| Max chars / line | 200 |
| Preview audio | `expo-audio` on mix URL |

---

## 11. Task list (code vs doc — keep honest)

### Backend

- [x] Prisma `TrackLyrics` + migrate  
- [x] lyrics module + routes  
- [x] `hasLyrics` on public/list DTOs  
- [x] OpenAPI aligned  

### App

- [x] `features/lyrics` API hooks  
- [x] Edit Lyrics screen + route  
- [x] Library menu action  
- [x] PlayerContentDock + PlayerLyrics  

### Docs / tests / polish

- [x] OpenAPI aligned  
- [x] Update `../project-context.md` status row when this milestone closes  

---

## 12. Non-goals reminder

- STT, auto-align, third-party lyrics  
- Song details tab, admin UI, per-line tables  
- Superpowered changes  

---

## 13. Code review notes (optional)

Gaps found when comparing this doc to current code (date: 2026-05-04):

- Implementation in progress per plan.
