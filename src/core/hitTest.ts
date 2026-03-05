import type { EditorElement } from '@/models/element';

export function hitTest(elements: EditorElement[], x: number, y: number) {
  // 大的优先
  const sorted = [...elements].sort((a, b) => b.zIndex - a.zIndex);

  for (const el of sorted) {
    if (x >= el.left && y >= el.top && x <= el.left + el.width && y <= el.top + el.height) {
      return el;
    }
  }
  return null;
}
