require('dotenv').config({ quiet: true })

const nodeEnv = process.env.NODE_ENV || 'development'

module.exports = {
  clientOrigin: process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(',') : true,
  databaseUrl: process.env.DATABASE_URL,
  discordWebhookUrl: process.env.DISCORD_WEBHOOK_URL || '',
  env: nodeEnv,
  isProduction: nodeEnv === 'production',
  jwtSecret: process.env.JWT_SECRET || '',
  logLevel: process.env.LOG_LEVEL || 'info',
  port: Number(process.env.PORT || 4000),
  telegramBotToken: process.env.TELEGRAM_BOT_TOKEN || '',
  telegramChatId: process.env.TELEGRAM_CHAT_ID || '',
}
