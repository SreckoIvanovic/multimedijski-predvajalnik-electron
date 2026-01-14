let items = [];
let selectedIndex = -1;

let repeat = false;
let shuffle = false;

const el = (id) => document.getElementById(id);

const listEl = el("list");
const videoEl = el("video");
const seekEl = el("seek");
const timeLabelEl = el("timeLabel");
const statusEl = el("status");

function setStatus(msg, isError = false) {
  statusEl.textContent = msg || "";
  statusEl.classList.toggle("error", !!isError);
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

function applyTheme(theme) {
  const link = document.getElementById("themeStylesheet");
  link.href = theme === "dark" ? "style-dark.css" : "style-light.css";
}

function setMeta(it) {
  el("metaTitle").textContent = it ? it.title : "Izberi element...";
  el("metaAuthor").textContent = it ? it.author : "-";
  el("metaCategory").textContent = it ? it.category : "-";
  el("metaDuration").textContent = it ? it.duration : "-";
}

function clearPlayerUi() {
  setMeta(null);
  videoEl.pause();
  videoEl.removeAttribute("src");
  videoEl.load();
  seekEl.value = "0";
  timeLabelEl.textContent = "00:00";
}

function renderList() {
  listEl.innerHTML = "";

  if (!items || items.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty";
    empty.textContent = "Ni podatkov. Klikni 'Nalozi podatke'.";
    listEl.appendChild(empty);
    return;
  }

  items.forEach((it, idx) => {
    const row = document.createElement("button");
    row.className = "list-item" + (idx === selectedIndex ? " selected" : "");
    row.type = "button";

    const thumb = document.createElement("img");
    thumb.className = "thumb";
    thumb.alt = "";
    thumb.src = it.thumbnail;

    const txt = document.createElement("div");
    txt.className = "txt";

    const t = document.createElement("div");
    t.className = "t";
    t.textContent = it.title;

    const a = document.createElement("div");
    a.className = "a";
    a.textContent = it.author;

    const c = document.createElement("div");
    c.className = "c";
    c.textContent = it.category;

    txt.appendChild(t);
    txt.appendChild(a);
    txt.appendChild(c);

    row.appendChild(thumb);
    row.appendChild(txt);

    row.addEventListener("click", () => selectIndex(idx, true));

    listEl.appendChild(row);
  });
}

function selectIndex(idx, autoplay) {
  if (!items || idx < 0 || idx >= items.length) return;

  selectedIndex = idx;
  const it = items[idx];

  setMeta(it);
  renderList();

  // Postavi video source
  videoEl.src = it.src;

  if (autoplay) {
    videoEl.play().catch(() => {});
  }

  setStatus(`Izbrano: ${it.title}`);
}

function nextIndex() {
  if (!items || items.length === 0) return -1;
  if (shuffle) return Math.floor(Math.random() * items.length);
  return (selectedIndex + 1) % items.length;
}

function prevIndex() {
  if (!items || items.length === 0) return -1;
  if (shuffle) return Math.floor(Math.random() * items.length);
  return (selectedIndex - 1 + items.length) % items.length;
}

el("btnPlayPause").addEventListener("click", () => {
  if (!videoEl.src) return;
  if (videoEl.paused) videoEl.play().catch(() => {});
  else videoEl.pause();
});

el("btnStop").addEventListener("click", () => {
  if (!videoEl.src) return;
  videoEl.pause();
  videoEl.currentTime = 0;
});

el("btnNext").addEventListener("click", () => {
  const ni = nextIndex();
  if (ni !== -1) selectIndex(ni, true);
});

el("btnPrev").addEventListener("click", () => {
  const pi = prevIndex();
  if (pi !== -1) selectIndex(pi, true);
});

el("btnRepeat").addEventListener("click", (e) => {
  repeat = !repeat;
  e.currentTarget.setAttribute("aria-pressed", String(repeat));
  setStatus(`Repeat: ${repeat ? "ON" : "OFF"}`);
});

el("btnShuffle").addEventListener("click", (e) => {
  shuffle = !shuffle;
  e.currentTarget.setAttribute("aria-pressed", String(shuffle));
  setStatus(`Shuffle: ${shuffle ? "ON" : "OFF"}`);
});

// Seek + time
videoEl.addEventListener("timeupdate", () => {
  if (!videoEl.duration || !isFinite(videoEl.duration)) return;
  const ratio = videoEl.currentTime / videoEl.duration;
  seekEl.value = String(Math.floor(ratio * 1000));
  timeLabelEl.textContent = formatTime(videoEl.currentTime);
});

seekEl.addEventListener("input", () => {
  if (!videoEl.duration || !isFinite(videoEl.duration)) return;
  const ratio = Number(seekEl.value) / 1000;
  videoEl.currentTime = ratio * videoEl.duration;
});

videoEl.addEventListener("ended", () => {
  if (repeat) {
    videoEl.currentTime = 0;
    videoEl.play().catch(() => {});
    return;
  }
  const ni = nextIndex();
  if (ni !== -1) selectIndex(ni, true);
});

// Top buttons
el("btnSettings").addEventListener("click", async () => {
  await window.electronAPI.openSettings();
});

el("btnLoad").addEventListener("click", async () => {
  const res = await window.electronAPI.pickJsonAndLoad();
  if (res && res.canceled) return;

  if (!res || !res.ok) {
    setStatus(res && res.msg ? res.msg : "Napaka pri nalaganju JSON-a.", true);
  } else {
    setStatus(`Nalozenih elementov: ${res.count}`);
  }
});

// IPC listeners
window.electronAPI.onThemeChanged(({ theme }) => {
  applyTheme(theme);
});

window.electronAPI.onDataLoaded(({ items: loaded }) => {
  items = loaded || [];
  selectedIndex = items.length > 0 ? 0 : -1;

  renderList();

  if (selectedIndex !== -1) {
    selectIndex(selectedIndex, false); // ne autoplay odmah
  } else {
    clearPlayerUi();
    setStatus("Ni podatkov. Klikni 'Nalozi podatke'.");
  }
});

(async function init() {
  const theme = await window.electronAPI.getTheme();
  applyTheme(theme);

  renderList();
  clearPlayerUi();
  setStatus("Ni podatkov. Klikni 'Nalozi podatke'.");
})();