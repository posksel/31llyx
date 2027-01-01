const mineflayer = require('mineflayer')

const CONFIG = {
  host: 'yeyumc.bbroot.com',
  username: '31llyx',            // 机器人进服后的名字
  version: '26.1',               // 服务器版本，确认服务器就是这个版本再保留
  auth: 'offline'                // 离线服填 offline，正版服填 microsoft
}

const RETRY_DELAY = 10000        // 普通掉线后重连等待（毫秒）
const KICK_RETRY_DELAY = 60000   // 被踢出后重连等待（毫秒）

let bot = null
let afkTimer = null
let reconnectTimer = null

// 兜底：未捕获的异常、未处理的 Promise 错误一律不让它杀进程
process.on('uncaughtException', (err) => {
  console.log('捕获到未处理异常：', err.message)
})
process.on('unhandledRejection', (reason) => {
  console.log('捕获到未处理的 Promise 错误：', reason)
})

// 清掉上一轮的定时器和监听，避免新旧两个实例同时在线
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
  console.log('将在 ' + delay / 1000 + ' 秒后重连')
  reconnectTimer = setTimeout(start, delay)
}

function start () {
  cleanup()
  console.log('正在登录服务器...')

  let b
  try {
    b = mineflayer.createBot(CONFIG)
  } catch (err) {
    console.log('创建连接失败：', err.message)
    scheduleReconnect(RETRY_DELAY)
    return
  }
  bot = b
  let kicked = false

  // 只监听一次 spawn，避免重复开定时器
  b.once('spawn', () => {
    console.log('机器人已进服，开始挂机')
    afkTimer = setInterval(() => {
      if (!b.entity) return
      b.swingArm('right')
      b.look(b.entity.yaw + 0.1, b.entity.pitch, true)
    }, 30000)
  })

  b.on('kicked', (reason) => {
    kicked = true
    console.log('被踢出服务器：', reason)
  })

  b.on('error', (err) => {
    console.log('出错：', err.message)
  })

  b.on('end', (reason) => {
    console.log('连接断开：', reason)
    cleanup()
    scheduleReconnect(kicked ? KICK_RETRY_DELAY : RETRY_DELAY)
  })
}

start()
