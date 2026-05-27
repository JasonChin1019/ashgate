import * as THREE from 'three'
import { EnemyType, EnemyDef, ENEMY_DEFS, getEnemyStatsForFloor } from '../data/enemies'
import { rollEnemyLoot } from '../data/lootTables'
import { useInventoryStore } from '../store/inventoryStore'
import { createItemInstance } from '../data/items'

type EnemyState = 'idle' | 'chase' | 'attack' | 'return' | 'dead'

export interface EnemyInstance {
  id:         number
  def:        EnemyDef
  mesh:       THREE.Group
  hpBarBg:    THREE.Mesh
  hpBarFill:  THREE.Mesh
  maxHp:      number
  currentHp:  number
  state:      EnemyState
  attackTime: number
  homePos:    THREE.Vector3
  projectile: THREE.Mesh | null
  projDir:    THREE.Vector3
  projActive: boolean
  floor:      number
}

let eidCounter = 0

export class EnemyManager {
  enemies:  EnemyInstance[] = []
  private scene: THREE.Scene
  private floor: number
  onEnemyDied: ((enemy: EnemyInstance) => void) | null = null

  constructor(scene: THREE.Scene, floor: number) {
    this.scene = scene
    this.floor = floor
  }

  spawnEnemy(type: EnemyType, position: THREE.Vector3): EnemyInstance {
    const def  = ENEMY_DEFS[type]
    const stats = getEnemyStatsForFloor(def, this.floor)

    const group = new THREE.Group()
    group.position.copy(position)

    // Body
    const bodyGeo = def.isElite
      ? new THREE.BoxGeometry(0.7 * def.scale, 1.2 * def.scale, 0.7 * def.scale)
      : new THREE.BoxGeometry(0.6 * def.scale, 1.0 * def.scale, 0.6 * def.scale)
    const body = new THREE.Mesh(bodyGeo, new THREE.MeshLambertMaterial({ color: def.color }))
    body.position.y = 0.6 * def.scale
    body.castShadow = true

    // Head
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.22 * def.scale, 8, 8),
      new THREE.MeshLambertMaterial({ color: 0xeecc88 }),
    )
    head.position.y = 1.35 * def.scale

    group.add(body, head)

    // HP bar
    const barW = 1.2
    const bg = new THREE.Mesh(
      new THREE.PlaneGeometry(barW, 0.12),
      new THREE.MeshBasicMaterial({ color: 0x330000, side: THREE.DoubleSide }),
    )
    bg.position.set(0, 2.2 * def.scale, 0)
    bg.rotation.x = -Math.PI / 4

    const fill = new THREE.Mesh(
      new THREE.PlaneGeometry(barW, 0.12),
      new THREE.MeshBasicMaterial({ color: 0xff2222, side: THREE.DoubleSide }),
    )
    fill.position.set(0, 2.2 * def.scale + 0.001, 0)
    fill.rotation.x = -Math.PI / 4
    group.add(bg, fill)

    this.scene.add(group)

    const enemy: EnemyInstance = {
      id:        eidCounter++,
      def,
      mesh:      group,
      hpBarBg:   bg,
      hpBarFill: fill,
      maxHp:     stats.hp,
      currentHp: stats.hp,
      state:     'idle',
      attackTime: 0,
      homePos:   position.clone(),
      projectile: null,
      projDir:   new THREE.Vector3(),
      projActive: false,
      floor:     this.floor,
    }
    this.enemies.push(enemy)
    return enemy
  }

  update(delta: number, playerPos: THREE.Vector3, playerAttackSphere: THREE.Sphere | null, onPlayerHit: (dmg: number) => void) {
    for (const e of this.enemies) {
      if (e.state === 'dead') continue
      this.updateEnemy(e, delta, playerPos, playerAttackSphere, onPlayerHit)
    }
    // Clean dead meshes
    this.enemies = this.enemies.filter(e => {
      if (e.state === 'dead' && e.mesh.visible === false) {
        this.scene.remove(e.mesh)
        return false
      }
      return true
    })
  }

  private updateEnemy(e: EnemyInstance, delta: number, playerPos: THREE.Vector3, attackSphere: THREE.Sphere | null, onPlayerHit: (dmg: number) => void) {
    const dist = e.mesh.position.distanceTo(playerPos)
    const stats = getEnemyStatsForFloor(e.def, e.floor)

    // State machine
    switch (e.state) {
      case 'idle': {
        if (dist < e.def.detectionRange) e.state = 'chase'
        // Slow patrol wobble
        e.mesh.position.x += Math.sin(Date.now() * 0.001 + e.id) * 0.003
        break
      }
      case 'chase': {
        if (dist > e.def.detectionRange * 2) { e.state = 'return'; break }
        if (dist <= e.def.attackRange) { e.state = 'attack'; break }
        const dir = playerPos.clone().sub(e.mesh.position).normalize()
        dir.y = 0
        e.mesh.position.addScaledVector(dir, e.def.speed * delta)
        e.mesh.lookAt(playerPos.x, e.mesh.position.y, playerPos.z)
        break
      }
      case 'attack': {
        e.attackTime += delta * 1000
        if (dist > e.def.attackRange * 1.5) { e.state = 'chase'; break }

        if (e.attackTime >= e.def.attackCooldown) {
          e.attackTime = 0
          if (e.def.isRanged) {
            this.fireProjectile(e, playerPos)
          } else {
            onPlayerHit(stats.attack)
          }
        }
        e.mesh.lookAt(playerPos.x, e.mesh.position.y, playerPos.z)
        break
      }
      case 'return': {
        const homeDist = e.mesh.position.distanceTo(e.homePos)
        if (homeDist < 0.2) { e.state = 'idle'; break }
        if (dist < e.def.detectionRange) { e.state = 'chase'; break }
        const dir = e.homePos.clone().sub(e.mesh.position).normalize()
        dir.y = 0
        e.mesh.position.addScaledVector(dir, e.def.speed * 0.5 * delta)
        break
      }
    }

    // Process ranged projectile
    if (e.projActive && e.projectile) {
      e.projectile.position.addScaledVector(e.projDir, 12 * delta)
      if (e.projectile.position.distanceTo(e.mesh.position) > 16) {
        e.projActive = false
        this.scene.remove(e.projectile)
        e.projectile = null
      } else if (e.projectile.position.distanceTo(playerPos) < 0.6) {
        onPlayerHit(stats.attack)
        e.projActive = false
        this.scene.remove(e.projectile)
        e.projectile = null
      }
    }

    // Check attack sphere hit (player melee)
    if (attackSphere && e.state !== 'dead') {
      const eSphere = new THREE.Sphere(e.mesh.position.clone().add(new THREE.Vector3(0, 0.8, 0)), 0.6)
      if (attackSphere.intersectsSphere(eSphere)) {
        // Damage is handled by combat system, not here
        // (we signal via returned data from getEnemiesInSphere)
      }
    }

    // Update HP bar
    const pct = e.currentHp / e.maxHp
    e.hpBarFill.scale.x = Math.max(0, pct)
    e.hpBarFill.position.x = -0.6 * (1 - pct)

    // Face camera (billboard HP bar)
    e.hpBarBg.lookAt(e.mesh.position.clone().add(new THREE.Vector3(0, 10, 5)))
    e.hpBarFill.lookAt(e.mesh.position.clone().add(new THREE.Vector3(0, 10, 5)))
  }

  private fireProjectile(e: EnemyInstance, target: THREE.Vector3) {
    if (e.projActive && e.projectile) {
      this.scene.remove(e.projectile)
    }
    const proj = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0x00ff88 }),
    )
    proj.position.copy(e.mesh.position).add(new THREE.Vector3(0, 1, 0))
    e.projDir = target.clone().sub(proj.position).normalize()
    e.projDir.y = 0
    e.projectile = proj
    e.projActive = true
    this.scene.add(proj)
  }

  getEnemiesInSphere(sphere: THREE.Sphere): EnemyInstance[] {
    return this.enemies.filter(e => {
      if (e.state === 'dead') return false
      const center = e.mesh.position.clone().add(new THREE.Vector3(0, 0.8, 0))
      return sphere.containsPoint(center)
    })
  }

  damageEnemy(e: EnemyInstance, dmg: number): boolean {
    e.currentHp -= dmg
    // Flash red
    ;(e.mesh.children[0] as THREE.Mesh).material = new THREE.MeshLambertMaterial({ color: 0xffffff })
    setTimeout(() => {
      if (e.mesh.children[0]) {
        ;(e.mesh.children[0] as THREE.Mesh).material = new THREE.MeshLambertMaterial({ color: e.def.color })
      }
    }, 80)

    if (e.currentHp <= 0) {
      this.killEnemy(e)
      return true
    }
    return false
  }

  private killEnemy(e: EnemyInstance) {
    e.state = 'dead'
    e.currentHp = 0
    e.mesh.visible = false
    if (e.projActive && e.projectile) {
      this.scene.remove(e.projectile)
      e.projActive = false
    }

    // Drop loot
    const inv = useInventoryStore.getState()
    const baseType = e.def.type.replace('elite_', '') as 'grunt' | 'archer' | 'brute'
    const drops = rollEnemyLoot(e.floor, baseType)
    for (const drop of drops) {
      if (drop.type === 'gold')  inv.addGold(drop.amount)
      if (drop.type === 'relic') inv.addRelic(drop.grade, drop.amount)
      if (drop.type === 'item')  inv.addToDungeon(createItemInstance(drop.item))
    }

    this.onEnemyDied?.(e)
  }

  respawnEnemies(types: EnemyType[]) {
    for (const type of types) {
      const angle = Math.random() * Math.PI * 2
      const r     = 8 + Math.random() * 4
      const pos   = new THREE.Vector3(Math.cos(angle) * r, 0, Math.sin(angle) * r)
      this.spawnEnemy(type, pos)
    }
  }

  getAliveCount() {
    return this.enemies.filter(e => e.state !== 'dead').length
  }

  dispose() {
    for (const e of this.enemies) {
      this.scene.remove(e.mesh)
      if (e.projectile) this.scene.remove(e.projectile)
    }
    this.enemies = []
  }
}
