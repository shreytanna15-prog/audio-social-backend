# Beats Catalog — Implementation Guide

**Audience:** teammates and AI agents implementing the admin audio library and studio Browse Beats flow.  
**Repos:** backend (`audio-social-backend`) + mobile app (`audio-social-app`).  
**Status:** `Done` — admin CRUD + studio Browse Beats (Device | Browse forks).  
**Do not** invent Prisma models or alternate APIs; read `prisma/schema.prisma` and this doc.

**Related docs:** [`../project-context.md`](../project-context.md), [`./admin-panel.md`](./admin-panel.md), [`./studio-audio-settings.md`](./studio-audio-settings.md), [`../pipeline/lyrics-beats.md`](../pipeline/lyrics-beats.md)

**Naming:**

| Term | Meaning |
|------|---------|
| **Beats catalog** | Admin-uploaded song/audio library in object storage (Instagram Stories–style picker). |
| **Browse beats** | Studio screen to search, preview a snippet, and Use a catalog item. |
| **From device** | Existing file picker import (not the catalog). |
| **Archive** | Retire from mobile catalog; local layers already downloaded keep working. |
| **Hard delete** | Remove DB row + storage objects (admin confirm). |

Artist uploads become **Tracks**. Admin library uploads become **Beats**. Same idea of audio in storage; different owner and product surface.

---

## 1. Goal

1. Let admins upload and manage a curated audio library (title, genres, audio, cover, preview window).
2. Let artists browse ACTIVE items in studio like an Instagram Stories song picker, preview a short clip, and add the full file as a multitrack layer.
3. Keep device import and catalog browse as separate sources with a clear chooser.

```mermaid
flowchart TD
  Admin[Admin_Beats_CRUD] --> API[Beat_APIs]
  API --> Storage[Object_storage]
  Studio[Studio_chooser] --> Browse[Browse_beats]
  Browse --> MobileAPI[GET_api_beats]
  Browse --> Use[Download_prepareBeatFile]
  Use --> Layer[kind_beat_layer]
```

---

## 2. Scope

### In scope

| # | Item |
|---|------|
| 1 | Prisma `Beat` + Supabase paths under `catalog/beats/{id}/` |
| 2 | Admin CRUD: list, create, edit, archive, unarchive, hard delete, signed audio/cover upload |
| 3 | Mobile `GET /api/beats` + `GET /api/beats/[id]` (ACTIVE only) |
| 4 | Studio Browse Beats (search, genre filter, snippet preview, Use) |
| 5 | Device vs Browse chooser on multitrack add + Import Audio → Multi |
| 6 | Genres: same `TRACK_GENRES`, 1–3 per beat |

### Out of scope

- Lyrics / tap-to-sync
- Quick-record catalog entry
- Home / Explore / social browse
- Musical key / scale / BPM metadata (not part of this library)
- R2 cutover (use Supabase adapter; paths stay portable)

---

## 3. Locked product decisions

1. Studio only; skip quick-record for catalog Use.
2. Catalog Use → `prepareBeatFile` → layer `kind: 'beat'`.
3. Import Audio → Single stays device-only; Multi gets Device | Browse.
4. Preview defaults: `previewStartMs = 0`, `previewDurationMs = 15000` (clamp 5–30s).
5. Archive hides from mobile; hard delete purges storage.
6. Cannot expose ACTIVE beat to mobile without `audioPath`.
7. No key / scale / BPM on Beat (library picker, not music-theory packs).

---

## 4. Data model (reference only)

Source of truth: `prisma/schema.prisma`.

| Model / field | Role |
|---------------|------|
| `Beat` | Catalog row |
| `Beat.status` | `ACTIVE` \| `ARCHIVED` |
| `Beat.genres` | 1–3 ids from `TRACK_GENRES` |
| `Beat.audioPath` / `coverPath` | Object storage keys |
| `Beat.previewStartMs` / `previewDurationMs` | Snippet window for browse preview |
| `Beat.durationSec` | Full audio length (set on audio complete) |

---

## 5. Backend APIs

Auth + envelope: `{ success, message, data }` / `AppError`. Follow `.agents/skills/audio-backend-api-patterns`.

