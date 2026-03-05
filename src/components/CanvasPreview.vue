<template>
  <canvas ref="canvasRef" :width="width" :height="height"></canvas>
</template>

<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from 'vue';
import type { EditorElement } from '@/models/element';
import { hitTest } from '@/core/hitTest';

const props = defineProps<{
  width: number;
  height: number;
  renderList: EditorElement[];
  selectedId: string | null;
}>();

const emit = defineEmits<{
  (e: 'select', id: string | null): void;
  (e: 'dragStart', payload: { id: string; x: number; y: number }): void;
  (e: 'dragMove', payload: { x: number; y: number }): void;
  (e: 'dragEnd'): void;
  (e: 'resizeMove', payload: { x: number; y: number }): void;
}>();

const canvasRef = ref<HTMLCanvasElement | null>(null);

const imgCache = new Map<string, HTMLImageElement>();

let rafId: number | null = null;
function requestDraw() {
  if (rafId != null) return;
  rafId = requestAnimationFrame(() => {
    rafId = null;
    draw();
  });
}
function getImage(src: string) {
  const cached = imgCache.get(src);
  if (cached) return cached;

  const img = new Image();
  img.src = src;
  img.onload = () => requestDraw(); //重绘
  imgCache.set(src, img);
  return img;
}

function draw() {
  const canvas = canvasRef.value;
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, props.width, props.height);
  for (const el of props.renderList) {
    drawElement(ctx, el);
  }
}

function drawElement(ctx: CanvasRenderingContext2D, el: EditorElement) {
  ctx.save();

  const rotate = ((el.rotate ?? 0) * Math.PI) / 180;
  const opacity = el.opacity ?? 1;

  const cx = el.left + el.width / 2;
  const cy = el.top + el.height / 2;

  ctx.globalAlpha = opacity;
  ctx.translate(cx, cy);
  ctx.rotate(rotate);
  ctx.translate(-el.width / 2, -el.height / 2);

  if (el.type === 'shape') {
    ctx.fillStyle = el.fill ?? 'rgba(0,0,0,0.2)';
    ctx.fillRect(0, 0, el.width, el.height);
  }
  if (el.type === 'text') {
    ctx.fillStyle = el.color ?? '#111';
    ctx.font = `${el.fontSize ?? 24}px ${el.fontFamily ?? 'sans-serif'}`;
    ctx.textBaseline = 'top';
    ctx.fillText(el.text, 0, 0);
  }
  if (el.type === 'image') {
    const img = getImage(el.src);

    // 加载完才画
    if (img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, 0, 0, el.width, el.height);
    }
  }

  // 选中高亮
  if (el.id === props.selectedId) {
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, el.width, el.height);

    // 右下角控制点
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(el.width - 4, el.height - 4, 8, 8);
  }

  ctx.restore();
}

let dragging = false;
let dragId: string | null = null;

let resizing = false;
let resizeId: string | null = null;

function handleMouseDown(e: MouseEvent) {
  const { x, y } = getMousePos(e);
  const target = hitTest(props.renderList, x, y);

  // resize模式
  if (target) {
    const localX = x - target.left;
    const localY = y - target.top;
    const size = 8;

    const isResize = localX >= target.width - size && localY >= target.height - size;
    if (isResize) {
      resizing = true;
      resizeId = target.id;
      emit('select', target.id);
    }
  }

  if (!target) {
    emit('select', null);
    return;
  }
  // selectedId.value = target?.id ?? null;
  emit('select', target.id);

  // 拖拽模式
  dragging = true;
  dragId = target.id;

  emit('dragStart', { id: target.id, x, y });
  requestDraw();
}

function handleMouseMove(e: MouseEvent) {
  const canvas = canvasRef.value;
  canvas.style.cursor = 'default';
  if (resizing && resizeId) {
    canvas.style.cursor = 'nwse-resize';
    const { x, y } = getMousePos(e);
    emit('resizeMove', { x, y });
    return;
  }

  if (!dragging || !dragId) return;
  canvas.style.cursor = 'move';
  const { x, y } = getMousePos(e);
  emit('dragMove', { x, y });
}

function handleMouseUp() {
  resizing = false;
  resizeId = null;
  if (!dragging || !dragId) return;
  dragging = false;
  dragId = null;
  emit('dragEnd');
}

function getMousePos(e: MouseEvent) {
  const rect = canvasRef.value!.getBoundingClientRect();
  return {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top,
  };
}

watch(
  () => props.renderList,
  () => requestDraw(),
  { deep: true },
);

watch(
  () => props.selectedId,
  () => requestDraw(),
);
let cleanup: (() => void) | null = null;
onMounted(() => {
  for (const el of props.renderList) {
    if (el.type === 'image') {
      getImage(el.src);
    }
  }
  requestDraw();

  const canvas = canvasRef.value;
  if (!canvas) return;

  canvas.addEventListener('mousedown', handleMouseDown);
  canvas.addEventListener('mousemove', handleMouseMove);
  window.addEventListener('mouseup', handleMouseUp);
  cleanup = () => {
    canvas.removeEventListener('mousedown', handleMouseDown);
    canvas.removeEventListener('mousemove', handleMouseMove);
    window.removeEventListener('mouseup', handleMouseUp);
  };
});
onBeforeUnmount(() => {
  if (rafId != null) cancelAnimationFrame(rafId);
  cleanup?.();
});
</script>
