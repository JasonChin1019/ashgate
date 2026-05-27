class InputManager {
  keys = new Set<string>()
  mouseButtons = new Set<number>()
  mouseDelta = { x: 0, y: 0 }
  private _pendingDelta = { x: 0, y: 0 }
  private _locked = false
  onAttack: (() => void) | null = null
  onInteract: (() => void) | null = null

  init() {
    document.addEventListener('keydown',   e => { this.keys.add(e.code); if (e.code === 'KeyE') this.onInteract?.() })
    document.addEventListener('keyup',     e => this.keys.delete(e.code))
    document.addEventListener('mousedown', e => {
      this.mouseButtons.add(e.button)
      if (e.button === 0) this.onAttack?.()
    })
    document.addEventListener('mouseup',   e => this.mouseButtons.delete(e.button))
    document.addEventListener('mousemove', e => {
      if (this.mouseButtons.has(2) || this._locked) {
        this._pendingDelta.x += e.movementX
        this._pendingDelta.y += e.movementY
      }
    })
    document.addEventListener('pointerlockchange', () => {
      this._locked = !!document.pointerLockElement
    })
    document.addEventListener('contextmenu', e => e.preventDefault())
  }

  flush() {
    this.mouseDelta = { ...this._pendingDelta }
    this._pendingDelta = { x: 0, y: 0 }
  }

  isDown(code: string) { return this.keys.has(code) }

  destroy() {
    // No-op for now — the game never fully destroys input
  }
}

export const input = new InputManager()
