declare module 'troika-three-text' {
  import { Mesh, Material, Color } from 'three'
  export class Text extends Mesh {
    text: string
    font?: string
    fontSize: number
    letterSpacing: number
    lineHeight: number | string
    maxWidth: number
    textAlign: string
    anchorX: number | string
    anchorY: number | string
    color: number | string | Color
    colorRanges: Record<number, number | string> | null
    material: Material | Material[]
    outlineWidth: number | string
    outlineColor: number | string | Color
    outlineBlur: number | string
    outlineOpacity: number
    fillOpacity: number
    curveRadius: number
    depthOffset: number
    sync(callback?: () => void): void
    dispose(): void
    textRenderInfo: any
  }
  export function preloadFont(options: { font?: string; characters?: string }, callback: () => void): void
}
