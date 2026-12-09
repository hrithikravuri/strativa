import {
  BoxGeometry, BufferGeometry, Group, LatheGeometry, Mesh, MeshStandardMaterial, Vector2,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { porcelain } from '../materials/Palette'

/** Stylized porcelain chess pieces — lathe-built architecture (Blueprint S6). */

function lathe(profile: Array<[number, number]>, segments = 32): BufferGeometry {
  return new LatheGeometry(profile.map(([x, y]) => new Vector2(x, y)), segments)
}

export function pawnGeo(): BufferGeometry {
  const g = lathe([
    [0.001, 0], [0.62, 0], [0.66, 0.1], [0.42, 0.28], [0.3, 0.6], [0.26, 1.0],
    [0.4, 1.14], [0.26, 1.28], [0.001, 1.28],
  ])
  const head = lathe([[0.001, 1.2], [0.3, 1.34], [0.34, 1.52], [0.22, 1.72], [0.001, 1.8]])
  return mergeGeometries([g, head])!
}

export function rookGeo(): BufferGeometry {
  const body = lathe([
    [0.001, 0], [0.7, 0], [0.74, 0.12], [0.48, 0.34], [0.4, 1.5], [0.56, 1.6],
    [0.56, 2.0], [0.001, 2.0],
  ])
  const parts: BufferGeometry[] = [body]
  for (let i = 0; i < 4; i++) {
    const m = new BoxGeometry(0.22, 0.28, 0.22)
    const a = (i / 4) * Math.PI * 2
    m.translate(Math.cos(a) * 0.42, 2.1, Math.sin(a) * 0.42)
    parts.push(m)
  }
  return mergeGeometries(parts)!
}

export function bishopGeo(): BufferGeometry {
  return lathe([
    [0.001, 0], [0.64, 0], [0.68, 0.1], [0.4, 0.3], [0.26, 0.9], [0.22, 1.6],
    [0.38, 1.74], [0.24, 1.9], [0.3, 2.1], [0.16, 2.36], [0.001, 2.5],
  ])
}

export function knightGeo(): BufferGeometry {
  const base = lathe([[0.001, 0], [0.66, 0], [0.7, 0.12], [0.44, 0.34], [0.34, 0.9], [0.42, 1.05], [0.001, 1.05]])
  const neck = new BoxGeometry(0.42, 1.1, 0.6)
  neck.rotateX(-0.35)
  neck.translate(0, 1.5, -0.05)
  const head = new BoxGeometry(0.4, 0.5, 1.0)
  head.rotateX(-0.12)
  head.translate(0, 2.06, 0.28)
  const ear = new BoxGeometry(0.18, 0.34, 0.22)
  ear.translate(0, 2.38, -0.12)
  return mergeGeometries([base, neck, head, ear])!
}

export function queenGeo(): BufferGeometry {
  return lathe([
    [0.001, 0], [0.72, 0], [0.76, 0.12], [0.46, 0.36], [0.3, 1.1], [0.26, 2.0],
    [0.46, 2.2], [0.3, 2.36], [0.42, 2.5], [0.2, 2.62], [0.26, 2.78], [0.001, 2.9],
  ])
}

export function kingGeo(): BufferGeometry {
  const body = lathe([
    [0.001, 0], [0.78, 0], [0.82, 0.14], [0.5, 0.4], [0.32, 1.2], [0.28, 2.2],
    [0.5, 2.42], [0.34, 2.6], [0.46, 2.72], [0.22, 2.86], [0.001, 2.9],
  ])
  const v = new BoxGeometry(0.12, 0.56, 0.12)
  v.translate(0, 3.2, 0)
  const h = new BoxGeometry(0.38, 0.12, 0.12)
  h.translate(0, 3.26, 0)
  return mergeGeometries([body, v, h])!
}

export interface PiecePlacement {
  kind: 'pawn' | 'rook' | 'bishop' | 'knight' | 'queen'
  x: number
  z: number
  ry?: number
  s?: number
  label?: string
}

export function buildChessCrowd(placements: PiecePlacement[]): Group {
  const geos = { pawn: pawnGeo(), rook: rookGeo(), bishop: bishopGeo(), knight: knightGeo(), queen: queenGeo() }
  const mat = porcelain({ color: 0xfcfdff, roughness: 0.22 })
  ;(mat as MeshStandardMaterial).envMapIntensity = 1.05
  const g = new Group()
  for (const p of placements) {
    const m = new Mesh(geos[p.kind], mat)
    m.position.set(p.x, 0, p.z)
    m.rotation.y = p.ry ?? 0
    m.scale.setScalar((p.s ?? 1) * 1.6)
    ;(m as any).userData.label = p.label
    g.add(m)
  }
  return g
}
