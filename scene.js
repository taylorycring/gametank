import Phaser from 'phaser'
import { useGameStore } from '@/stores/gameStore'

export default class TankScene extends Phaser.Scene {
  constructor() {
    super('TankScene')
    this.gameStore = null
    this.player = null
    this.enemies = null
    this.playerBullets = null
    this.enemyBullets = null
    this.walls = null
    this.steelWalls = null
    this.base = null
    this.cursors = null
    this.lastFired = 0
    this.fireRate = 300
    this.enemyFireRate = 2000
  }

  init() {
    this.gameStore = useGameStore()
  }

  preload() {
    // 載入素材
    this.load.image('hull_player', '/assets/tank/hulls/hull_player.png')
    this.load.image('hull_enemy', '/assets/tank/hulls/hull_enemy.png')
    this.load.image('gun_player', '/assets/tank/weapons/gun_player.png')
    this.load.image('gun_enemy', '/assets/tank/weapons/gun_enemy.png')
    this.load.image('bullet', '/assets/tank/effects/bullet.png')
    this.load.image('ground', '/assets/tank/tiles/ground.png')
    this.load.image('brick', '/assets/tank/blocks/brick.png')
    this.load.image('steel', '/assets/tank/blocks/steel.png')
    this.load.image('explosion_1', '/assets/tank/effects/explosion_1.png')
    this.load.image('explosion_2', '/assets/tank/effects/explosion_2.png')
    this.load.image('explosion_3', '/assets/tank/effects/explosion_3.png')
    this.load.image('explosion_4', '/assets/tank/effects/explosion_4.png')
  }

  create() {
    // 背景
    this.add.rectangle(400, 300, 800, 600, 0x2d2d2d)

    // 建立地板背景
    this.createBackground()

    // 建立牆壁群組
    this.walls = this.physics.add.staticGroup()
    this.steelWalls = this.physics.add.staticGroup()

    // 建立關卡
    this.createLevel()

    // 建立基地
    this.createBase()

    // 建立玩家坦克
    this.createPlayer()

    // 建立子彈群組
    this.playerBullets = this.physics.add.group({
      defaultKey: 'bullet',
      maxSize: 10
    })

    this.enemyBullets = this.physics.add.group({
      defaultKey: 'bullet',
      maxSize: 20
    })

    // 建立敵人群組
    this.enemies = this.physics.add.group()
    this.spawnEnemies(3)

    // 設定碰撞
    this.setupCollisions()

    // 鍵盤控制
    this.cursors = this.input.keyboard.createCursorKeys()
    this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE)

    // 顯示提示
    this.add.text(400, 20, 'WASD/方向鍵移動，空白鍵射擊', {
      fontSize: '14px',
      fill: '#ffffff',
      fontFamily: 'Arial'
    }).setOrigin(0.5)

    // 定時生成敵人
    this.time.addEvent({
      delay: 8000,
      callback: () => {
        if (this.enemies.countActive() < 5) {
          this.spawnEnemy()
        }
      },
      loop: true
    })

