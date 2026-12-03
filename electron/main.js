import { app, BrowserWindow, dialog, shell, ipcMain } from 'electron'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { spawn, exec, execSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import { createErrorReporter } from './errorReporter.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// Directorio raíz de producción
const DIST_PATH = path.join(__dirname, '../dist')
const PUBLIC_PATH = app.isPackaged ? DIST_PATH : path.join(__dirname, '../public')

let win = null
let backendProcess = null
let backendState = 'pendiente'
let isAppQuitting = false
const supportEvents = []
const loginResults = new Set(['correcto', 'rechazado', 'sin-conexion', 'tiempo-agotado', 'servidor', 'otro'])

function recordSupportEvent(event, details = {}) {
  supportEvents.push({ timestamp: new Date().toISOString(), event, ...details })
  if (supportEvents.length > 100) supportEvents.shift()
}

function isSupportRequest(event) {
  if (!win || event.sender !== win.webContents || event.senderFrame !== win.webContents.mainFrame) return false
  if (!URL.canParse(event.senderFrame?.url)) return false
  const url = new URL(event.senderFrame.url)
  url.hash = ''
  const appUrl = process.env.VITE_DEV_SERVER_URL || pathToFileURL(path.join(DIST_PATH, 'index.html')).href
  return url.href === new URL(appUrl).href
}

function supportSnapshot() {
  return {
    version: app.getVersion(),
    backendState,
    events: supportEvents.slice(),
  }
}

ipcMain.on('support:login-result', (event, result, durationMs) => {
  if (!isSupportRequest(event) || !loginResults.has(result) || !Number.isFinite(durationMs)) return
  recordSupportEvent('inicio-sesion', { result, durationMs: Math.max(0, Math.round(durationMs)) })
})

ipcMain.handle('support:status', (event) => {
  if (!isSupportRequest(event)) throw new Error('Ventana no autorizada.')
  return supportSnapshot()
})

ipcMain.handle('support:export', async (event) => {
  if (!isSupportRequest(event)) throw new Error('Ventana no autorizada.')
  const report = supportSnapshot()
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    title: 'Exportar informe de soporte',
    defaultPath: 'BarResPos-diagnostico.json',
    filters: [{ name: 'Informe JSON', extensions: ['json'] }],
  })
  if (canceled || !filePath) return false
  await fs.promises.writeFile(filePath, JSON.stringify(report, null, 2), 'utf8')
  return true
})

// Configuración de un archivo de log robusto en la carpeta de usuario para depuración (máximo 5 MB)
const logPath = path.join(os.homedir(), 'barrespos-launch.log')
const MAX_LOG_BYTES = 5 * 1024 * 1024

function writeLog(message) {
  try {
    if (fs.existsSync(logPath)) {
      const stats = fs.statSync(logPath)
      if (stats.size > MAX_LOG_BYTES) {
        fs.writeFileSync(logPath, `[${new Date().toISOString()}] [LOG ROTATED: archivo reiniciado automáticamente al superar 5 MB]\n`)
      }
    }
    const timestamp = new Date().toISOString()
    fs.appendFileSync(logPath, `[${timestamp}] ${message}\n`)
  } catch (e) {
    console.error('No se pudo escribir en el log:', e)
  }
}

const reportError = createErrorReporter({ app, logPath, writeLog })

ipcMain.on('support:report-error', (event, payload) => {
  if (!isSupportRequest(event) || !payload || typeof payload !== 'object') return
  const source = String(payload.source || 'FRONTEND').slice(0, 60)
  const message = String(payload.message || 'Error en interfaz').slice(0, 500)
  const details = String(payload.details || '').slice(0, 1200)
  writeLog(`[${source}]: ${message}`)
  reportError({ source, message, details })
})

process.on('uncaughtException', (err) => {
  writeLog(`[MAIN UNCAUGHT]: ${err?.stack || err?.message || err}`)
  reportError({ source: 'ELECTRON MAIN', message: err?.message || String(err), details: err?.stack || '' })
})

process.on('unhandledRejection', (reason) => {
  const msg = reason instanceof Error ? reason.message : String(reason)
  const stack = reason instanceof Error ? reason.stack : ''
  writeLog(`[MAIN REJECTION]: ${stack || msg}`)
  reportError({ source: 'ELECTRON REJECTION', message: msg, details: stack })
})

/**
 * Preserva appsettings.json del cliente entre actualizaciones.
 * - Primera instalación: copia el appsettings.json incluido en el paquete hacia AppData\BarRestPOS\
 * - Actualizaciones siguientes: restaura el appsettings.json de AppData al directorio del backend
 *   (el instalador sobreescribió el del paquete con valores de fábrica, pero AppData no se toca).
 */