### Admin (`withAdminAuth`)

| Method | Path | Notes |
|--------|------|-------|
| `GET` | `/api/admin/beats` | `q`, `status`, pagination |
| `POST` | `/api/admin/beats` | Create metadata |
| `GET` / `PATCH` | `/api/admin/beats/[id]` | Detail / update |
| `POST` | `/api/admin/beats/[id]/archive` | → ARCHIVED |
| `POST` | `/api/admin/beats/[id]/unarchive` | → ACTIVE (requires audio) |
| `DELETE` | `/api/admin/beats/[id]` | Hard delete + purge objects |
| `POST` | `/api/admin/beats/[id]/audio/upload-url` | Signed put |
| `POST` | `/api/admin/beats/[id]/audio/complete` | Verify + set path/duration |
| `POST` | `/api/admin/beats/[id]/cover/upload-url` | Signed put |
| `POST` | `/api/admin/beats/[id]/cover/complete` | Verify + set cover |

### Mobile (`withAuth`)

| Method | Path | Notes |
|--------|------|-------|
| `GET` | `/api/beats` | ACTIVE only; `q`, optional `genre`, pagination |
| `GET` | `/api/beats/[id]` | ACTIVE only; signed download URLs |

---

## 6. Business rules (service)

- Mobile list/detail: `status === ACTIVE` and `audioPath` present; else 404.
- Unarchive / ACTIVE exposure requires `audioPath`.
- Preview window must fit within `[0, durationSec * 1000)`.
- Hard delete removes audio + cover objects best-effort, then deletes row.
- Cover: jpeg/png/webp, max 5 MB. Audio: wav/mp3/m4a/aac, max 50 MB.

---

## 7. Architecture notes

```text
Admin UI → /api/admin/beats → beat.service → Prisma + objectStorage
App Browse → /api/beats → beat.service (ACTIVE)
Use → signed download → prepareBeatFile → createLayer(kind: beat)
```

---

## 8. Backend code map

| Area | Path |
|------|------|
| Service / validators | `src/server/modules/beat/` |
| Admin routes | `src/app/api/admin/beats/` |
| Mobile routes | `src/app/api/beats/` |
| Storage paths | `src/server/lib/storage-path.ts` |
| OpenAPI | `src/server/openapi/paths/beats.paths.ts` |
| Admin client | `src/admin/api/beats/` |
| Admin UI | `src/admin/components/beats/`, `src/app/admin/(shell)/beats/` |

Admin UX: **New** and **Edit** forms include audio/cover pickers (create requires audio; create row then signed upload). Detail keeps `BeatFilesPanel` for quick replace.

---

## 9. Mobile app

### Flows

- Multitrack add → Device | Browse beats → browser or picker.  
- Import Audio → Multi → Device | Browse → browser or device → pending project → multitrack.  
- Browse: sheet with search, row preview (snippet loop), genre on row, Use.

### Code map

| Area | Path |
|------|------|
| Feature API | `src/features/beats/` |
| Browse screen | `src/features/studio/screens/browse-beats-screen.tsx` |
| Route | `src/app/studio/browse-beats.tsx` |
| Layer commit | shared helper from multitrack session / import |

---

## 10. Defaults

| Topic | v1 default |
|-------|------------|
| Preview start | `0` ms |
| Preview duration | `15000` ms (clamp 5–30s) |
| Status on create | `ACTIVE` (not listed on mobile until audio complete) |
| Layer kind on Use | `beat` |
| Storage | Supabase `objectStorage` |

---

## 11. Task list (code vs doc — keep honest)

### Backend

- [x] Prisma `Beat` + migration  
- [x] Storage path helpers  
- [x] Admin + mobile APIs  
- [x] OpenAPI  
- [x] Admin Beats UI  
- [x] Drop key / scale / BPM  

### App

- [x] Beats API client + Browse screen  
- [x] Preview snippet hook  
- [x] Device \| Browse forks + label cleanup  

### Docs / tests / polish

- [x] OpenAPI aligned  
- [x] Update `../project-context.md` when milestone closes  

---

## 12. Non-goals reminder

- No lyrics, no quick-record catalog entry, no social discovery rails, no key/scale/BPM in v1.
