# Studio Audio Settings — Implementation Guide

**Audience:** teammates and AI agents working on Quick Record / Multitrack audio preferences.  
**Repos:** mobile app (`audio-social-app`) only. No backend APIs.  
**Status:** `Done` — Share format, time shift, and Safe Mode Apply shipped in the studio Audio settings sheet.  
**Do not** change Superpowered DSP recipe values or the default record/soft-gate pipeline unless the user explicitly asks.

**Related docs:** `../project-context.md`, `./beats-catalog.md`

**Naming:**

| Term | Meaning |
|------|---------|
| **Share format** | Session preference for Share/Download output (`m4a` default, `wav` optional). |
| **Time shift** | Session latency nudge applied to the selected layer only via effective offset. |
| **Safe Mode Apply** | One-shot Superpowered `mixed-clean` on current unmuted stems (no SpectralGate). |

---

## 1. Goal

1. Let artists choose Share/Download format without changing internal WAV pipelines.
2. Compensate playback-to-record latency on the selected layer.
3. Optionally polish current unmuted stems with Superpowered without altering the default clean path.

```mermaid
flowchart LR
  HeaderIcon[FileAudio beside tanpura] --> Sheet[Audio settings sheet]
  Sheet --> Format[Share format store]
  Sheet --> TimeShift[Time shift store]
  Sheet --> SafeApply[Safe Mode Apply]
  Format --> ShareSvc[shareRecording / downloadRecording]
  TimeShift --> EffectiveOffset[effectiveLayerOffsetMs]
  EffectiveOffset --> Playback[Playback / mix / timeline]
  SafeApply --> MixedClean[Superpowered mixed-clean]
  MixedClean --> Stems[Updated stem URIs]
```

---

## 2. Scope

### In scope

| # | Item |
|---|------|
| 1 | Header `FileAudio` trigger on Quick Record + Multitrack |
| 2 | Sheet: share format segmented control, time shift slider + presets, Safe Mode Apply |
| 3 | Session-only Zustand prefs (no AsyncStorage) |
| 4 | Share/download convert WAV → M4A when preferred |
| 5 | Effective offset for selected layer (playback, timeline, FFmpeg mix) |
| 6 | Safe Mode: `mixed-clean` on unmuted stems; fingerprint gate |

### Out of scope

- Live AudioStream / buffer-size “safe mode”
- SpectralGate or DeepFilter inside Safe Mode Apply
- Stem export picker
- Persisting prefs across app restarts
- Changing Superpowered preset constants / default soft-gate

---

## 3. Locked product decisions

1. Sheet is preferences + one-shot Apply (no Export CTA in the sheet).
2. Internal audio stays WAV; format choice applies at Share/Download only.
3. Default share format: **M4A**; WAV is the premium option.
4. Time shift: selected layer only; range **-1000…+100** ms; Wired `0`, Bluetooth `-200`.
5. Safe Mode Apply: Superpowered **`mixed-clean` only**; no confirm dialog; disable until content fingerprint changes.
6. Default record/soft-gate / Superpowered recipe values remain sacred unless explicitly changed.

---

## 4. Data model

No Prisma models. Session stores in the app:

| Store | Role |
|-------|------|
| `useExportFormatStore` | `exportFormat: 'm4a' \| 'wav'` |
| `useTimeShiftStore` | `timeShiftMs` clamped to range |
| `useSafeModeStore` | `appliedFingerprint` for Apply enable/disable |

Content fingerprint for Safe Mode excludes `selectedLayerId` (selection alone must not re-enable Apply).

---

## 5. Backend APIs

None.

---

## 6. App wiring (reference)

| Area | Path |
|------|------|
| Sheet + trigger | `audio-social-app/src/features/studio/components/audio-export-settings-*.tsx` |
| Screens | `quick-record-screen.tsx`, `multitrack-studio-screen.tsx` |
| Share resolve | `features/audio/services/recording-share.service.ts` |
| M4A encode | `encodeWavToM4a` in `ffmpeg.service.ts` |
| Effective offset | `features/audio/domain/time-shift.ts` + mix/playback call sites |
| Safe Mode apply | `features/audio/services/safe-mode-apply.service.ts`, `hooks/use-safe-mode-apply.ts` |

---

## 7. Task checklist

- [x] Share format preference + share/download convert
- [x] Time shift selected-layer effective offset + mix `adelay`/`atrim`
- [x] Safe Mode Apply (`mixed-clean`, fingerprint gate, overlay)
- [x] Audio settings sheet UI on Quick Record + Multitrack
- [x] Docs promoted to `docs/features/`

---

## 8. Non-goals / do not

- Do not rewrite Superpowered clean presets for this feature.
- Do not run SpectralGate as part of Safe Mode Apply.
- Do not persist these prefs to disk unless product asks later.
