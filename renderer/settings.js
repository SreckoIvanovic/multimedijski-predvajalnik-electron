function applyTheme(theme) {
  const link = document.getElementById("themeStylesheet");
  link.href = theme === "dark" ? "style-dark.css" : "style-light.css";
}

(async function init() {
  const theme = await window.electronAPI.getTheme();
  applyTheme(theme);

  const radio = document.querySelector(`input[name="theme"][value="${theme}"]`);
  if (radio) radio.checked = true;
})();

window.electronAPI.onThemeChanged(({ theme }) => {
  applyTheme(theme);
  const radio = document.querySelector(`input[name="theme"][value="${theme}"]`);
  if (radio) radio.checked = true;
});

document.getElementById("btnSave").addEventListener("click", async () => {
  const chosen = document.querySelector('input[name="theme"]:checked')?.value || "light";
  await window.electronAPI.setTheme(chosen);
});