import {
  BufferAttribute, BufferGeometry, Group, LineSegments, Points, ShaderMaterial, Sphere, Vector3,
} from 'three'
import type { LineData, PointData } from './core'
import type { FlowerGeom } from './types'
import type { MaterialOpts, SharedUniforms } from './material'
import { makeLineMaterial, makePointMaterial } from './material'

/** GPU geometry for one flower design. Shared by every instance of it. */
export interface GeomHandle {
  name: string
  radius: number
  height: number
  pointGeo: BufferGeometry
  lineGeo?: BufferGeometry
  pointCount: number
  lineCount: number
}

function pointGeometry(d: PointData) {
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(d.pos, 3))
  g.setAttribute('normal', new BufferAttribute(d.nor, 3))
  g.setAttribute('aColor', new BufferAttribute(d.col, 3))
  g.setAttribute('aA', new BufferAttribute(d.a, 4))
  g.setAttribute('aB', new BufferAttribute(d.b, 2))
  g.boundingSphere = new Sphere(new Vector3(), 12) // generous: vertex shader moves points
  return g
}

function lineGeometry(d: LineData) {
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(d.pos, 3))
  g.setAttribute('aColor', new BufferAttribute(d.col, 4))
  g.setAttribute('aA', new BufferAttribute(d.a, 4))
  g.setAttribute('aB', new BufferAttribute(d.b, 2))
  g.boundingSphere = new Sphere(new Vector3(), 12)
  return g
}

export function makeHandle(f: FlowerGeom): GeomHandle {
  return {
    name: f.name,
    radius: f.radius,
    height: f.height,
    pointGeo: pointGeometry(f.points),
    lineGeo: f.lines && f.lines.count > 0 ? lineGeometry(f.lines) : undefined,
    pointCount: f.points.count,
    lineCount: f.lines?.count ?? 0,
  }
}

export function disposeHandle(h: GeomHandle) {
  h.pointGeo.dispose()
  h.lineGeo?.dispose()
}

/** one placed flower: a Points + optional LineSegments sharing a transform */
export class FlowerObject {
  group = new Group()
  points: Points
  lines?: LineSegments
  pointMat: ShaderMaterial
  lineMat?: ShaderMaterial
  handle: GeomHandle
  quality = 1
  constructor(handle: GeomHandle, shared: SharedUniforms, opts: MaterialOpts = {}) {
    this.handle = handle
    this.pointMat = makePointMaterial(shared, opts)
    this.points = new Points(handle.pointGeo, this.pointMat)
    this.points.frustumCulled = false
    this.group.add(this.points)
    if (handle.lineGeo) {
      this.lineMat = makeLineMaterial(shared, opts)
      this.lines = new LineSegments(handle.lineGeo, this.lineMat)
      this.lines.frustumCulled = false
      this.group.add(this.lines)
    }
  }
  set(name: string, v: number) {
    const a = this.pointMat.uniforms[name]
    if (a) a.value = v
    const b = this.lineMat?.uniforms[name]
    if (b) b.value = v
  }
  setTint(r: number, g: number, b: number) {
    this.pointMat.uniforms.uTint.value.setRGB(r, g, b)
    this.lineMat?.uniforms.uTint.value.setRGB(r, g, b)
  }
  setQuality(q: number) {
    this.quality = q
    this.points.geometry.setDrawRange(0, Math.floor(this.handle.pointCount * q))
    if (this.lines) this.lines.geometry.setDrawRange(0, Math.floor((this.handle.lineCount * q) / 2) * 2)
  }
  /** materials only: geometry belongs to the handle */
  dispose() {
    this.pointMat.dispose()
    this.lineMat?.dispose()
  }
}
