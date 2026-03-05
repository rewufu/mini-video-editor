import type { EditorElement } from '@/models/element';

export function isVisible(el: EditorElement, t: number) {
  const start = el.start ?? 0;
  const end = start + (el.duration ?? 0);
  // 边界处理 容差
  const eps = 1e-3;
  return t + eps >= start && t <= end + eps;
}

export function compileRenderList(elements: EditorElement[], t: number) {
  return elements
    .filter((el) => isVisible(el, t))
    .slice()
    .sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0));
}
