require('dotenv').config()
const logger = require('../src/utils/logger')

async function main() {
  const telegramToken = process.env.TELEGRAM_BOT_TOKEN || ''
  const telegramChatId = process.env.TELEGRAM_CHAT_ID || ''
  const discordWebhookUrl = process.env.DISCORD_WEBHOOK_URL || ''
  const testText = 'Kamalamai notification test'

  if (!telegramToken) {
    logger.warn('TELEGRAM: missing TELEGRAM_BOT_TOKEN')
  } else {
    await runCheck('TELEGRAM', () => checkTelegram(telegramToken, telegramChatId, testText))
  }

  if (!discordWebhookUrl) {
    logger.warn('DISCORD: missing DISCORD_WEBHOOK_URL')
  } else {
    await runCheck('DISCORD', () => checkDiscord(discordWebhookUrl, testText))
  }
}

async function runCheck(channel, action) {
  try {
    await action()
  } catch (error) {
    process.exitCode = 1
    logger.error({ error }, `${channel}: check failed`)
  }
}

async function checkTelegram(telegramToken, telegramChatId, testText) {
  const me = await fetch(`https://api.telegram.org/bot${telegramToken}/getMe`)
  logger.info(`TELEGRAM TOKEN: ${me.ok ? 'ok' : `failed ${me.status}`}`)
  if (!me.ok) {
    logger.error(await safeResponseText(me))
    return
  }

  if (telegramChatId) {
    const testMessage = await fetch(`https://api.telegram.org/bot${telegramToken}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        chat_id: telegramChatId,
        disable_web_page_preview: true,
        text: testText,
      }),
    })
    logger.info(`TELEGRAM CHAT ID: configured`)
    logger.info(`TELEGRAM TEST MESSAGE: ${testMessage.ok ? 'ok' : `failed ${testMessage.status}`}`)
    if (!testMessage.ok) logger.error(await safeResponseText(testMessage))
    return
  }

  const updates = await fetch(`https://api.telegram.org/bot${telegramToken}/getUpdates`)
  if (!updates.ok) {
    logger.error(`TELEGRAM UPDATES: failed ${updates.status}`)
    logger.error(await safeResponseText(updates))
    return
  }

  const data = await updates.json()
  const chats = new Map()
  for (const item of data.result || []) {
    const chat = item.message?.chat || item.my_chat_member?.chat || item.channel_post?.chat
    if (chat?.id) chats.set(String(chat.id), chat.username || chat.title || chat.first_name || 'chat')
  }

  if (!chats.size) {
    logger.warn('TELEGRAM CHAT: no chat id found. Send one message to the bot, then run this again.')
    return
  }

  for (const [id, name] of chats) {
    logger.info(`TELEGRAM_CHAT_ID=${id} (${name})`)
  }
}

async function checkDiscord(discordWebhookUrl, testText) {
  const response = await fetch(discordWebhookUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      allowed_mentions: { parse: [] },
      content: testText,
    }),
  })

  logger.info(`DISCORD WEBHOOK: ${response.ok ? 'ok' : `failed ${response.status}`}`)
  if (!response.ok) logger.error(await safeResponseText(response))
}

async function safeResponseText(response) {
  const text = await response.text().catch(() => '')
  return text.replace(/\d{8,}:[A-Za-z0-9_-]+/g, '***').slice(0, 500)
}

main().catch((error) => {
  logger.error(error)
  process.exit(1)
})
