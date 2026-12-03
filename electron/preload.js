const { contextBridge, ipcRenderer } = require('electron')

// Exponemos APIs del sistema seguras a la aplicación de React
contextBridge.exposeInMainWorld('electronAPI', {
  getSupportStatus: () => ipcRenderer.invoke('support:status'),
  exportSupportReport: () => ipcRenderer.invoke('support:export'),
  recordLoginResult: (result, durationMs) => ipcRenderer.send('support:login-result', result, durationMs),
  reportError: (payload) => ipcRenderer.send('support:report-error', payload),
  sendMessage: (channel, data) => {
    const validChannels = ['toMain']
    if (validChannels.includes(channel)) {
      ipcRenderer.send(channel, data)
    }
  },
  onMessage: (channel, callback) => {
    const validChannels = ['fromMain']
    if (validChannels.includes(channel)) {
      const subscription = (event, ...args) => callback(...args)
      ipcRenderer.on(channel, subscription)
      return () => ipcRenderer.removeListener(channel, subscription)
    }
  },
  openExternal: (url) => {
    ipcRenderer.send('open-external', url)
  }
})
