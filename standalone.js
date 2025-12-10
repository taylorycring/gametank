import Phaser from 'phaser'

// 模擬 gameStore
const mockGameStore = {
  score: 0,
  lives: 3,
  isPaused: false,
  isGameOver: false,
  addScore(points) {
    this.score += points
    console.log(`得分: ${this.score}`)
  },
  loseLife() {
    this.lives--
    if (this.lives <= 0) {
      this.isGameOver = true
    }
  },
  resetGame() {
    this.score = 0
    this.lives = 3
    this.isPaused = false
    this.isGameOver = false
  }
}

// 獨立版本的 TankScene
class TankScene extends Phaser.Scene {
  constructor() {
    super('TankScene')
    this.gameStore = mockGameStore
    this.player = null
    this.playerTurret = null
    this.enemies = null
    this.playerBullets = null
    this.enemyBullets = null
    this.walls = null
    this.steelWalls = null
    this.base = null
    this.cursors = null
    this.wasd = null
    this.lastFired = 0
    this.fireRate = 300
    this.enemyFireRate = 2000
    this.tankScale = 0.15  // 坦克縮放比例
    this.turretScale = 0.2 // 砲塔縮放比例
  }

  preload() {
    // 載入坦克素材
    this.load.image('player_hull', '/assets/hulls/player_hull.png')
    this.load.image('enemy_hull', '/assets/hulls/enemy_hull.png')
    this.load.image('player_turret', '/assets/weapons/player_turret.png')
    this.load.image('enemy_turret', '/assets/weapons/enemy_turret.png')
    this.load.image('bullet', '/assets/effects/bullet.png')
    this.load.image('explosion_1', '/assets/effects/explosion_1.png')
    this.load.image('explosion_2', '/assets/effects/explosion_2.png')
    this.load.image('explosion_3', '/assets/effects/explosion_3.png')
    this.load.image('brick', '/assets/blocks/brick.png')
    this.load.image('steel', '/assets/blocks/steel.png')
  }