function ensureAppSettingsPersisted() {
  try {
    const barrestposAppData = path.join(app.getPath('appData'), 'BarRestPOS')
    const persistedSettings = path.join(barrestposAppData, 'appsettings.json')

    const backendDir = app.isPackaged
      ? path.join(process.resourcesPath, 'backend')
      : path.join(__dirname, '../../BarRestPOS-Nando-Food-Backend/bin/Debug/net9.0')
    const bundledSettings = path.join(backendDir, 'appsettings.json')

    if (!fs.existsSync(persistedSettings)) {
      // Primera instalación: guardar la config original en AppData para futuras actualizaciones
      if (fs.existsSync(bundledSettings)) {
        fs.mkdirSync(barrestposAppData, { recursive: true })
        fs.copyFileSync(bundledSettings, persistedSettings)
        writeLog('[CONFIG] Primera instalación: appsettings.json guardado en AppData.')
      }
    } else {
      // Actualización: restaurar la config del cliente al directorio del backend antes de arrancar
      if (fs.existsSync(bundledSettings)) {
        try {
          const raw = fs.readFileSync(persistedSettings, 'utf-8')
          const parsed = JSON.parse(raw)
          if (parsed?.Logging?.LogLevel && !parsed.Logging.LogLevel['Microsoft.EntityFrameworkCore.Database.Command']) {
            parsed.Logging.LogLevel['Microsoft.EntityFrameworkCore.Database.Command'] = 'Warning'
            fs.writeFileSync(persistedSettings, JSON.stringify(parsed, null, 2), 'utf-8')
          }
        } catch {
          // Mantener archivo intacto si no se pudo parsear
        }
        fs.copyFileSync(persistedSettings, bundledSettings)
        writeLog('[CONFIG] Actualización detectada: appsettings.json del cliente restaurado desde AppData.')
      }
    }
  } catch (err) {
    writeLog(`[CONFIG ERROR]: No se pudo preservar appsettings.json: ${err.message}`)
  }
}

function startBackend() {
  backendState = 'iniciando'
  recordSupportEvent('inicio-backend')
  const backendBinName = 'BarRestPOS.exe'
  let backendPath = ''

  if (app.isPackaged) {
    // En producción (dentro de los recursos empaquetados de Electron)
    backendPath = path.join(process.resourcesPath, 'backend', backendBinName)
  } else {
    // En desarrollo, apunta a la carpeta del proyecto backend hermano
    backendPath = path.join(__dirname, '../../BarRestPOS-Nando-Food-Backend/bin/Debug/net9.0', backendBinName)
  }

  writeLog('=== INICIANDO BACKEND LOCAL ===')
  writeLog(`Ruta del ejecutable: ${backendPath}`)
  writeLog(`¿El archivo ejecutable existe?: ${fs.existsSync(backendPath)}`)

  try {
    // Asegurar que no exista un proceso BarRestPOS.exe huérfano bloqueando el puerto 5000 o SQLite
    if (process.platform === 'win32') {
      try {
        execSync('taskkill /F /IM BarRestPOS.exe /T', { stdio: 'ignore', windowsHide: true })
      } catch {
        // No había procesos previos en ejecución
      }
    }

    const backendDir = path.dirname(backendPath)
    writeLog(`Directorio de trabajo (CWD): ${backendDir}`)

    backendProcess = spawn(backendPath, ['--urls', 'http://0.0.0.0:5000'], {
      cwd: backendDir,
      windowsHide: true
    })
    backendProcess.on('spawn', () => {
      backendState = 'proceso-iniciado'
      recordSupportEvent('proceso-backend-iniciado')
    })

    backendProcess.stdout.on('data', (data) => {
      writeLog(`[BACKEND STDOUT]: ${data.toString().trim()}`)
    })

    backendProcess.stderr.on('data', (data) => {
      writeLog(`[BACKEND STDERR]: ${data.toString().trim()}`)
    })

    backendProcess.on('error', (err) => {
      backendState = 'error'
      recordSupportEvent('error-backend', { code: ['ENOENT', 'EACCES', 'EPERM'].includes(err.code) ? err.code : 'OTRO' })
      writeLog(`[BACKEND ERROR]: ${err.message}`)
      reportError({ source: 'BACKEND ERROR', message: err.message, details: err.stack || '' })
    })

    backendProcess.on('exit', (code, signal) => {
      backendState = 'detenido'
      recordSupportEvent('salida-backend', { code, signal })
      writeLog(`[BACKEND EXIT]: El proceso del backend terminó con código ${code} y señal ${signal}`)
      if (!isAppQuitting && code !== 0 && code !== null) {
        reportError({
          source: 'BACKEND EXIT',
          message: `El backend se cerró inesperadamente (código ${code}, señal ${signal || 'ninguna'})`,
        })
      }
    })
  } catch (err) {
    backendState = 'error'
    recordSupportEvent('error-backend')
    writeLog(`[EXCEPCIÓN AL LANZAR]: ${err.message}`)
  }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 800,
    title: 'BarResPos',
    icon: path.join(PUBLIC_PATH, 'assets/images/barrespos.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  })

  // Configura un User-Agent moderno para evitar problemas con WhatsApp Web
  win.webContents.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36')

  // Oculta la barra de menú predeterminada (File, Edit, View, Window) para una vista nativa limpia
  win.setMenuBarVisibility(false)

  // Maximiza la ventana automáticamente para ocupar toda la pantalla
  win.maximize()

  // Configura el factor de zoom predeterminado al 90% (0.9)
  win.webContents.on('did-finish-load', () => {
    win.webContents.setZoomFactor(win.isMaximized() ? 0.9 : 0.8)
  })

  // Ajuste dinámico: Si el cliente achica la pantalla (restaurar), bajar a 80% para que quepa todo
  win.on('unmaximize', () => {
    win.webContents.setZoomFactor(0.8)
  })

  // Si el cliente vuelve a maximizar la pantalla, regresar al 90%
  win.on('maximize', () => {
    win.webContents.setZoomFactor(0.9)
  })

  // Captura y gestiona los atajos de teclado para Zoom de manera manual
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.control) {
      if (input.key === '=' || input.key === '+' || input.key === 'NumpadAdd') {
        const currentZoom = win.webContents.getZoomFactor()
        win.webContents.setZoomFactor(Math.min(1.5, currentZoom + 0.05)) // Máximo 150%
        event.preventDefault()
      } else if (input.key === '-' || input.key === 'NumpadSubtract') {
        const currentZoom = win.webContents.getZoomFactor()
        win.webContents.setZoomFactor(Math.max(0.8, currentZoom - 0.05)) // Mínimo 80%
        event.preventDefault()
      } else if (input.key === '0' || input.key === 'Numpad0') {
        win.webContents.setZoomFactor(0.9) // Restablecer al 90% por defecto
        event.preventDefault()
      }
    }
  })

  win.webContents.on('render-process-gone', (_event, details) => {
    writeLog(`[RENDERER GONE]: reason=${details?.reason} exitCode=${details?.exitCode}`)
    if (!isAppQuitting) {
      reportError({
        source: 'RENDERER GONE',
        message: `Ventana bloqueada o cerrada (${details?.reason || 'desconocido'})`,
      })
    }
  })

  // Si está corriendo el servidor de desarrollo de Vite
  if (process.env.VITE_DEV_SERVER_URL) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL)
    win.webContents.openDevTools()
  } else {
    // En producción, carga el index.html generado por Vite
    win.loadFile(path.join(DIST_PATH, 'index.html'))
  }
}

