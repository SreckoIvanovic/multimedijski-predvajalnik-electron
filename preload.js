const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  // Theme
  getTheme: () => ipcRenderer.invoke("app:getTheme"),
  setTheme: (theme) => ipcRenderer.invoke("app:setTheme", theme),
  onThemeChanged: (callback) => ipcRenderer.on("theme:changed", (_e, payload) => callback(payload)),

  // Settings modal
  openSettings: () => ipcRenderer.invoke("app:openSettings"),

  // Data loading
  pickJsonAndLoad: () => ipcRenderer.invoke("data:pickJsonAndLoad"),
  onDataLoaded: (callback) => ipcRenderer.on("data:loaded", (_e, payload) => callback(payload))
});