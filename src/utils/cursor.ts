export function setCursor(type: 'default' | 'grabbing' | 'ew-resize') {
  document.body.style.cursor = type || 'default';
}