// Handler para abrir enlaces externos (como WhatsApp)
ipcMain.on('open-external', async (event, url) => {
  try {
    const isWhatsApp = url.includes('wa.me') || url.includes('api.whatsapp.com') || url.includes('web.whatsapp.com');
    if (isWhatsApp) {
      let phone = '';
      let text = '';
      try {
        const urlObj = new URL(url);
        if (urlObj.hostname.includes('wa.me')) {
          phone = urlObj.pathname.replace(/^\/+/, '');
          text = urlObj.searchParams.get('text') || '';
        } else {
          phone = urlObj.searchParams.get('phone') || '';
          text = urlObj.searchParams.get('text') || '';
        }
      } catch (err) {
        writeLog(`[WHATSAPP PARSE ERROR]: ${err.message}`);
      }

      if (phone) {
        // Limpiar el número de teléfono (debe contener solo dígitos, sin +, espacios ni guiones)
        phone = phone.replace(/\D/g, '');

        // Verificar si WhatsApp de escritorio está instalado en Windows
        const hasWhatsappApp = await new Promise((resolve) => {
          if (process.platform !== 'win32') {
            resolve(false);
            return;
          }
          exec('reg query HKCR\\whatsapp', (err) => {
            resolve(!err);
          });
        });

        if (hasWhatsappApp) {
          const desktopUrl = `whatsapp://send?phone=${phone}&text=${encodeURIComponent(text)}`;
          writeLog('[WHATSAPP TICKET]: Abriendo en aplicación de escritorio.');
          await shell.openExternal(desktopUrl);
          return;
        } else {
          // Si no está la app, abrimos directamente en WhatsApp Web
          const webUrl = `https://web.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(text)}`;
          writeLog('[WHATSAPP TICKET]: Abriendo en WhatsApp Web.');
          await shell.openExternal(webUrl);
          return;
        }
      }
    }
  } catch (err) {
    writeLog(`[WHATSAPP ERROR]: Error al procesar enlace de WhatsApp: ${err.message}`);
  }

  // Comportamiento por defecto para cualquier otro enlace
  shell.openExternal(url);
})

const gotTheLock = app.requestSingleInstanceLock()

if (!gotTheLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (win) {
      if (win.isMinimized()) win.restore()
      win.focus()
    }
  })

  app.whenReady().then(() => {
    ensureAppSettingsPersisted()
    startBackend()
    createWindow()
  })
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
    win = null
  }
})

app.on('before-quit', () => {
  isAppQuitting = true
})

app.on('will-quit', () => {
  isAppQuitting = true
  if (backendProcess) {
    console.log('Deteniendo backend local...')
    backendProcess.kill()
    backendProcess = null
  }
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})
