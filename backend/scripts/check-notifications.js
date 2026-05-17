require('dotenv').config()

async function main() {
  const telegramToken = process.env.TELEGRAM_BOT_TOKEN || ''
  const telegramChatId = process.env.TELEGRAM_CHAT_ID || ''

  if (!telegramToken) {
    console.log('TELEGRAM: missing TELEGRAM_BOT_TOKEN')
    return
  }

  const me = await fetch(`https://api.telegram.org/bot${telegramToken}/getMe`)
  console.log(`TELEGRAM TOKEN: ${me.ok ? 'ok' : `failed ${me.status}`}`)
  if (!me.ok) {
    console.log(await safeResponseText(me))
    return
  }

  if (telegramChatId) {
    const testMessage = await fetch(`https://api.telegram.org/bot${telegramToken}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        chat_id: telegramChatId,
        disable_web_page_preview: true,
        text: 'Kamalamai notification test',
      }),
    })
    console.log(`TELEGRAM CHAT ID: configured`)
    console.log(`TELEGRAM TEST MESSAGE: ${testMessage.ok ? 'ok' : `failed ${testMessage.status}`}`)
    if (!testMessage.ok) console.log(await safeResponseText(testMessage))
    return
  }

  const updates = await fetch(`https://api.telegram.org/bot${telegramToken}/getUpdates`)
  if (!updates.ok) {
    console.log(`TELEGRAM UPDATES: failed ${updates.status}`)
    console.log(await safeResponseText(updates))
    return
  }

  const data = await updates.json()
  const chats = new Map()
  for (const item of data.result || []) {
    const chat = item.message?.chat || item.my_chat_member?.chat || item.channel_post?.chat
    if (chat?.id) chats.set(String(chat.id), chat.username || chat.title || chat.first_name || 'chat')
  }

  if (!chats.size) {
    console.log('TELEGRAM CHAT: no chat id found. Send one message to the bot, then run this again.')
    return
  }

  for (const [id, name] of chats) {
    console.log(`TELEGRAM_CHAT_ID=${id} (${name})`)
  }
}

async function safeResponseText(response) {
  const text = await response.text().catch(() => '')
  return text.replace(/\d{8,}:[A-Za-z0-9_-]+/g, '***').slice(0, 500)
}

main().catch((error) => {
  console.error(error.message)
  process.exit(1)
})
