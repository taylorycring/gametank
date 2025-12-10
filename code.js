export const gameCode = `// 坦克大戰遊戲 - Phaser 3
class TankScene extends Phaser.Scene {
  constructor() {
    super('TankScene')
  }

  preload() {
    // 載入坦克素材
    this.load.image('hull_player', '/assets/tank/hulls/hull_player.png')
    this.load.image('hull_enemy', '/assets/tank/hulls/hull_enemy.png')
    this.load.image('gun_player', '/assets/tank/weapons/gun_player.png')
    this.load.image('bullet', '/assets/tank/effects/bullet.png')
    this.load.image('brick', '/assets/tank/blocks/brick.png')
    this.load.image('steel', '/assets/tank/blocks/steel.png')
  }

  create() {
    // 建立關卡地圖
    this.createLevel()

    // 建立玩家坦克
    this.player = this.physics.add.container(400, 520)
    this.player.direction = 'up'

    // 建立敵人群組
    this.enemies = this.physics.add.group()
    this.spawnEnemies(3)

    // 建立子彈群組
    this.playerBullets = this.physics.add.group()
    this.enemyBullets = this.physics.add.group()

    // 設定碰撞檢測
    this.physics.add.collider(this.player, this.walls)
    this.physics.add.collider(this.enemies, this.walls)
    this.physics.add.overlap(this.playerBullets, this.enemies, this.hitEnemy, null, this)
    this.physics.add.overlap(this.enemyBullets, this.player, this.hitPlayer, null, this)

    // 鍵盤控制
    this.cursors = this.input.keyboard.createCursorKeys()
  }

  update() {
    // 玩家移動控制
    if (this.cursors.up.isDown) {
      this.player.body.setVelocityY(-150)
      this.player.direction = 'up'
    } else if (this.cursors.down.isDown) {
      this.player.body.setVelocityY(150)
      this.player.direction = 'down'
    }

    if (this.cursors.left.isDown) {
      this.player.body.setVelocityX(-150)
      this.player.direction = 'left'
    } else if (this.cursors.right.isDown) {
      this.player.body.setVelocityX(150)
      this.player.direction = 'right'
    }

    // 空白鍵射擊
    if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
      this.fireBullet()
    }
  }

  fireBullet() {
    const bullet = this.playerBullets.create(this.player.x, this.player.y, 'bullet')

    switch (this.player.direction) {
      case 'up':
        bullet.setVelocityY(-400)
        break
      case 'down':
        bullet.setVelocityY(400)
        break
      case 'left':
        bullet.setVelocityX(-400)
        break
      case 'right':
        bullet.setVelocityX(400)
        break
    }
  }

  hitEnemy(bullet, enemy) {
    bullet.destroy()
    enemy.destroy()
    this.addScore(100)
  }

  hitPlayer(bullet, player) {
    bullet.destroy()
    this.loseLife()
  }
}`
