import * as THREE from 'three'
import { config } from '../config.js'
import { createGround } from './Ground.js'
import { createSky } from './Sky.js'
import { createLighting } from './Lighting.js'
import { ResourceManager } from './Resources.js'
import { AnimalManager } from './Animals.js'
import { SpiritVeinManager } from './SpiritVeins.js'
import { BossManager } from './Boss.js'
import { LandmarkManager } from './Landmarks.js'

export function createWorld() {
  const scene = new THREE.Scene()
  const baseFogColor = new THREE.Color(config.world.fogColor)
  scene.background = baseFogColor.clone()
  const fog = new THREE.Fog(config.world.fogColor, config.world.fogNear, config.world.fogFar)
  scene.fog = fog

  const sky = createSky()
  scene.add(sky)

  const ground = createGround()
  scene.add(ground.group)

  const lighting = createLighting()
  scene.add(lighting.group)

  const resources = new ResourceManager(scene)
  const animals = new AnimalManager(scene)
  const veins = new SpiritVeinManager(scene)
  const boss = new BossManager(scene)
  const landmarks = new LandmarkManager(scene)

  return {
    scene,
    sun: lighting.sun,
    fog,
    baseFogColor,
    resources,
    animals,
    veins,
    boss,
    landmarks,
    water: ground.water,
  }
}