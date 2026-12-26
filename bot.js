const mineflayer = require('mineflayer')

// ===== 改成你自己的服务器信息（在 Aternos 面板首页能看到）=====
const CONFIG = {
  host: 'yeyumc.bbroot.com',        
  username: '31llyx'             // 机器人进服后的名字，随便起
  // version: '1.20.1',           // 一般不用填，会自动匹配版本
  // auth: 'microsoft'            // 只有开了正版验证才需要，见下方说明
}
// ===============================================================

function start () {
  const bot = mineflayer.createBot(CONFIG)
  let timer = null

  bot.on('login', () => console.log('正在登录服务器...'))
  bot.on('spawn', () => {
    console.log('机器人已进服，开始挂机')
    timer = setInterval(() => {
      bot.swingArm('right')
      bot.look(bot.entity.yaw + 0.1, bot.entity.pitch, true)
    }, 30000)
  })
  bot.on('kicked', (r) => console.log('被踢出服务器：', r))
  bot.on('error', (e) => console.log('出错：', e.message))
  bot.on('end', () => {
    console.log('连接断开，10 秒后自动重连...')
    if (timer) clearInterval(timer)
    setTimeout(start, 10000)
  })
}

start()
