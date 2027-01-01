const mineflayer = require('mineflayer')

const CONFIG = {
  host: 'yeyumc.bbroot.com',
  username: '31llyx',            // 机器人进服后的名字
  version: '26.1',
  auth: 'offline',
  // 自动探测服务器版本，不用手动填写
  checkTimeoutInterval: 120000
}

const RETRY_DELAY = 30000        // 普通掉线后30秒重连，避开Aternos限流
const KICK_RETRY_DELAY = 120000  // 被踢出后2分钟再重连，降低风控概率

let bot = null
let afkTimer = null
let reconnectTimer = null

// 全局兜底，绝对不让单次错误杀掉进程
process.on('uncaughtException', (err) => {
  console.log(`[${new Date().toLocaleString()}] 捕获异常：${err.message}`)
})
process.on('unhandledRejection', (reason) => {
  console.log(`[${new Date().toLocaleString()}] 捕获未处理Promise错误：${reason}`)
})

function cleanup () {
  if (afkTimer) {
    clearInterval(afkTimer)
    afkTimer = null
  }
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

function start () {
  cleanup()
  console.log('正在向Aternos服务器发起登录...')

  try {
    bot = mineflayer.createBot(CONFIG)
  } catch (err) {
    console.log('创建连接失败：', err.message)
    scheduleReconnect(RETRY_DELAY)
    return
  }
  let kicked = false

  bot.on('login', () => console.log('登录握手完成，正在加载游戏世界...'))

  // 真正进服才会触发，避免假进服
  bot.once('spawn', () => {
    console.log('✅ 机器人真正进入游戏，开始挂机')
    // 打印调试信息，确认机器人真实存在于服务器中
    console.log('当前服务器在线玩家列表：', Object.keys(bot.players))
    console.log('机器人当前坐标：', bot.entity.position)
    // 每60秒执行一次防AFK动作，模拟真实玩家
    afkTimer = setInterval(() => {
      if (!bot.entity) return
      bot.swingArm('right')
      bot.look(Math.random() * Math.PI * 2, Math.random() * Math.PI - Math.PI/2, false)
    }, 60000)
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
