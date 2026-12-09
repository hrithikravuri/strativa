import {
  BufferGeometry, CapsuleGeometry, BoxGeometry, Group, LatheGeometry, Mesh, MeshStandardMaterial, ExtrudeGeometry, Shape, Path, Vector2, Vector3
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import { porcelain } from '../materials/Palette'

/** High-fidelity procedural Staunton chess pieces using Bezier curves and Extrusions. */

function safeMerge(geos: BufferGeometry[]): BufferGeometry {
  const cleaned = geos.map(g => {
    let cg = g
    if (cg.index) cg = cg.toNonIndexed()
    cg.deleteAttribute('uv') // we don't use UVs, removing them prevents attribute mismatches
    return cg
  })
  const merged = mergeGeometries(cleaned)
  if (!merged) throw new Error("Failed to merge geometries")
  return merged
}

function latheFromPath(path: Path, segments = 64): BufferGeometry {
  const rawPoints = path.getPoints(80)
  const points: Vector2[] = []
  rawPoints.forEach(p => {
    p.x = Math.max(0.001, p.x)
    if (points.length === 0 || p.distanceTo(points[points.length - 1]) > 0.001) {
      points.push(p)
    }
  })
  return new LatheGeometry(points, segments)
}

export function pawnGeo(): BufferGeometry {
  const p = new Path()
  p.moveTo(0.001, 0)
  p.lineTo(0.65, 0)
  p.lineTo(0.65, 0.08)
  p.quadraticCurveTo(0.5, 0.1, 0.45, 0.25)
  p.lineTo(0.48, 0.25)
  p.lineTo(0.48, 0.35)
  p.lineTo(0.38, 0.35)
  p.quadraticCurveTo(0.2, 0.8, 0.25, 1.25)
  p.lineTo(0.4, 1.25)
  p.lineTo(0.4, 1.35)
  p.lineTo(0.2, 1.35)
  // Full sphere head
  p.absarc(0, 1.7, 0.35, -Math.PI / 2, Math.PI / 2, false)
  return latheFromPath(p)
}

export function rookGeo(): BufferGeometry {
  const p = new Path()
  p.moveTo(0.001, 0)
  p.lineTo(0.7, 0)
  p.lineTo(0.7, 0.12)
  p.quadraticCurveTo(0.55, 0.2, 0.5, 0.4)
  p.quadraticCurveTo(0.4, 1.1, 0.45, 1.6)
  p.lineTo(0.55, 1.6)
  p.lineTo(0.55, 1.7)
  p.lineTo(0.45, 1.7)
  p.lineTo(0.55, 2.2)
  p.lineTo(0.4, 2.2)
  p.lineTo(0.4, 2.0)
  p.lineTo(0.001, 2.0)
  
  const body = latheFromPath(p)
  const parts: BufferGeometry[] = [body]
  for (let i = 0; i < 4; i++) {
    const m = new BoxGeometry(0.2, 0.25, 0.2)
    const a = (i / 4) * Math.PI * 2
    m.translate(Math.cos(a) * 0.48, 2.3, Math.sin(a) * 0.48)
    parts.push(m)
  }
  return safeMerge(parts)
}

export function bishopGeo(): BufferGeometry {
  const p = new Path()
  p.moveTo(0.001, 0)
  p.lineTo(0.65, 0)
  p.lineTo(0.65, 0.1)
  p.quadraticCurveTo(0.5, 0.2, 0.45, 0.3)
  p.quadraticCurveTo(0.25, 0.9, 0.28, 1.5)
  p.lineTo(0.45, 1.5)
  p.lineTo(0.45, 1.6)
  p.lineTo(0.28, 1.6)
  p.quadraticCurveTo(0.38, 2.0, 0.001, 2.4)
  
  const ball = new Path()
  ball.absarc(0, 2.5, 0.12, -Math.PI / 2, Math.PI / 2, false)
  return safeMerge([latheFromPath(p), latheFromPath(ball)])
}

export function knightGeo(): BufferGeometry {
  // Placeholder procedural knight while STL loads
  const p = new Path()
  p.moveTo(0.001, 0)
  p.lineTo(0.7, 0)
  p.lineTo(0.7, 0.05)
  p.quadraticCurveTo(0.65, 0.2, 0.55, 0.25)
  p.lineTo(0.4, 0.6)
  p.lineTo(0.001, 0.6)
  const base = latheFromPath(p)
  
  const h = new Shape()
  h.moveTo(-0.35, 0.6)
  h.lineTo(0.35, 0.6)
  h.lineTo(0.45, 1.2)
  h.lineTo(0.05, 1.95)
  h.lineTo(-0.35, 0.6)
  const head = new ExtrudeGeometry(h, { depth: 0.3, bevelEnabled: false })
  head.translate(0, 0, -0.15)
  
  return safeMerge([base, head])
}

export function queenGeo(): BufferGeometry {
  const p = new Path()
  p.moveTo(0.001, 0)
  p.lineTo(0.75, 0)
  p.lineTo(0.75, 0.12)
  p.quadraticCurveTo(0.55, 0.25, 0.5, 0.4)
  p.quadraticCurveTo(0.25, 1.3, 0.35, 2.1)
  p.lineTo(0.5, 2.1)
  p.lineTo(0.5, 2.2)
  p.lineTo(0.32, 2.2)
  p.lineTo(0.45, 2.4)
  p.lineTo(0.38, 2.5)
  p.lineTo(0.2, 2.5)
  p.lineTo(0.001, 2.4)
  
  const ball = new Path()
  ball.absarc(0, 2.65, 0.12, -Math.PI / 2, Math.PI / 2, false)
  return safeMerge([latheFromPath(p), latheFromPath(ball)])
}

export function kingGeo(): BufferGeometry {
  const p = new Path()
  p.moveTo(0.001, 0)
  p.lineTo(0.8, 0)
  p.lineTo(0.8, 0.14)
  p.quadraticCurveTo(0.6, 0.3, 0.55, 0.45)
  p.quadraticCurveTo(0.3, 1.4, 0.4, 2.3)
  p.lineTo(0.55, 2.3)
  p.lineTo(0.55, 2.45)
  p.lineTo(0.38, 2.45)
  p.lineTo(0.55, 2.7)
  p.lineTo(0.45, 2.8)
  p.lineTo(0.2, 2.8)
  p.lineTo(0.001, 2.7)
  
  const g = latheFromPath(p)
  const v = new CapsuleGeometry(0.06, 0.4, 16, 32)
  v.translate(0, 3.1, 0)
  const h = new CapsuleGeometry(0.06, 0.25, 16, 32)
  h.rotateZ(Math.PI / 2)
  h.translate(0, 3.16, 0)
  return safeMerge([g, v, h])
}

export type PieceKind = 'pawn' | 'rook' | 'bishop' | 'knight' | 'queen' | 'king'

export interface PiecePlacement {
  kind: PieceKind
  x: number
  z: number
  ry?: number
  s?: number
  label?: string
}

const STL_CONFIG: Record<string, { body: string, head?: string, targetHeight: number, headSinkRatio: number }> = {
  pawn: { body: 'Pawn body.stl', head: 'Pawn head.stl', targetHeight: 2.05, headSinkRatio: 0.70 },
  rook: { body: 'Rook body.stl', head: 'Rook head.stl', targetHeight: 2.55, headSinkRatio: 0.70 },
  bishop: { body: 'Bishop body.stl', head: 'Bishop head.stl', targetHeight: 2.62, headSinkRatio: 0.70 },
  knight: { body: 'knight_body.stl', head: 'knight_head.stl', targetHeight: 2.60, headSinkRatio: 0.68 },
  queen: { body: 'Queen body.stl', head: 'Queen head.stl', targetHeight: 2.77, headSinkRatio: 0.70 },
  king: { body: 'King body.stl', targetHeight: 3.41, headSinkRatio: 1.0 }
}

const cachedStlGeometries: Record<string, BufferGeometry | null> = {
  pawn: null, rook: null, bishop: null, knight: null, queen: null, king: null
}
const stlMeshesToUpdate: Record<string, Mesh[]> = {
  pawn: [], rook: [], bishop: [], knight: [], queen: [], king: []
}
const isLoadingStl: Record<string, boolean> = {
  pawn: false, rook: false, bishop: false, knight: false, queen: false, king: false
}

function loadStlPiece(kind: string) {
  const config = STL_CONFIG[kind]
  if (!config) return
  
  const loader = new STLLoader()
  const promises: Promise<BufferGeometry>[] = [
    new Promise((res, rej) => loader.load(encodeURI(`/models/${config.body}`), res, undefined, rej))
  ]
  if (config.head) {
    promises.push(new Promise((res, rej) => loader.load(encodeURI(`/models/${config.head}`), res, undefined, rej)))
  }
  
  Promise.all(promises).then(geos => {
    let merged: BufferGeometry
    
    if (geos.length === 2) {
      const [body, head] = geos
      
      body.computeBoundingBox()
      const bodyBox = body.boundingBox!
      const bodyCenter = new Vector3()
      bodyBox.getCenter(bodyCenter)
      body.translate(-bodyCenter.x, -bodyCenter.y, -bodyBox.min.z)
      const bodyHeight = bodyBox.max.z - bodyBox.min.z
      
      head.computeBoundingBox()
      const headBox = head.boundingBox!
      const headCenter = new Vector3()
      headBox.getCenter(headCenter)
      head.translate(-headCenter.x, -headCenter.y, -headBox.min.z)
      
      head.translate(0, 0, bodyHeight * config.headSinkRatio)
      merged = safeMerge([body, head])
    } else {
      merged = geos[0]
    }
    
    merged.computeBoundingBox()
    let box = merged.boundingBox!
    if ((box.max.z - box.min.z) > (box.max.y - box.min.y)) {
      merged.rotateX(-Math.PI / 2)
      merged.computeBoundingBox()
      box = merged.boundingBox!
    }
    
    const finalHeight = box.max.y - box.min.y
    const finalCenter = new Vector3()
    box.getCenter(finalCenter)
    
    merged.translate(-finalCenter.x, -box.min.y, -finalCenter.z)
    const scale = config.targetHeight / finalHeight
    merged.scale(scale, scale, scale)
    
    // Procedurally attach the missing crown + cross to the King
    if (kind === 'king') {
      merged.computeBoundingBox()
      const kBox = merged.boundingBox!
      const kTop = kBox.max.y
      
      // Exact recreation of the reference photo's head profile
      const cp = new Path()
      cp.moveTo(0.001, 0)
      
      // Bottom flat saucer overhang
      cp.lineTo(0.65, 0)
      cp.lineTo(0.65, 0.06) // vertical edge
      cp.lineTo(0.45, 0.12) // slope inwards
      
      // Second smaller saucer
      cp.quadraticCurveTo(0.52, 0.16, 0.45, 0.22)
      
      // Small pinch
      cp.lineTo(0.42, 0.24)
      
      // Massive, perfectly straight conical flare
      cp.lineTo(0.8, 0.6)
      
      // Smooth rounded rim
      cp.quadraticCurveTo(0.82, 0.65, 0.75, 0.68)
      
      // Dome tapering to the cross pedestal
      cp.quadraticCurveTo(0.4, 0.75, 0.15, 0.8)
      
      // Cylindrical pedestal for the cross
      cp.lineTo(0.15, 0.9)
      cp.lineTo(0.001, 0.9)
      
      const crown = latheFromPath(cp)
      crown.translate(0, kTop - 0.4, 0) // sink over peg
      
      // Extruded flared Maltese cross exactly matching the photo
      const cr = new Shape()
      cr.moveTo(0.045, -0.225)
      cr.lineTo(0.045, -0.045)
      cr.lineTo(0.225, -0.135)
      cr.lineTo(0.225, 0.135)
      cr.lineTo(0.045, 0.045)
      cr.lineTo(0.135, 0.225)
      cr.lineTo(-0.135, 0.225)
      cr.lineTo(-0.045, 0.045)
      cr.lineTo(-0.225, 0.135)
      cr.lineTo(-0.225, -0.135)
      cr.lineTo(-0.045, -0.045)
      cr.lineTo(-0.045, -0.225)
      cr.lineTo(0.045, -0.225)
      
      const crossSettings = { depth: 0.1, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.015, bevelThickness: 0.015 }
      const crossGeo = new ExtrudeGeometry(cr, crossSettings)
      crossGeo.center()
      
      // Crown starts at (kTop - 0.4). Pedestal top is at height 0.9.
      // So pedestal top Y is (kTop - 0.4 + 0.9) = kTop + 0.5.
      // Cross center Y must be (kTop + 0.5 + 0.225) to rest its bottom perfectly on the pedestal.
      crossGeo.translate(0, kTop + 0.5 + 0.225, 0)
      
      merged = safeMerge([merged, crown, crossGeo])
    }
    
    merged.computeVertexNormals()
    cachedStlGeometries[kind] = merged
    
    for (const m of stlMeshesToUpdate[kind]) {
      m.geometry = cachedStlGeometries[kind]!
    }
    stlMeshesToUpdate[kind].length = 0
  }).catch(err => {
    console.error(`Failed to load STL for ${kind}:`, err)
  })
}

const proceduralCache: Record<string, BufferGeometry> = {}

export function createPieceMesh(kind: PieceKind, material: any): Mesh {
  const isCached = !!cachedStlGeometries[kind]
  if (!isCached && !proceduralCache[kind]) {
    proceduralCache[kind] = kind === 'pawn' ? pawnGeo() : kind === 'rook' ? rookGeo() : kind === 'bishop' ? bishopGeo() : kind === 'knight' ? knightGeo() : kind === 'queen' ? queenGeo() : kingGeo()
  }
  const m = new Mesh(isCached ? cachedStlGeometries[kind]! : proceduralCache[kind], material)
  
  if (!isCached) {
    stlMeshesToUpdate[kind].push(m)
    if (!isLoadingStl[kind]) {
      isLoadingStl[kind] = true
      loadStlPiece(kind)
    }
  }
  return m
}

export function buildChessCrowd(placements: PiecePlacement[]): Group {
  // The board's other pieces are STRUCTURE — a bone set the one sodium king stands among.
  // porcelain() already defaults to C.bone; the old 0xfcfdff was a cool blue-white, which on
  // neutral carbon reads as a paper cut-out. Kept glossier than the porcelain default (0.34
  // vs 0.52) because a lathed Staunton form is read almost entirely by its specular highlight,
  // and env is nudged just above the factory's 0.42 so the turned shoulders still catch the
  // rig's light cards — nowhere near the old 1.05, which was tuned for a bright white room.
  const mat = porcelain({ roughness: 0.34 })
  ;(mat as MeshStandardMaterial).envMapIntensity = 0.55
  const g = new Group()
  
  for (const p of placements) {
    const m = createPieceMesh(p.kind, mat)
    m.position.set(p.x, 0, p.z)
    m.rotation.y = p.ry ?? 0
    m.scale.setScalar((p.s ?? 1) * 1.6)
    ;(m as any).userData.label = p.label
    
    g.add(m)
  }
  return g
}
