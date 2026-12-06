import { Game } from './game/Game.js'

const app = document.querySelector('#app')
const hint = document.querySelector('#hint')
const game = new Game(app)

document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === game.renderer.domElement
  hint.classList.toggle('hidden', locked)
})

game.start()