  create() {
    // 背景
    this.add.rectangle(400, 300, 800, 600, 0x1a1a2e)

    // 建立地板背景格子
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
    this.playerBullets = this.physics.add.group()
    this.enemyBullets = this.physics.add.group()

    // 建立敵人群組
    this.enemies = this.physics.add.group()
    this.spawnEnemies(3)

    // 設定碰撞
    this.setupCollisions()

    // 鍵盤控制
    this.cursors = this.input.keyboard.createCursorKeys()
    this.wasd = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D
    })
    this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE)

    // 顯示標題
    this.add.text(400, 15, '🎖️ 坦克大戰', {
      fontSize: '24px',
      fill: '#FFD700',
      fontFamily: 'Arial',
      fontStyle: 'bold'
    }).setOrigin(0.5)

    // 顯示提示
    this.add.text(400, 40, 'WASD/方向鍵移動，空白鍵射擊', {
      fontSize: '12px',
      fill: '#aaaaaa',
      fontFamily: 'Arial'
    }).setOrigin(0.5)

    // 顯示分數和生命
    this.scoreText = this.add.text(650, 15, `分數: ${this.gameStore.score}`, {
      fontSize: '16px',
      fill: '#FFD700',
      fontFamily: 'Arial'
    })

    this.livesText = this.add.text(650, 35, `生命: ${'❤️'.repeat(this.gameStore.lives)}`, {
      fontSize: '14px',
      fill: '#FF6B6B',
      fontFamily: 'Arial'
    })

    // 敵人數量顯示
    this.enemyCountText = this.add.text(16, 15, `敵人: ${this.enemies.countActive()}`, {
      fontSize: '16px',
      fill: '#ff6666',
      fontFamily: 'Arial'
    })

    // 定時生成敵人
    this.time.addEvent({
      delay: 10000,
      callback: () => {
        if (this.enemies.countActive() < 5) {
          this.spawnEnemy()
        }
      },
      loop: true
    })

    // 敵人 AI 定時器
    this.time.addEvent({
      delay: 800,
      callback: this.updateEnemyAI,
      callbackScope: this,
      loop: true
    })
  }

  createBackground() {
    for (let x = 0; x < 800; x += 50) {
      for (let y = 55; y < 600; y += 50) {
        const shade = (Math.floor(x / 50) + Math.floor(y / 50)) % 2 === 0 ? 0x1e1e3e : 0x22224e
        this.add.rectangle(x + 25, y + 25, 50, 50, shade)
      }
    }
  }

  createLevel() {
    // 關卡設計 (0=空, 1=磚牆, 2=鐵牆)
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
          this.createBrick(x, y, tileSize)
        } else if (level[row][col] === 2) {
          this.createSteel(x, y, tileSize)
        }
      }
    }
  }

  createBrick(x, y, size) {
    const brick = this.walls.create(x, y, 'brick')
    brick.setDisplaySize(size, size)
    brick.setSize(size, size)
    brick.refreshBody()
  }

  createSteel(x, y, size) {
    const steel = this.steelWalls.create(x, y, 'steel')
    steel.setDisplaySize(size, size)
    steel.setSize(size, size)
    steel.refreshBody()
  }

  createBase() {
    const baseX = 400
    const baseY = 555

    // 基地圖形
    const baseGraphics = this.add.graphics()
    baseGraphics.fillStyle(0xFFD700, 1)
    baseGraphics.fillRect(baseX - 25, baseY - 25, 50, 50)
    baseGraphics.lineStyle(3, 0xFFA500)
    baseGraphics.strokeRect(baseX - 25, baseY - 25, 50, 50)

    // 鷹標誌
    this.add.text(baseX, baseY, '🦅', {
      fontSize: '28px'
    }).setOrigin(0.5)

    // 基地碰撞區域
    this.base = this.physics.add.staticSprite(baseX, baseY)
    this.base.setSize(50, 50)
    this.base.setVisible(false)

    // 基地周圍的保護牆
    const protectWalls = [
      { x: baseX - 35, y: baseY - 15 },
      { x: baseX - 35, y: baseY + 15 },
      { x: baseX + 35, y: baseY - 15 },
      { x: baseX + 35, y: baseY + 15 },
      { x: baseX - 15, y: baseY - 35 },
      { x: baseX + 15, y: baseY - 35 }
    ]

    protectWalls.forEach(pos => {
      this.createBrick(pos.x, pos.y, 20)
    })
  }

  createPlayer() {
    // 玩家坦克車體
    this.player = this.physics.add.sprite(400, 500, 'player_hull')
    this.player.setScale(this.tankScale)
    this.player.setCollideWorldBounds(true)
    this.player.setSize(this.player.width * 0.7, this.player.height * 0.7)
    this.player.direction = 'up'
    this.player.setDepth(10)
    this.player.setAngle(0) // 素材原本朝上

    // 玩家砲塔
    this.playerTurret = this.add.sprite(400, 500, 'player_turret')
    this.playerTurret.setScale(this.turretScale)
    this.playerTurret.setDepth(11)
    this.playerTurret.setAngle(0)
  }

  spawnEnemies(count) {
    const spawnPoints = [
      { x: 80, y: 80 },
      { x: 400, y: 80 },
      { x: 720, y: 80 }
    ]

    for (let i = 0; i < count && i < spawnPoints.length; i++) {
      this.createEnemy(spawnPoints[i].x, spawnPoints[i].y)
    }
  }

  spawnEnemy() {
    const spawnPoints = [
      { x: 80, y: 80 },
      { x: 400, y: 80 },
      { x: 720, y: 80 }
    ]
    const point = Phaser.Utils.Array.GetRandom(spawnPoints)

    // 檢查生成點是否有其他敵人
    let canSpawn = true
    this.enemies.getChildren().forEach(e => {
      if (Phaser.Math.Distance.Between(e.x, e.y, point.x, point.y) < 50) {
        canSpawn = false
      }
    })

    if (canSpawn) {
      this.createEnemy(point.x, point.y)
    }
  }

  createEnemy(x, y) {
    const enemy = this.physics.add.sprite(x, y, 'enemy_hull')
    enemy.setScale(this.tankScale)
    enemy.setCollideWorldBounds(true)
    enemy.setSize(enemy.width * 0.7, enemy.height * 0.7)
    enemy.direction = 'down'
    enemy.setAngle(180) // 朝下 (素材原本朝上，旋轉180度)
    enemy.lastFired = 0
    enemy.setDepth(10)

    // 敵人砲塔
    const turret = this.add.sprite(x, y, 'enemy_turret')
    turret.setScale(this.turretScale)
    turret.setAngle(180)
    turret.setDepth(11)
    enemy.turret = turret

    this.enemies.add(enemy)
    return enemy
  }

  setupCollisions() {
    // 玩家與牆壁
    this.physics.add.collider(this.player, this.walls)
    this.physics.add.collider(this.player, this.steelWalls)

    // 敵人與牆壁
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

    const speed = 180
    this.player.setVelocity(0)

    // 移動控制
    if (this.cursors.up.isDown || this.wasd.up.isDown) {
      this.player.setVelocityY(-speed)
      this.setPlayerDirection('up')
    } else if (this.cursors.down.isDown || this.wasd.down.isDown) {
      this.player.setVelocityY(speed)
      this.setPlayerDirection('down')
    }

    if (this.cursors.left.isDown || this.wasd.left.isDown) {
      this.player.setVelocityX(-speed)
      this.setPlayerDirection('left')
    } else if (this.cursors.right.isDown || this.wasd.right.isDown) {
      this.player.setVelocityX(speed)
      this.setPlayerDirection('right')
    }

    // 更新砲塔位置
    this.playerTurret.setPosition(this.player.x, this.player.y)

    // 射擊
    if (this.spaceKey.isDown && time > this.lastFired + this.fireRate) {
      this.fireBullet(this.player, true)
      this.lastFired = time
    }

    // 敵人射擊
    this.enemies.getChildren().forEach(enemy => {
      if (enemy.active && time > enemy.lastFired + this.enemyFireRate) {
        this.fireBullet(enemy, false)
        enemy.lastFired = time
      }
      // 更新敵人砲塔位置
      if (enemy.turret) {
        enemy.turret.setPosition(enemy.x, enemy.y)
      }
    })

    // 更新 UI
    this.scoreText.setText(`分數: ${this.gameStore.score}`)
    this.livesText.setText(`生命: ${'❤️'.repeat(Math.max(0, this.gameStore.lives))}`)
    this.enemyCountText.setText(`敵人: ${this.enemies.countActive()}`)
  }

  setPlayerDirection(direction) {
    if (this.player.direction === direction) return
    this.player.direction = direction

    // 素材原本朝上(0度)，所以：上=0, 下=180, 左=-90, 右=90
    const angles = { up: 0, down: 180, left: -90, right: 90 }
    this.player.setAngle(angles[direction])
    this.playerTurret.setAngle(angles[direction])
  }

  updateEnemyAI() {
    this.enemies.getChildren().forEach(enemy => {
      if (!enemy.active) return

      // 隨機改變方向
      if (Math.random() < 0.25) {
        const directions = ['up', 'down', 'left', 'right']
        const newDir = Phaser.Utils.Array.GetRandom(directions)
        this.setEnemyDirection(enemy, newDir)
      }

      // 根據方向移動
      const speed = 100
      switch (enemy.direction) {
        case 'up':
          enemy.setVelocity(0, -speed)
          break
        case 'down':
          enemy.setVelocity(0, speed)
          break
        case 'left':
          enemy.setVelocity(-speed, 0)
          break
        case 'right':
          enemy.setVelocity(speed, 0)
          break
      }
    })
  }

  setEnemyDirection(enemy, direction) {
    if (enemy.direction === direction) return
    enemy.direction = direction

    // 素材原本朝上(0度)，所以：上=0, 下=180, 左=-90, 右=90
    const angles = { up: 0, down: 180, left: -90, right: 90 }
    enemy.setAngle(angles[direction])
    if (enemy.turret) {
      enemy.turret.setAngle(angles[direction])
    }
  }

  fireBullet(tank, isPlayer) {
    const bullet = this.physics.add.sprite(tank.x, tank.y, 'bullet')
    bullet.setScale(0.5)
    bullet.setTint(isPlayer ? 0xffff00 : 0xff6666)

    if (isPlayer) {
      this.playerBullets.add(bullet)
    } else {
      this.enemyBullets.add(bullet)
    }

    const offset = 35
    const bulletSpeed = 450
    let velocityX = 0
    let velocityY = 0

    // 子彈角度：素材朝上(0度)
    switch (tank.direction) {
      case 'up':
        bullet.y -= offset
        velocityY = -bulletSpeed
        bullet.setAngle(0)
        break
      case 'down':
        bullet.y += offset
        velocityY = bulletSpeed
        bullet.setAngle(180)
        break
      case 'left':
        bullet.x -= offset
        velocityX = -bulletSpeed
        bullet.setAngle(-90)
        break
      case 'right':
        bullet.x += offset
        velocityX = bulletSpeed
        bullet.setAngle(90)
        break
    }

    bullet.setVelocity(velocityX, velocityY)
    bullet.setDepth(5)

    // 3秒後自動銷毀
    this.time.delayedCall(3000, () => {
      if (bullet.active) {
        bullet.destroy()
      }
    })
  }

  bulletHitWall(bullet, wall) {
    this.showExplosion(bullet.x, bullet.y, 0.5)
    bullet.destroy()
    wall.destroy()
  }

  bulletHitSteel(bullet) {
    this.showExplosion(bullet.x, bullet.y, 0.3)
    bullet.destroy()
  }

  bulletHitEnemy(bullet, enemy) {
    this.showExplosion(enemy.x, enemy.y, 1)
    bullet.destroy()

    if (enemy.turret) {
      enemy.turret.destroy()
    }
    enemy.destroy()

    this.gameStore.addScore(100)

    // 檢查勝利條件
    if (this.enemies.countActive() === 0) {
      this.time.delayedCall(1000, () => {
        if (this.enemies.countActive() === 0) {
          this.winGame()
        }
      })
    }
  }

  bulletHitPlayer(bullet, player) {
    this.showExplosion(player.x, player.y, 1)
    bullet.destroy()
    this.gameStore.loseLife()

    if (this.gameStore.lives <= 0) {
      this.playerTurret.destroy()
      player.destroy()
      this.gameOver()
    } else {
      // 重生
      player.setPosition(400, 500)
      this.playerTurret.setPosition(400, 500)
      player.direction = 'up'
      player.setAngle(0)
      this.playerTurret.setAngle(0)
    }
  }

  bulletHitBase(bullet) {
    this.showExplosion(400, 555, 2)
    bullet.destroy()
    this.gameOver()
  }

  bulletsCollide(bullet1, bullet2) {
    this.showExplosion(bullet1.x, bullet1.y, 0.5)
    bullet1.destroy()
    bullet2.destroy()
  }

  showExplosion(x, y, scale = 1) {
    // 使用載入的爆炸圖片
    const explosionKeys = ['explosion_1', 'explosion_2', 'explosion_3']
    const key = Phaser.Utils.Array.GetRandom(explosionKeys)

    const explosion = this.add.sprite(x, y, key)
    explosion.setScale(0.3 * scale)
    explosion.setDepth(20)

    this.tweens.add({
      targets: explosion,
      alpha: 0,
      scale: explosion.scale * 2,
      duration: 400,
      onComplete: () => explosion.destroy()
    })

    // 加入一些粒子效果
    const colors = [0xff6600, 0xff9900, 0xffcc00, 0xff3300]
    for (let i = 0; i < 5; i++) {
      const particle = this.add.circle(
        x + Phaser.Math.Between(-15, 15) * scale,
        y + Phaser.Math.Between(-15, 15) * scale,
        Phaser.Math.Between(2, 5) * scale,
        Phaser.Utils.Array.GetRandom(colors)
      )
      particle.setDepth(21)

      this.tweens.add({
        targets: particle,
        alpha: 0,
        scale: 2,
        duration: 300,
        onComplete: () => particle.destroy()
      })
    }
  }

  gameOver() {
    this.physics.pause()

    const overlay = this.add.rectangle(400, 300, 800, 600, 0x000000, 0.7)
    overlay.setDepth(100)

    this.add.text(400, 250, '💀 GAME OVER', {
      fontSize: '48px',
      fill: '#ff4444',
      fontFamily: 'Arial',
      fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(101)

    this.add.text(400, 320, `最終分數: ${this.gameStore.score}`, {
      fontSize: '24px',
      fill: '#ffffff',
      fontFamily: 'Arial'
    }).setOrigin(0.5).setDepth(101)

    this.add.text(400, 380, '點擊重新開始', {
      fontSize: '18px',
      fill: '#aaaaaa',
      fontFamily: 'Arial'
    }).setOrigin(0.5).setDepth(101)

    this.input.once('pointerdown', () => {
      this.gameStore.resetGame()
      this.scene.restart()
    })
  }

  winGame() {
    this.physics.pause()

    const overlay = this.add.rectangle(400, 300, 800, 600, 0x000000, 0.7)
    overlay.setDepth(100)

    this.add.text(400, 250, '🏆 VICTORY!', {
      fontSize: '48px',
      fill: '#44ff44',
      fontFamily: 'Arial',
      fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(101)

    this.add.text(400, 320, `最終分數: ${this.gameStore.score}`, {
      fontSize: '24px',
      fill: '#ffffff',
      fontFamily: 'Arial'
    }).setOrigin(0.5).setDepth(101)

    this.add.text(400, 380, '點擊再玩一次', {
      fontSize: '18px',
      fill: '#aaaaaa',
      fontFamily: 'Arial'
    }).setOrigin(0.5).setDepth(101)

    this.input.once('pointerdown', () => {
      this.gameStore.resetGame()
      this.scene.restart()
    })
  }
}

// 建立 Phaser 遊戲配置
const config = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  parent: 'game-container',
  backgroundColor: '#1a1a2e',
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 0 },
      debug: false
    }
  },
  scene: TankScene
}

// 啟動遊戲
window.addEventListener('load', () => {
  new Phaser.Game(config)
})
