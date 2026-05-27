import * as THREE from 'three'
import { input } from '../systems/InputManager'
import { PlayerController } from '../systems/PlayerController'

export type HubZone = 'stash' | 'forge' | 'merchant' | 'equipment' | 'dungeon'

interface ZoneMarker {
  zone:   HubZone
  mesh:   THREE.Mesh
  label:  THREE.Mesh
  pos:    THREE.Vector3
  radius: number
}

export class HubScene {
  scene:    THREE.Scene
  private camera: THREE.PerspectiveCamera
  private player: PlayerController
  private walls:  THREE.Mesh[] = []
  private zones:  ZoneMarker[]  = []
  private activeZone: HubZone | null = null
  onZoneEnter: ((zone: HubZone) => void) | null = null
  onZoneInteract: ((zone: HubZone) => void) | null = null

  constructor(camera: THREE.PerspectiveCamera) {
    this.camera = camera
    this.scene  = new THREE.Scene()
    this.scene.background = new THREE.Color(0x1a1a2e)
    this.scene.fog = new THREE.Fog(0x1a1a2e, 20, 60)

    this.buildHub()

    this.player = new PlayerController(this.scene, camera)
    this.player.setPosition(0, 0, 0)
    this.player.setWalls(this.walls)
    this.player.speed = 6

    input.onInteract = () => {
      if (this.activeZone) this.onZoneInteract?.(this.activeZone)
    }
  }

  private buildHub() {
    // Lighting
    const ambient = new THREE.AmbientLight(0x404060, 0.8)
    this.scene.add(ambient)
    const dir = new THREE.DirectionalLight(0xffeedd, 0.6)
    dir.position.set(5, 10, 5)
    this.scene.add(dir)

    // Floor
    const floorGeo = new THREE.PlaneGeometry(30, 40)
    const floorMat = new THREE.MeshLambertMaterial({ color: 0x2a2a3a })
    const floor = new THREE.Mesh(floorGeo, floorMat)
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    this.scene.add(floor)

    // Grid lines on floor
    const grid = new THREE.GridHelper(30, 15, 0x333355, 0x222244)
    grid.position.y = 0.01
    this.scene.add(grid)

    // Walls
    const wallMat = new THREE.MeshLambertMaterial({ color: 0x16213e })
    const wallDefs = [
      { x:  0, z: -20, w: 30, d: 1, h: 4 },
      { x:  0, z:  20, w: 30, d: 1, h: 4 },
      { x: -15, z: 0, w: 1, d: 40, h: 4 },
      { x:  15, z: 0, w: 1, d: 40, h: 4 },
    ]
    for (const wd of wallDefs) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(wd.w, wd.h, wd.d), wallMat)
      wall.position.set(wd.x, wd.h / 2, wd.z)
      this.scene.add(wall)
      this.walls.push(wall)
    }

    // Zone definitions
    const zoneDefs: { zone: HubZone; x: number; z: number; color: number; label: string }[] = [
      { zone: 'stash',     x: -8,  z: -12, color: 0x4477ff, label: 'STASH'     },
      { zone: 'forge',     x:  0,  z: -12, color: 0xff6600, label: 'FORGE'     },
      { zone: 'merchant',  x:  8,  z: -12, color: 0x44cc44, label: 'MERCHANT'  },
      { zone: 'equipment', x: -6,  z:  4,  color: 0xcc44cc, label: 'EQUIP'     },
      { zone: 'dungeon',   x:  0,  z:  14, color: 0xff2222, label: 'DUNGEON'   },
    ]

    for (const zd of zoneDefs) {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(1.8, 1.8, 0.1, 16),
        new THREE.MeshLambertMaterial({ color: zd.color, emissive: zd.color, emissiveIntensity: 0.3 }),
      )
      base.position.set(zd.x, 0.05, zd.z)
      this.scene.add(base)

      // Pillar
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.2, 3, 8),
        new THREE.MeshLambertMaterial({ color: zd.color, emissive: zd.color, emissiveIntensity: 0.5 }),
      )
      pillar.position.set(zd.x, 1.5, zd.z)
      this.scene.add(pillar)

      // Point light
      const light = new THREE.PointLight(zd.color, 1.5, 6)
      light.position.set(zd.x, 2, zd.z)
      this.scene.add(light)

      // "Label" plane (colored sign)
      const labelMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.5, 0.6),
        new THREE.MeshBasicMaterial({ color: zd.color, side: THREE.DoubleSide }),
      )
      labelMesh.position.set(zd.x, 3.2, zd.z)
      labelMesh.rotation.y = 0
      this.scene.add(labelMesh)

      this.zones.push({
        zone: zd.zone,
        mesh: base,
        label: labelMesh,
        pos:   new THREE.Vector3(zd.x, 0, zd.z),
        radius: 2.5,
      })
    }
  }

  update(delta: number) {
    this.player.update(delta)

    const playerPos  = this.player.getPosition()
    let   nearZone: HubZone | null = null

    for (const z of this.zones) {
      const dist = playerPos.distanceTo(z.pos)
      const inRange = dist < z.radius
      const mat = z.mesh.material as THREE.MeshLambertMaterial
      mat.emissiveIntensity = inRange ? 0.8 : 0.3
      z.label.rotation.y   = inRange ? Math.PI / 12 * Math.sin(Date.now() * 0.003) : 0
      if (inRange) nearZone = z.zone
    }

    if (nearZone !== this.activeZone) {
      this.activeZone = nearZone
      if (nearZone) this.onZoneEnter?.(nearZone)
    }
  }

  getPlayerPosition() { return this.player.getPosition() }

  dispose() {
    this.player.dispose()
    input.onInteract = null
  }
}
