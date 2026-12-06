export const config = {
  world: {
    groundSize: 2000,
    terrainSize: 420,
    waterLevel: -0.35,
    fogColor: 0xc9d6c4,
    fogNear: 50,
    fogFar: 240,
  },
  player: {
    speed: 7.5,
    jumpSpeed: 8.4,
    gravity: 24,
    turnRate: 12,
    attackRange: 3.1,
    attackDamage: 25,
    attackCooldown: 0.45,
  },
  camera: {
    distance: 6.8,
    lookHeight: 1.35,
    minPitch: 0.12,
    maxPitch: 1.15,
    sensitivity: 0.0022,
    minHeight: 0.45,
  },
  resources: {
    count: 150,
    minSpawnRadius: 8,
    maxSpawnRadius: 165,
    interactDistance: 3.2,
  },
  animals: {
    count: 28,
    minSpawnRadius: 12,
    maxSpawnRadius: 160,
  },
}