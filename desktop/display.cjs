const MODES = ['windowed', 'fullscreen', 'borderless'];
const RESOLUTIONS = ['auto', '1280x720', '1366x768', '1920x1080', '2560x1440', '2560x1080', '3440x1440'];
const SCALES = [0.85, 1, 1.15, 1.3, 1.5];

function normalizeDisplay(input) {
  return {
    mode: MODES.includes(input?.mode) ? input.mode : 'windowed',
    resolution: RESOLUTIONS.includes(input?.resolution) ? input.resolution : 'auto',
    scale: SCALES.includes(input?.scale) ? input.scale : 1,
  };
}

function windowedBounds(preferences, workArea) {
  const [w, h] = preferences.resolution === 'auto' ? [1200, 820] : preferences.resolution.split('x').map(Number);
  const width = Math.min(w, workArea.width), height = Math.min(h, workArea.height);
  return { width, height, x: workArea.x + Math.floor((workArea.width - width) / 2), y: workArea.y + Math.floor((workArea.height - height) / 2) };
}

module.exports = { normalizeDisplay, windowedBounds };
