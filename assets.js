export const assets = [
  {
    name: 'hulls',
    type: 'folder',
    expanded: true,
    children: [
      { name: 'hull_player.png', type: 'image', path: '/assets/tank/hulls/hull_player.png' },
      { name: 'hull_enemy.png', type: 'image', path: '/assets/tank/hulls/hull_enemy.png' }
    ]
  },
  {
    name: 'weapons',
    type: 'folder',
    expanded: true,
    children: [
      { name: 'gun_player.png', type: 'image', path: '/assets/tank/weapons/gun_player.png' },
      { name: 'gun_enemy.png', type: 'image', path: '/assets/tank/weapons/gun_enemy.png' }
    ]
  },
  {
    name: 'effects',
    type: 'folder',
    expanded: true,
    children: [
      { name: 'bullet.png', type: 'image', path: '/assets/tank/effects/bullet.png' },
      { name: 'explosion_1.png', type: 'image', path: '/assets/tank/effects/explosion_1.png' },
      { name: 'explosion_2.png', type: 'image', path: '/assets/tank/effects/explosion_2.png' },
      { name: 'explosion_3.png', type: 'image', path: '/assets/tank/effects/explosion_3.png' },
      { name: 'explosion_4.png', type: 'image', path: '/assets/tank/effects/explosion_4.png' }
    ]
  },
  {
    name: 'tiles',
    type: 'folder',
    expanded: true,
    children: [
      { name: 'ground.png', type: 'image', path: '/assets/tank/tiles/ground.png' }
    ]
  },
  {
    name: 'blocks',
    type: 'folder',
    expanded: true,
    children: [
      { name: 'brick.png', type: 'image', path: '/assets/tank/blocks/brick.png' },
      { name: 'steel.png', type: 'image', path: '/assets/tank/blocks/steel.png' }
    ]
  },
  {
    name: 'audio',
    type: 'folder',
    expanded: true,
    children: [
      { name: 'shoot.mp3', type: 'audio', path: '/assets/tank/audio/shoot.mp3' },
      { name: 'explosion.mp3', type: 'audio', path: '/assets/tank/audio/explosion.mp3' },
      { name: 'hit.mp3', type: 'audio', path: '/assets/tank/audio/hit.mp3' },
      { name: 'gameover.mp3', type: 'audio', path: '/assets/tank/audio/gameover.mp3' }
    ]
  }
]
