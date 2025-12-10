import TankScene from './scene'
import { gameCode } from './code'
import { assets } from './assets'
import { prompts, mockResponses, welcomeMessage } from './prompts'

export default {
  id: 'tank',
  name: '坦克大戰',
  icon: '🎖️',
  description: '經典坦克大戰遊戲，保護基地並消滅所有敵人',
  scene: TankScene,
  gameCode,
  assets,
  prompts,
  mockResponses,
  welcomeMessage
}
