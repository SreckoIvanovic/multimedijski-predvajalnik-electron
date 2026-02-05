# Multimedijski Predvajalnik Electron

Electron desktop media player built as a university coursework project.

The app loads video playlist data from JSON files, validates the expected media schema, resolves local media and thumbnail paths, and presents a desktop video player with playlist navigation, playback controls, shuffle/repeat modes, and light/dark themes.

## Features

- Desktop media player built with Electron
- JSON playlist import through a native file picker
- Local media and thumbnail path resolution
- Playlist sidebar with title, author, category, and thumbnail metadata
- Play, pause, stop, previous, next, seek, shuffle, and repeat controls
- Light and dark theme settings saved in the Electron user data folder
- Secure renderer setup with `contextIsolation`, disabled `nodeIntegration`, and a preload IPC bridge
- Sample JSON playlists and media assets included for quick testing

## Tech Stack

- Electron
- Electron Forge
- HTML, CSS, and vanilla JavaScript
- Node.js file-system APIs in the main process

## Project Structure

```text
data/             Sample playlist JSON files, videos, and thumbnails
renderer/         Browser-window UI, styles, and player logic
forge.config.js   Electron Forge packaging config
main.js           Main process, windows, JSON loading, and IPC handlers
preload.js        Safe renderer API bridge
```

## Getting Started

Install dependencies:

```bash
npm install
```

Start the app in development mode:

```bash
npm start
```

Package the app:

```bash
npm run package
```

## Playlist Format

The app expects JSON files containing an array of video items:

```json
[
  {
    "id": 1,
    "title": "Sample video",
    "author": "Author",
    "category": "Nature",
    "duration": "00:13",
    "type": "video",
    "src": "media/sample1.mp4",
    "thumbnail": "thumbnails/thumb1.png"
  }
]
```

Relative `src` and `thumbnail` paths are resolved relative to the selected JSON file.

## Notes

This project was built as a desktop multimedia-player assignment and cleaned up for portfolio presentation.
