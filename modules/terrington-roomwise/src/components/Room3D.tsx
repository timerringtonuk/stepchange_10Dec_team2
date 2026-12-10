import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import type { Lookup } from '../logic'
import { buildRoomGroup, disposeGroup } from '../scene3d'
import type { FitStatus, Placement, Room } from '../types'

interface Props {
  room: Room
  placements: Placement[]
  lookup: Lookup
  status: Record<string, FitStatus>
}

interface Live {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  controls: OrbitControls
  group?: THREE.Group
}

export default function Room3D({ room, placements, lookup, status }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const live = useRef<Live | null>(null)
  const [unsupported, setUnsupported] = useState(false)

  // Content changes are detected by value so the scene is not rebuilt on every parent render.
  const contentKey = useMemo(() => JSON.stringify({ room, placements, status }), [room, placements, status])
  const latest = useRef({ room, placements, lookup, status })
  latest.current = { room, placements, lookup, status }

  useEffect(() => {
    const el = host.current
    if (!el) return
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true })
    } catch {
      setUnsupported(true)
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    el.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0xf8f6f1)
    scene.add(new THREE.AmbientLight(0xffffff, 0.75))
    const sun = new THREE.DirectionalLight(0xffffff, 1.1)
    sun.position.set(4, 8, 5)
    scene.add(sun)

    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.maxPolarAngle = Math.PI / 2.05
    controls.listenToKeyEvents(el)
    live.current = { scene, camera, controls }

    const resize = () => {
      const w = el.clientWidth || 600
      const h = Math.max(320, Math.round(w * 0.65))
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(el)

    let frame = 0
    const loop = () => {
      controls.update()
      renderer.render(scene, camera)
      frame = requestAnimationFrame(loop)
    }
    loop()

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      controls.dispose()
      if (live.current?.group) disposeGroup(live.current.group)
      renderer.dispose()
      renderer.domElement.remove()
      live.current = null
    }
  }, [])

  useEffect(() => {
    const l = live.current
    if (!l) return
    const { width, length } = room
    const reach = Math.max(width, length)
    l.camera.position.set(width / 2, reach * 0.95, length + reach * 0.95)
    l.controls.target.set(width / 2, 0.6, length / 2)
    l.controls.update()
  }, [room.width, room.length])

  useEffect(() => {
    const l = live.current
    if (!l) return
    if (l.group) {
      l.scene.remove(l.group)
      disposeGroup(l.group)
    }
    const c = latest.current
    l.group = buildRoomGroup(c.room, c.placements, c.lookup, c.status)
    l.scene.add(l.group)
  }, [contentKey])

  if (unsupported) {
    return <p className="error">Your browser couldn't start the 3D view (WebGL is unavailable). The plan view shows everything the 3D view does.</p>
  }

  return (
    <div
      ref={host}
      className="view3d"
      tabIndex={0}
      role="group"
      aria-label="3D view of the room. Drag to orbit, scroll or pinch to zoom, arrow keys to move the view. The plan view has the same information."
    />
  )
}
