const mineflayer = require('mineflayer')

const CONFIG = {
  host: 'yeyumc.bbroot.com',
  username: '31llyx',
  version: '26.1',
  auth: 'offline',
  checkTimeoutInterval: 120000
}

const RETRY_DELAY = 30000
const KICK_RETRY_DELAY = 120000

let bot = null
let afkTimer = null
let reconnectTimer = null
let activeTimer = null
let isMoving = false
let moveDirection = 0

// 全局兜底
process.on('uncaughtException', (err) => {
  console.log(`[${new Date().toLocaleString()}] 捕获异常：${err.message}`)
})
process.on('unhandledRejection', (reason) => {
  console.log(`[${new Date().toLocaleString()}] 捕获未处理Promise错误：${reason}`)
})

function cleanup () {
  if (afkTimer) { clearInterval(afkTimer); afkTimer = null }
  if (activeTimer) { clearInterval(activeTimer); activeTimer = null }
  if (bot) {
    bot.removeAllListeners()
    try { bot.end() } catch (e) {}
    bot = null
  }
}

function scheduleReconnect (delay) {
  if (reconnectTimer) clearTimeout(reconnectTimer)
  console.log(`将在 ${delay / 1000} 秒后自动重连`)
  reconnectTimer = setTimeout(start, delay)
}

// 轻量活跃系统
function startActiveBehavior () {
  if (activeTimer) clearInterval(activeTimer)
  
  // 每 15-45 秒随机执行一次活跃动作
  activeTimer = setInterval(() => {
    if (!bot || !bot.entity || bot.dead) return
    
    const actions = [
      'swing',      // 挥臂
      'look',       // 转头
      'crouch',     // 蹲下/站起
      'jump',       // 跳跃（如果在地面）
      'move'        // 移动一小段
    ]
    
    const action = actions[Math.floor(Math.random() * actions.length)]
    
    switch (action) {
      case 'swing':
        bot.swingArm(Math.random() > 0.5 ? 'left' : 'right')
        console.log('🎯 挥动武器')
        break
        
      case 'look':
        bot.look(
          bot.entity.position.x + (Math.random() - 0.5) * 10,
          bot.entity.position.y + (Math.random() - 0.5) * 5,
          bot.entity.position.z + (Math.random() - 0.5) * 10
        )
        console.log('👀 环顾四周')
        break
        
      case 'crouch':
        bot.setControlState('sneak', !bot.isSneaking)
        setTimeout(() => {
          if (bot) bot.setControlState('sneak', false)
        }, 2000)
        console.log('🧎 蹲下/站起')
        break
        
      case 'jump':
        if (bot.isMoving || !bot.isGrounded) break
        bot.setControlState('jump', true)
        setTimeout(() => {
          if (bot) bot.setControlState('jump', false)
        }, 300)
        console.log('🦘 跳跃')
        break
        
      case 'move':
        // 随机移动一小段距离
        const angle = Math.random() * Math.PI * 2
        const distance = 2 + Math.random() * 3
        moveDirection = angle
        isMoving = true
        console.log('🚶 移动位置')
        break
    }
  }, 15000 + Math.random() * 30000) // 15-45 秒随机间隔
}

// 持续移动行为（可选）
function startMovement () {
  if (activeTimer) clearInterval(activeTimer)
  
  activeTimer = setInterval(() => {
    if (!bot || !bot.entity || bot.dead) return
    
    // 每 30-60 秒移动一次，每次移动 3-5 秒
    const moveDuration = 3000 + Math.random() * 3000
    const moveTime = 30000 + Math.random() * 30000
    
    setTimeout(() => {
      if (!bot || !bot.entity || bot.dead) return
      
      bot.setControlState('forward', true)
      bot.setControlState('sprint', Math.random() > 0.7)
      
      setTimeout(() => {
        if (bot) {
          bot.setControlState('forward', false)
          bot.setControlState('sprint', false)
          isMoving = false
        }
      }, moveDuration)
    }, moveTime)
  }, 60000)
}

function start () {
  cleanup()
  console.log('正在向 Aternos 服务器发起登录...')
  
  try {
    bot = mineflayer.createBot(CONFIG)
  } catch (err) {
    console.log('创建连接失败：', err.message)
    scheduleReconnect(RETRY_DELAY)
    return
  }
  
  let kicked = false
  
  bot.on('login', () => console.log('登录握手完成，正在加载游戏世界...'))
  
  bot.once('spawn', () => {
    console.log('✅ 机器人真正进入游戏，开始挂机')
    console.log('当前服务器在线玩家列表：', Object.keys(bot.players))
    console.log('机器人当前坐标：', bot.entity.position)
    
    // 原有的防 AFK 动作（每 60 秒）
    afkTimer = setInterval(() => {
      if (!bot.entity) return
      bot.swingArm('right')
      bot.look(
        Math.random() * Math.PI * 2, 
        Math.random() * Math.PI - Math.PI/2, 
        false
      )
    }, 60000)
    
    // 新增：轻量活跃行为
    startActiveBehavior()
    
    // 可选：开启持续移动（更活跃，但可能引起注意）
    // startMovement()
  })
  
  bot.on('kicked', (reason) => {
    kicked = true
    console.log('❌ 被服务器踢出：', reason)
  })
  
  bot.on('error', (err) => {
    console.log('⚠️ 运行错误：', err.message)
  })
  
  bot.on('end', (reason) => {
    console.log('🔌 连接断开：', reason)
    cleanup()
    scheduleReconnect(kicked ? KICK_RETRY_DELAY : RETRY_DELAY)
  })
}

start()
