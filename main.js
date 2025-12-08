const { app, BrowserWindow, ipcMain, dialog } = require("electron");
const path = require("path");
const fs = require("fs");
const { pathToFileURL } = require("url");

let mainWindow = null;
let settingsWindow = null;

const USER_DATA_DIR = app.getPath("userData");
const LAST_DATA_PATH = path.join(USER_DATA_DIR, "lastData.json");
const SETTINGS_PATH = path.join(USER_DATA_DIR, "settings.json");

function readJsonSafe(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJsonSafe(filePath, obj) {
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(obj, null, 2), "utf-8");
  } catch {
    // ignore
  }
}

function getSavedTheme() {
  const s = readJsonSafe(SETTINGS_PATH, { theme: "light" });
  return s.theme === "dark" ? "dark" : "light";
}

function setSavedTheme(theme) {
  writeJsonSafe(SETTINGS_PATH, { theme: theme === "dark" ? "dark" : "light" });
}

function validateItems(items) {
  if (!Array.isArray(items)) return { ok: false, msg: "JSON mora biti array." };

  const required = ["id", "title", "author", "category", "type", "src", "duration", "thumbnail"];

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (typeof it !== "object" || it === null) return { ok: false, msg: `Element ${i} ni objekt.` };
    for (const k of required) {
      if (!(k in it)) return { ok: false, msg: `Element ${i} manjka polje: ${k}` };
    }
    if (it.type !== "video") return { ok: false, msg: `Element ${i}: type mora biti "video".` };
  }

  return { ok: true };
}

function normalizeItems(items, baseDir) {
  return items.map((it) => {
    const out = { ...it };

    // src
    if (!/^https?:\/\//i.test(out.src) && !/^file:\/\//i.test(out.src)) {
      const abs = path.isAbsolute(out.src) ? out.src : path.join(baseDir, out.src);
      out.src = pathToFileURL(abs).toString();
    }

    // thumbnail
    if (typeof out.thumbnail === "string") {
      if (
        !out.thumbnail.startsWith("data:") &&
        !/^https?:\/\//i.test(out.thumbnail) &&
        !/^file:\/\//i.test(out.thumbnail)
      ) {
        const absT = path.isAbsolute(out.thumbnail) ? out.thumbnail : path.join(baseDir, out.thumbnail);
        out.thumbnail = pathToFileURL(absT).toString();
      }
    }

    return out;
  });
}

function sendToAllWindows(channel, payload) {
  BrowserWindow.getAllWindows().forEach((w) => {
    try {
      w.webContents.send(channel, payload);
    } catch {
      // ignore
    }
  });
}

function loadLastDataOnStart() {
  const saved = readJsonSafe(LAST_DATA_PATH, null);
  if (!saved || !saved.items || !saved.baseDir) return null;

  const v = validateItems(saved.items);
  if (!v.ok) return null;

  return normalizeItems(saved.items, saved.baseDir);
}

function createMainWindow(pendingTheme, pendingItems) {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.loadFile(path.join(__dirname, "renderer", "index.html"));

  // salji tek kad se renderer ucita
  mainWindow.webContents.once("did-finish-load", () => {
    mainWindow.webContents.send("theme:changed", { theme: pendingTheme });

    if (pendingItems) {
      mainWindow.webContents.send("data:loaded", { items: pendingItems });
    }
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

function openSettingsModal() {
  if (!mainWindow) return;

  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.focus();
    return;
  }

  settingsWindow = new BrowserWindow({
    width: 420,
    height: 260,
    parent: mainWindow,
    modal: true,
    resizable: false,
    minimizable: false,
    maximizable: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  settingsWindow.loadFile(path.join(__dirname, "renderer", "settings.html"));

  settingsWindow.on("closed", () => {
    settingsWindow = null;
  });
}

// IPC
ipcMain.handle("app:getTheme", () => getSavedTheme());

ipcMain.handle("app:setTheme", (_evt, theme) => {
  const t = theme === "dark" ? "dark" : "light";
  setSavedTheme(t);
  sendToAllWindows("theme:changed", { theme: t });
  return { ok: true };
});

ipcMain.handle("app:openSettings", () => {
  openSettingsModal();
  return { ok: true };
});

ipcMain.handle("data:pickJsonAndLoad", async () => {
  if (!mainWindow) return { ok: false, msg: "Main window ne obstaja." };

  const result = await dialog.showOpenDialog(mainWindow, {
    title: "Izberi JSON datoteko",
    properties: ["openFile"],
    filters: [{ name: "JSON", extensions: ["json"] }]
  });

  if (result.canceled || !result.filePaths || result.filePaths.length === 0) {
    return { ok: false, canceled: true };
  }

  const filePath = result.filePaths[0];

  try {
    const raw = fs.readFileSync(filePath, "utf-8");
    const parsed = JSON.parse(raw);

    const v = validateItems(parsed);
    if (!v.ok) return { ok: false, msg: v.msg };

    const normalized = normalizeItems(parsed, path.dirname(filePath));

    writeJsonSafe(LAST_DATA_PATH, { items: parsed, baseDir: path.dirname(filePath) });

    // posalji rendereru
    sendToAllWindows("data:loaded", { items: normalized });

    return { ok: true, count: normalized.length };
  } catch (e) {
    return { ok: false, msg: "Neuspesno nalaganje JSON-a: " + String(e.message || e) };
  }
});

app.whenReady().then(() => {
  const theme = getSavedTheme();
  const last = loadLastDataOnStart();

  createMainWindow(theme, last);

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      const t = getSavedTheme();
      const l = loadLastDataOnStart();
      createMainWindow(t, l);
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});