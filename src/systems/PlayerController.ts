import * as THREE from 'three'
import { input } from './InputManager'

const CAMERA_RADIUS = 6
const CAMERA_HEIGHT = 3.5
const MOUSE_SENSITIVITY = 0.003

export class PlayerController {
  mesh:         THREE.Group
  camera:       THREE.PerspectiveCamera
  private yaw   = 0
  private pitch = 0.3
  private scene: THREE.Scene
  private walls: THREE.Mesh[] = []
  private _attackCooldown = 0
  private _attackRange    = 2.5
  private _attackAnim     = 0
  speed         = 5

  constructor(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    this.scene  = scene
    this.camera = camera

    // Player mesh: simple capsule-ish shape
    this.mesh = new THREE.Group()
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.35, 1.2, 8),
      new THREE.MeshLambertMaterial({ color: 0x3399ff }),
    )
    body.position.y = 0.6
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 8, 8),
      new THREE.MeshLambertMaterial({ color: 0xffcc88 }),
    )
    head.position.y = 1.5
    this.mesh.add(body, head)
    scene.add(this.mesh)
  }

  setPosition(x: number, y: number, z: number) {
    this.mesh.position.set(x, y, z)
  }

  setWalls(walls: THREE.Mesh[]) {
    this.walls = walls
  }

  update(delta: number) {
    // Camera rotation from mouse
    input.flush()
    this.yaw   -= input.mouseDelta.x * MOUSE_SENSITIVITY
    this.pitch -= input.mouseDelta.y * MOUSE_SENSITIVITY
    this.pitch  = Math.max(-0.1, Math.min(Math.PI / 3, this.pitch))

    // Movement direction (camera-relative)
    const forward = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw))
    const right   = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw))
    const move    = new THREE.Vector3()

    if (input.isDown('KeyW')) move.addScaledVector(forward, -1)
    if (input.isDown('KeyS')) move.addScaledVector(forward,  1)
    if (input.isDown('KeyA')) move.addScaledVector(right,   -1)
    if (input.isDown('KeyD')) move.addScaledVector(right,    1)

    if (move.lengthSq() > 0) {
      move.normalize().multiplyScalar(this.speed * delta)
      this.tryMove(move)
      this.mesh.rotation.y = Math.atan2(move.x, move.z)
    }

    // Camera orbit
    const pos = this.mesh.position
    this.camera.position.set(
      pos.x + CAMERA_RADIUS * Math.sin(this.yaw) * Math.cos(this.pitch),
      pos.y + CAMERA_HEIGHT + CAMERA_RADIUS * Math.sin(this.pitch),
      pos.z + CAMERA_RADIUS * Math.cos(this.yaw) * Math.cos(this.pitch),
    )
    this.camera.lookAt(pos.x, pos.y + 1, pos.z)

    // Attack cooldown
    if (this._attackCooldown > 0) this._attackCooldown -= delta * 1000
    if (this._attackAnim > 0) {
      this._attackAnim -= delta * 4
      this.mesh.children[0].rotation.x = Math.max(0, this._attackAnim) * 0.5
    }
  }

  private tryMove(delta: THREE.Vector3) {
    const next = this.mesh.position.clone().add(delta)
    const sphere = new THREE.Sphere(new THREE.Vector3(next.x, 0.6, next.z), 0.4)
    const box    = new THREE.Box3()

    for (const wall of this.walls) {
      wall.updateWorldMatrix(true, false)
      box.setFromObject(wall)
      if (box.intersectsSphere(sphere)) {
        // Try axis-separation: allow sliding
        const xNext = this.mesh.position.clone()
        xNext.x += delta.x
        const sx = new THREE.Sphere(new THREE.Vector3(xNext.x, 0.6, xNext.z), 0.4)
        if (!box.intersectsSphere(sx)) { delta.z = 0; continue }
        const zNext = this.mesh.position.clone()
        zNext.z += delta.z
        const sz = new THREE.Sphere(new THREE.Vector3(zNext.x, 0.6, zNext.z), 0.4)
        if (!box.intersectsSphere(sz)) { delta.x = 0; continue }
        delta.set(0, 0, 0)
        return
      }
    }
    this.mesh.position.add(delta)
  }

  canAttack() {
    return this._attackCooldown <= 0
  }

  triggerAttackAnim(cooldownMs: number) {
    this._attackCooldown = cooldownMs
    this._attackAnim     = 1
  }

  getAttackSphere(): THREE.Sphere {
    const dir = new THREE.Vector3(
      -Math.sin(this.mesh.rotation.y), 0, -Math.cos(this.mesh.rotation.y),
    )
    const center = this.mesh.position.clone().addScaledVector(dir, this._attackRange * 0.5)
    return new THREE.Sphere(center, this._attackRange)
  }

  getPosition(): THREE.Vector3 {
    return this.mesh.position.clone()
  }

  dispose() {
    this.scene.remove(this.mesh)
  }
}
