import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

// Pega aquí tu Bot Token (@BotFather) y tu Chat ID (@userinfobot) antes de compilar el .exe,
// o configúralos en AppData/BarRestPOS/telemetry.json ({ "botToken": "...", "chatId": "..." }).
const DEFAULT_BOT_TOKEN = '9151732057:AAH-CuTH_seFBkpLAjMAUHMiaV-hwEnU3GQ'
const DEFAULT_CHAT_ID = '7733532802'

const DEDUP_WINDOW_MS = 60_000
const lastSentByKey = new Map()

function loadTelegramConfig(appDataPath) {
  let botToken = process.env.BARRESPOS_TELEGRAM_BOT_TOKEN || DEFAULT_BOT_TOKEN
  let chatId = process.env.BARRESPOS_TELEGRAM_CHAT_ID || DEFAULT_CHAT_ID

  if ((!botToken || !chatId) && appDataPath) {
    try {
      const cfgPath = path.join(appDataPath, 'BarRestPOS', 'telemetry.json')
      if (fs.existsSync(cfgPath)) {
        const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'))
        botToken = botToken || parsed?.botToken || ''
        chatId = chatId || parsed?.chatId || ''
      }
    } catch {
      // Ignorar archivo de telemetría inválido
    }
  }

  return {
    botToken: String(botToken || '').trim(),
    chatId: String(chatId || '').trim(),
  }
}

function readTailLog(logPath, maxLines = 12) {
  try {
    if (!logPath || !fs.existsSync(logPath)) return ''
    const content = fs.readFileSync(logPath, 'utf8')
    const lines = content.trim().split(/\r?\n/)
    return lines.slice(-maxLines).join('\n')
  } catch {
    return ''
  }
}

export function createErrorReporter({ app, logPath, writeLog }) {
  let appDataPath = ''
  try {
    appDataPath = app.getPath('appData')
  } catch {
    appDataPath = ''
  }

  return async function reportError({ source = 'APP', message = 'Error desconocido', details = '' } = {}) {
    const { botToken, chatId } = loadTelegramConfig(appDataPath)
    if (!botToken || !chatId) return

    const safeMessage = String(message || 'Error desconocido').slice(0, 500)
    const dedupKey = `${source}:${safeMessage}`
    const now = Date.now()
    const prev = lastSentByKey.get(dedupKey) || 0
    if (now - prev < DEDUP_WINDOW_MS) return
    lastSentByKey.set(dedupKey, now)

    const version = (() => {
      try {
        return app.getVersion()
      } catch {
        return 'desconocida'
      }
    })()

    const tail = readTailLog(logPath, 10)
    const sections = [
      `🚨 BarResPos v${version} — ${source}`,
      `🖥 Equipo: ${os.hostname()} (${process.platform})`,
      `🕒 Hora: ${new Date().toLocaleString()}`,
      `❌ Error: ${safeMessage}`,
    ]

    if (details) {
      sections.push(`📋 Detalle:\n${String(details).slice(0, 1200)}`)
    }
    if (tail) {
      sections.push(`📄 Último log:\n${tail.slice(-1200)}`)
    }

    const text = sections.join('\n\n').slice(0, 3900)

    try {
      const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(4000),
      })
      if (!res.ok && writeLog) {
        writeLog(`[TELEMETRY] Telegram respondió HTTP ${res.status}`)
      }
    } catch {
      // Sin internet o timeout: fallar en silencio para no afectar el POS local
    }
  }
}