    // 敵人 AI 定時器
    this.time.addEvent({
      delay: 500,
      callback: this.updateEnemyAI,
      callbackScope: this,
      loop: true
    })
  }

  createBackground() {
    // 使用較暗的背景色模擬戰場
    for (let x = 0; x < 800; x += 64) {
      for (let y = 40; y < 600; y += 64) {
        const shade = Phaser.Math.Between(0x1a1a1a, 0x2a2a2a)
        this.add.rectangle(x + 32, y + 32, 64, 64, shade)
      }
    }
  }

  createLevel() {
    // 簡化的關卡設計
    // 0 = 空, 1 = 磚牆, 2 = 鐵牆
    const level = [
      [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
      [0,1,1,0,0,1,1,0,0,1,1,0,0,1,1,0],
      [0,1,1,0,0,1,1,0,0,1,1,0,0,1,1,0],
      [0,1,1,0,0,1,1,2,2,1,1,0,0,1,1,0],
      [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
      [2,2,0,0,1,1,0,0,0,0,1,1,0,0,2,2],
      [0,0,0,0,1,1,0,0,0,0,1,1,0,0,0,0],
      [0,1,1,0,0,0,0,1,1,0,0,0,0,1,1,0],
      [0,1,1,0,0,0,0,1,1,0,0,0,0,1,1,0],
      [0,0,0,0,0,1,1,1,1,1,1,0,0,0,0,0],
    ]

    const tileSize = 40
    const offsetX = 80
    const offsetY = 80

    for (let row = 0; row < level.length; row++) {
      for (let col = 0; col < level[row].length; col++) {
        const x = offsetX + col * tileSize + tileSize / 2
        const y = offsetY + row * tileSize + tileSize / 2

        if (level[row][col] === 1) {
          const brick = this.walls.create(x, y)
          brick.setDisplaySize(tileSize, tileSize)
          this.createBrickGraphic(brick, x, y, tileSize)
        } else if (level[row][col] === 2) {
          const steel = this.steelWalls.create(x, y)
          steel.setDisplaySize(tileSize, tileSize)
          this.createSteelGraphic(steel, x, y, tileSize)
        }
      }
    }
  }

  createBrickGraphic(brick, x, y, size) {
    const graphics = this.add.graphics()
    graphics.fillStyle(0x8B4513, 1)
    graphics.fillRect(x - size/2, y - size/2, size, size)
    graphics.lineStyle(2, 0x654321)
    graphics.strokeRect(x - size/2, y - size/2, size, size)
    // 磚塊紋理
    graphics.lineStyle(1, 0x654321)
    graphics.lineBetween(x - size/2, y, x + size/2, y)
    graphics.lineBetween(x, y - size/2, x, y + size/2)
    brick.graphicsObj = graphics
  }

  createSteelGraphic(steel, x, y, size) {
    const graphics = this.add.graphics()
    graphics.fillStyle(0x808080, 1)
    graphics.fillRect(x - size/2, y - size/2, size, size)
    graphics.lineStyle(2, 0x606060)
    graphics.strokeRect(x - size/2, y - size/2, size, size)
    // 鐵牆紋理
    graphics.lineStyle(1, 0xa0a0a0)
    graphics.lineBetween(x - size/2, y - size/2, x + size/2, y + size/2)
    graphics.lineBetween(x + size/2, y - size/2, x - size/2, y + size/2)
    steel.graphicsObj = graphics
  }

  createBase() {
    // 基地位置
    const baseX = 400
    const baseY = 560

    // 基地圖形
    const baseGraphics = this.add.graphics()
    baseGraphics.fillStyle(0xFFD700, 1)
    baseGraphics.fillRect(baseX - 25, baseY - 25, 50, 50)
    baseGraphics.lineStyle(3, 0xFFA500)
    baseGraphics.strokeRect(baseX - 25, baseY - 25, 50, 50)

    // 鷹標誌
    this.add.text(baseX, baseY, '🦅', {
      fontSize: '30px'
    }).setOrigin(0.5)

    // 基地碰撞區域
    this.base = this.physics.add.staticImage(baseX, baseY)
    this.base.setSize(50, 50)
    this.base.setVisible(false)

    // 基地周圍的保護牆
    const protectWalls = [
      { x: baseX - 40, y: baseY - 10 },
      { x: baseX - 40, y: baseY + 20 },
      { x: baseX + 40, y: baseY - 10 },
      { x: baseX + 40, y: baseY + 20 },
      { x: baseX - 20, y: baseY - 35 },
      { x: baseX + 20, y: baseY - 35 }
    ]

    protectWalls.forEach(pos => {
      const brick = this.walls.create(pos.x, pos.y)
      brick.setDisplaySize(20, 20)
      this.createBrickGraphic(brick, pos.x, pos.y, 20)
    })
  }

  createPlayer() {
    // 玩家坦克
    this.player = this.physics.add.container(400, 520)

    // 坦克車體（使用圖形繪製）
    const hull = this.add.graphics()
    hull.fillStyle(0x4a7c4f, 1)
    hull.fillRect(-20, -25, 40, 50)
    hull.lineStyle(2, 0x3a6c3f)
    hull.strokeRect(-20, -25, 40, 50)

    // 坦克砲塔
    const turret = this.add.graphics()
    turret.fillStyle(0x5a8c5f, 1)
    turret.fillCircle(0, 0, 15)
    turret.fillRect(-4, -30, 8, 20)

    this.player.add([hull, turret])
    this.player.setSize(40, 50)
    this.player.body.setCollideWorldBounds(true)

    // 儲存方向
    this.player.direction = 'up'
    this.player.turret = turret
    this.player.hull = hull
  }

  spawnEnemies(count) {
    const spawnPoints = [
      { x: 60, y: 60 },
      { x: 400, y: 60 },
      { x: 740, y: 60 }
    ]

    for (let i = 0; i < count && i < spawnPoints.length; i++) {
      this.createEnemy(spawnPoints[i].x, spawnPoints[i].y)
    }
  }

  spawnEnemy() {
    const spawnPoints = [
      { x: 60, y: 60 },
      { x: 400, y: 60 },
      { x: 740, y: 60 }
    ]
    const point = Phaser.Utils.Array.GetRandom(spawnPoints)
    this.createEnemy(point.x, point.y)
  }

  createEnemy(x, y) {
    const enemy = this.physics.add.container(x, y)

    // 敵人坦克車體
    const hull = this.add.graphics()
    hull.fillStyle(0x8b0000, 1)
    hull.fillRect(-18, -22, 36, 44)
    hull.lineStyle(2, 0x6b0000)
    hull.strokeRect(-18, -22, 36, 44)

    // 敵人坦克砲塔
    const turret = this.add.graphics()
    turret.fillStyle(0xab2020, 1)
    turret.fillCircle(0, 0, 12)
    turret.fillRect(-3, -25, 6, 18)

    enemy.add([hull, turret])
    enemy.setSize(36, 44)
    enemy.body.setCollideWorldBounds(true)

    enemy.direction = 'down'
    enemy.turret = turret
    enemy.hull = hull
    enemy.lastFired = 0
    enemy.moveTimer = 0
    enemy.health = 1

    this.enemies.add(enemy)

    return enemy
  }

  setupCollisions() {
    // 玩家與牆壁碰撞
    this.physics.add.collider(this.player, this.walls)
    this.physics.add.collider(this.player, this.steelWalls)

    // 敵人與牆壁碰撞
    this.physics.add.collider(this.enemies, this.walls)
    this.physics.add.collider(this.enemies, this.steelWalls)
    this.physics.add.collider(this.enemies, this.enemies)

    // 玩家子彈與牆壁
    this.physics.add.collider(this.playerBullets, this.walls, this.bulletHitWall, null, this)
    this.physics.add.collider(this.playerBullets, this.steelWalls, this.bulletHitSteel, null, this)

    // 敵人子彈與牆壁
    this.physics.add.collider(this.enemyBullets, this.walls, this.bulletHitWall, null, this)
    this.physics.add.collider(this.enemyBullets, this.steelWalls, this.bulletHitSteel, null, this)

    // 玩家子彈打敵人
    this.physics.add.overlap(this.playerBullets, this.enemies, this.bulletHitEnemy, null, this)

    // 敵人子彈打玩家
    this.physics.add.overlap(this.enemyBullets, this.player, this.bulletHitPlayer, null, this)

    // 敵人子彈打基地
    this.physics.add.overlap(this.enemyBullets, this.base, this.bulletHitBase, null, this)

    // 子彈互相碰撞
    this.physics.add.overlap(this.playerBullets, this.enemyBullets, this.bulletsCollide, null, this)
  }

  update(time) {
    if (!this.player || !this.player.active) return

    const speed = 150
    this.player.body.setVelocity(0)

    // WASD 或方向鍵控制
    const keyW = this.input.keyboard.addKey('W')
    const keyA = this.input.keyboard.addKey('A')
    const keyS = this.input.keyboard.addKey('S')
    const keyD = this.input.keyboard.addKey('D')

    if (this.cursors.up.isDown || keyW.isDown) {
      this.player.body.setVelocityY(-speed)
      this.rotatePlayer('up')
    } else if (this.cursors.down.isDown || keyS.isDown) {
      this.player.body.setVelocityY(speed)
      this.rotatePlayer('down')
    }

    if (this.cursors.left.isDown || keyA.isDown) {
      this.player.body.setVelocityX(-speed)
      this.rotatePlayer('left')
    } else if (this.cursors.right.isDown || keyD.isDown) {
      this.player.body.setVelocityX(speed)
      this.rotatePlayer('right')
    }

    // 射擊
    if (this.spaceKey.isDown && time > this.lastFired + this.fireRate) {
      this.fireBullet(this.player, this.playerBullets, true)
      this.lastFired = time
    }

    // 敵人射擊
    this.enemies.getChildren().forEach(enemy => {
      if (enemy.active && time > enemy.lastFired + this.enemyFireRate) {
        this.fireBullet(enemy, this.enemyBullets, false)
        enemy.lastFired = time
      }
    })
  }

  rotatePlayer(direction) {
    if (this.player.direction === direction) return
    this.player.direction = direction

    // 清除並重繪
    this.player.hull.clear()
    this.player.turret.clear()

    switch (direction) {
      case 'up':
        this.player.hull.fillStyle(0x4a7c4f, 1)
        this.player.hull.fillRect(-20, -25, 40, 50)
        this.player.turret.fillStyle(0x5a8c5f, 1)
        this.player.turret.fillCircle(0, 0, 15)
        this.player.turret.fillRect(-4, -30, 8, 20)
        break
      case 'down':
        this.player.hull.fillStyle(0x4a7c4f, 1)
        this.player.hull.fillRect(-20, -25, 40, 50)
        this.player.turret.fillStyle(0x5a8c5f, 1)
        this.player.turret.fillCircle(0, 0, 15)
        this.player.turret.fillRect(-4, 10, 8, 20)
        break
      case 'left':
        this.player.hull.fillStyle(0x4a7c4f, 1)
        this.player.hull.fillRect(-25, -20, 50, 40)
        this.player.turret.fillStyle(0x5a8c5f, 1)
        this.player.turret.fillCircle(0, 0, 15)
        this.player.turret.fillRect(-30, -4, 20, 8)
        break
      case 'right':
        this.player.hull.fillStyle(0x4a7c4f, 1)
        this.player.hull.fillRect(-25, -20, 50, 40)
        this.player.turret.fillStyle(0x5a8c5f, 1)
        this.player.turret.fillCircle(0, 0, 15)
        this.player.turret.fillRect(10, -4, 20, 8)
        break
    }
  }

  updateEnemyAI() {
    this.enemies.getChildren().forEach(enemy => {
      if (!enemy.active) return

      // 隨機改變方向
      if (Math.random() < 0.3) {
        const directions = ['up', 'down', 'left', 'right']
        const newDir = Phaser.Utils.Array.GetRandom(directions)
        this.rotateEnemy(enemy, newDir)
      }

      // 根據方向移動
      const speed = 80
      switch (enemy.direction) {
        case 'up':
          enemy.body.setVelocity(0, -speed)
          break
        case 'down':
          enemy.body.setVelocity(0, speed)
          break
        case 'left':
          enemy.body.setVelocity(-speed, 0)
          break
        case 'right':
          enemy.body.setVelocity(speed, 0)
          break
      }
    })
  }

  rotateEnemy(enemy, direction) {
    if (enemy.direction === direction) return
    enemy.direction = direction

    enemy.hull.clear()
    enemy.turret.clear()

    switch (direction) {
      case 'up':
        enemy.hull.fillStyle(0x8b0000, 1)
        enemy.hull.fillRect(-18, -22, 36, 44)
        enemy.turret.fillStyle(0xab2020, 1)
        enemy.turret.fillCircle(0, 0, 12)
        enemy.turret.fillRect(-3, -25, 6, 18)
        break
      case 'down':
        enemy.hull.fillStyle(0x8b0000, 1)
        enemy.hull.fillRect(-18, -22, 36, 44)
        enemy.turret.fillStyle(0xab2020, 1)
        enemy.turret.fillCircle(0, 0, 12)
        enemy.turret.fillRect(-3, 7, 6, 18)
        break
      case 'left':
        enemy.hull.fillStyle(0x8b0000, 1)
        enemy.hull.fillRect(-22, -18, 44, 36)
        enemy.turret.fillStyle(0xab2020, 1)
        enemy.turret.fillCircle(0, 0, 12)
        enemy.turret.fillRect(-25, -3, 18, 6)
        break
      case 'right':
        enemy.hull.fillStyle(0x8b0000, 1)
        enemy.hull.fillRect(-22, -18, 44, 36)
        enemy.turret.fillStyle(0xab2020, 1)
        enemy.turret.fillCircle(0, 0, 12)
        enemy.turret.fillRect(7, -3, 18, 6)
        break
    }
  }

  fireBullet(tank, bulletGroup, isPlayer) {
    const bullet = bulletGroup.get()
    if (!bullet) return

    bullet.setActive(true)
    bullet.setVisible(true)

    const offset = 35
    let bulletX = tank.x
    let bulletY = tank.y
    let velocityX = 0
    let velocityY = 0
    const bulletSpeed = 400

    switch (tank.direction) {
      case 'up':
        bulletY -= offset
        velocityY = -bulletSpeed
        break
      case 'down':
        bulletY += offset
        velocityY = bulletSpeed
        break
      case 'left':
        bulletX -= offset
        velocityX = -bulletSpeed
        break
      case 'right':
        bulletX += offset
        velocityX = bulletSpeed
        break
    }

    bullet.setPosition(bulletX, bulletY)
    bullet.body.setVelocity(velocityX, velocityY)
    bullet.setTint(isPlayer ? 0xffff00 : 0xff6666)
    bullet.setDisplaySize(8, 8)

    // 子彈出界自動銷毀
    bullet.body.onWorldBounds = true
    bullet.body.world.on('worldbounds', (body) => {
      if (body.gameObject === bullet) {
        bullet.setActive(false)
        bullet.setVisible(false)
      }
    })
  }

  bulletHitWall(bullet, wall) {
    bullet.setActive(false)
    bullet.setVisible(false)

    // 銷毀磚牆
    if (wall.graphicsObj) {
      wall.graphicsObj.destroy()
    }
    wall.destroy()

    this.showExplosion(bullet.x, bullet.y, 0.5)
  }

  bulletHitSteel(bullet) {
    bullet.setActive(false)
    bullet.setVisible(false)
    this.showExplosion(bullet.x, bullet.y, 0.3)
  }

  bulletHitEnemy(bullet, enemy) {
    bullet.setActive(false)
    bullet.setVisible(false)

    this.showExplosion(enemy.x, enemy.y, 1)

    // 清理敵人的圖形
    enemy.hull.destroy()
    enemy.turret.destroy()
    enemy.destroy()

    this.gameStore.addScore(100)

    // 檢查勝利條件
    if (this.enemies.countActive() === 0) {
      this.time.delayedCall(500, () => {
        if (this.enemies.countActive() === 0) {
          this.winGame()
        }
      })
    }
  }

  bulletHitPlayer(bullet) {
    bullet.setActive(false)
    bullet.setVisible(false)

    this.showExplosion(this.player.x, this.player.y, 1)
    this.gameStore.loseLife()

    if (this.gameStore.lives <= 0) {
      this.player.hull.destroy()
      this.player.turret.destroy()
      this.player.destroy()
      this.gameOver()
    } else {
      // 重生
      this.player.setPosition(400, 520)
    }
  }

  bulletHitBase(bullet) {
    bullet.setActive(false)
    bullet.setVisible(false)

    this.showExplosion(400, 560, 1.5)
    this.gameOver()
  }

  bulletsCollide(bullet1, bullet2) {
    bullet1.setActive(false)
    bullet1.setVisible(false)
    bullet2.setActive(false)
    bullet2.setVisible(false)
    this.showExplosion(bullet1.x, bullet1.y, 0.5)
  }

  showExplosion(x, y, scale = 1) {
    const explosion = this.add.graphics()
    explosion.fillStyle(0xff6600, 1)
    explosion.fillCircle(x, y, 20 * scale)

    this.tweens.add({
      targets: explosion,
      alpha: 0,
      scale: 1.5,
      duration: 300,
      onComplete: () => explosion.destroy()
    })
  }

  gameOver() {
    this.physics.pause()

    this.add.rectangle(400, 300, 300, 150, 0x000000, 0.8)

    this.add.text(400, 270, 'GAME OVER', {
      fontSize: '36px',
      fill: '#ff4444',
      fontFamily: 'Arial',
      fontStyle: 'bold'
    }).setOrigin(0.5)

    this.add.text(400, 320, `Score: ${this.gameStore.score}`, {
      fontSize: '20px',
      fill: '#ffffff',
      fontFamily: 'Arial'
    }).setOrigin(0.5)

    this.add.text(400, 350, 'Click to Restart', {
      fontSize: '16px',
      fill: '#aaaaaa',
      fontFamily: 'Arial'
    }).setOrigin(0.5)

    this.input.once('pointerdown', () => {
      this.scene.restart()
      this.gameStore.resetGame()
    })
  }

  winGame() {
    this.physics.pause()

    this.add.rectangle(400, 300, 300, 150, 0x000000, 0.8)

    this.add.text(400, 270, 'VICTORY!', {
      fontSize: '36px',
      fill: '#44ff44',
      fontFamily: 'Arial',
      fontStyle: 'bold'
    }).setOrigin(0.5)

    this.add.text(400, 320, `Score: ${this.gameStore.score}`, {
      fontSize: '20px',
      fill: '#ffffff',
      fontFamily: 'Arial'
    }).setOrigin(0.5)

    this.add.text(400, 350, 'Click to Play Again', {
      fontSize: '16px',
      fill: '#aaaaaa',
      fontFamily: 'Arial'
    }).setOrigin(0.5)

    this.input.once('pointerdown', () => {
      this.scene.restart()
      this.gameStore.resetGame()
    })
  }
}
