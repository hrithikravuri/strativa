/** Tiny typed event bus + global app state (Blueprint §6 — state management). */

type Handler = (payload?: any) => void

class EventBus {
  private map = new Map<string, Set<Handler>>()
  on(event: string, fn: Handler): () => void {
    if (!this.map.has(event)) this.map.set(event, new Set())
    this.map.get(event)!.add(fn)
    return () => this.map.get(event)?.delete(fn)
  }
  emit(event: string, payload?: any): void {
    this.map.get(event)?.forEach((fn) => fn(payload))
  }
}

export const bus = new EventBus()

export interface AppState {
  /** smoothed global scroll progress 0..1 */
  t: number
  /** raw (unsmoothed) progress */
  tRaw: number
  chapterIndex: number
  quality: 1 | 2 | 3
  reducedMotion: boolean
  audioOn: boolean
  panelOpen: boolean
  dialOpen: boolean
  /** spectrum unlocked (post-prism) */
  spectrum: boolean
  /** dark act (engine) for HUD inversion */
  darkAct: boolean
  pointer: { x: number; y: number } // NDC -1..1
  loaded: boolean
  /** autoplay intro (the vortex load-in) owns the master t until it hands off */
  intro: boolean
}

export const state: AppState = {
  t: 0,
  tRaw: 0,
  chapterIndex: 0,
  quality: 3,
  reducedMotion: false,
  audioOn: false,
  panelOpen: false,
  dialOpen: false,
  spectrum: false,
  darkAct: false,
  pointer: { x: 0, y: 0 },
  loaded: false,
  intro: true,
}

/* Events:
 * 'chapter'      -> index                (chapter changed)
 * 'spectrum'     -> boolean              (climax unlock / relock when scrolling back)
 * 'darkact'      -> boolean              (HUD inversion)
 * 'dial'         -> boolean
 * 'panel'        -> 'careers' | 'apply' | null
 * 'audio'        -> boolean
 * 'warp'         -> targetT              (dial jump started)
 * 'loaded'       -> void
 * 'sfx'          -> name                 (one-shot sounds)
 */
