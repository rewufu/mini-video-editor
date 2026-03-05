<template>
  <div class="app">
    <header class="header">
      <div class="title">
        <h1>Mini Video Editor</h1>
        <p>Vue3 + Canvas · Timeline · JSON Export</p>
      </div>

      <div class="toolbar">
        <button class="btn primary" @click="toggle">
          {{ playing ? 'Pause' : 'Play' }}
        </button>

        <div class="time">
          <span class="badge">t</span>
          <span>{{ currentTime.toFixed(2) }}s</span>
          <span class="muted">/ {{ duration.toFixed(2) }}s</span>
        </div>

        <input
          class="range"
          type="range"
          min="0"
          :max="duration"
          step="0.01"
          :value="currentTime"
          @input="onRange"
        />

        <button class="btn" @click="exportJSON">下载JSON</button>
      </div>
    </header>

    <main class="main">
      <section class="stage">
        <div class="stageInner">
          <div class="canvasShell">
            <CanvasPreview
              :width="canvasWidth"
              :height="canvasHeight"
              :render-list="renderList"
              :selectedId="selectedId"
              @select="onSelect"
              @dragStart="onDragStart"
              @dragMove="onDragMove"
              @dragEnd="onDragEnd"
              @resizeMove="onResizeMove"
            />
          </div>
        </div>
        <div class="stageMeta">
          <span class="pill">Canvas: {{ canvasWidth }}×{{ canvasHeight }}</span>
          <span class="pill">Elements: {{ elements.length }}</span>
          <span v-if="selectedId" class="pill strong">Selected: {{ selectedId }}</span>
        </div>
      </section>

      <section class="timelineWrap">
        <div class="timelineHeader">
          <div class="timelineTitle">Timeline</div>
          <div class="timelineHint">拖动块调整 start，拖动右侧把手调整 duration</div>
        </div>

        <div class="timeline" ref="timelineRef" @mouseleave="resetCursor">
          <!-- playhead -->
          <div class="playhead" :style="{ left: currentTime * pxPreSecond + 'px' }"></div>

          <div
            v-for="(el, index) in elements"
            :key="el.id"
            class="timeline-item"
            :class="{ selected: el.id === selectedId }"
            :style="getTimelineStyle(el, index)"
            @mousedown="handleTimelineMouseDown($event, el)"
          >
            <div class="timeline-label">
              <span class="dot" :style="{ background: getColor(index) }"></span>
              <span class="labelText">{{ el.type }}</span>
              <span class="labelMuted">{{ el.start.toFixed(2) }}s</span>
            </div>

            <div class="timeline-handle" title="Resize duration"></div>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
import { ref, onBeforeUnmount, onMounted } from 'vue';
import { useEditorStore } from './store/editor';
import CanvasPreview from './components/CanvasPreview.vue';
import type { EditorElement } from './models/element';
import { useTimelineDrag } from './composables/useTimelineDrag';
import { setCursor } from './utils/cursor';

const { currentTime, duration, playing, elements, renderList, seek, selectedId } = useEditorStore();

const canvasWidth = 800;
const canvasHeight = 450;

let dragOffsetX = 0;
let dragOffsetY = 0;

function onSelect(id: string | null) {
  // 播放时不可选不可拖
  if (playing.value) return;
  selectedId.value = id;
}

function onDragStart({ id, x, y }: { id: string; x: number; y: number }) {
  // 播放时不可选不可拖
  if (playing.value) return;
  selectedId.value = id;
  const el = elements.value.find((e) => e.id === id);
  if (!el) return;
  dragOffsetX = x - el.left;
  dragOffsetY = y - el.top;
}

function onDragMove({ x, y }: { x: number; y: number }) {
  if (playing.value) return;
  if (!selectedId.value) return;
  const el = elements.value.find((e) => e.id === selectedId.value);
  if (!el) return;
  el.left = x - dragOffsetX;
  el.top = y - dragOffsetY;
}

function onDragEnd() {}

function onResizeMove({ x, y }: { x: number; y: number }) {
  if (playing.value) return;
  if (!selectedId.value) return;
  const el = elements.value.find((e) => e.id === selectedId.value);
  if (!el) return;
  el.width = Math.min(canvasWidth - el.left, Math.max(20, x - el.left));
  el.height = Math.min(canvasHeight - el.top, Math.max(20, y - el.top));
}

let raf: number | null = null;
let lastTs = 0;
const EPS = 1e-3;

function tick(ts: number) {
  if (!playing.value) return;
  if (!lastTs) lastTs = ts;
  const dt = (ts - lastTs) / 1000;
  lastTs = ts;

  const next = currentTime.value + dt;
  if (next >= duration.value - EPS) {
    seek(duration.value);
    playing.value = false;
    cancel();
    return;
  }
  seek(next);
  raf = requestAnimationFrame(tick);
}

function cancel() {
  if (raf) {
    cancelAnimationFrame(raf);
  }
  raf = null;
  lastTs = 0;
}

function toggle() {
  playing.value = !playing.value;
  if (playing.value) {
    raf = requestAnimationFrame(tick);
  } else {
    cancel();
  }
}

function pause() {
  playing.value = false;
  cancel();
}
const onRange = (e: Event) => {
  const v = Number((e.target as HTMLInputElement).value);
  playing.value = false;
  cancel();
  seek(v);
};

// 时间轴
const pxPreSecond = 50;
// 当页最大duration
const maxDuration = 600;

const timelineRef = ref<HTMLDivElement | null>(null);

function getTimelineStyle(el: EditorElement, index: number) {
  return {
    left: el.start * pxPreSecond + 'px',
    width: el.duration * pxPreSecond + 'px',
    top: index * 42 + 'px',
    background: getColor(index),
    border: el.id === selectedId.value ? '1px solid #111' : 'none',
  };
}

function getColor(index: number) {
  const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];
  return colors[index % colors.length];
}

const { handleTimelineMouseDown } = useTimelineDrag(
  elements,
  playing,
  pause,
  pxPreSecond,
  timelineRef,
  maxDuration,
);

function resetCursor() {
  setCursor('default');
}

function exportJSON() {
  const data = {
    duration: duration.value,
    elements: elements.value,
  };

  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = 'project.json';
  a.click();

  URL.revokeObjectURL(url);
}

onMounted(() => {});
onBeforeUnmount(() => {
  cancel();
});
</script>

<style scoped>
.app {
  padding: 20px;
  color: #0f172a;
  background: #f8fafc;
  min-height: 100vh;
  font-family:
    ui-sans-serif,
    system-ui,
    -apple-system,
    Segoe UI,
    Roboto,
    Helvetica,
    Arial,
    'Apple Color Emoji',
    'Segoe UI Emoji';
}

.header {
  display: flex;
  gap: 16px;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 16px;
}

.title h1 {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 0.2px;
}

.title p {
  margin: 6px 0 0;
  color: #64748b;
  font-size: 13px;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 10px 12px;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
}

.btn {
  border: 1px solid #e2e8f0;
  background: #ffffff;
  color: #0f172a;
  border-radius: 10px;
  padding: 8px 12px;
  cursor: pointer;
  font-size: 13px;
  line-height: 1;
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    transform 0.05s ease;
}

.btn:hover {
  background: #f1f5f9;
  border-color: #cbd5e1;
}

.btn:active {
  transform: translateY(1px);
}

.btn.primary {
  background: #2563eb;
  border-color: #2563eb;
  color: #ffffff;
}

.btn.primary:hover {
  background: #1d4ed8;
  border-color: #1d4ed8;
}

.time {
  display: flex;
  align-items: baseline;
  gap: 6px;
  font-size: 13px;
  color: #0f172a;
  white-space: nowrap;
}

.badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 2px 8px;
  border-radius: 999px;
  background: #eef2ff;
  color: #3730a3;
  font-size: 12px;
  border: 1px solid #e0e7ff;
}

.muted {
  color: #64748b;
}

.range {
  width: 320px;
}

.main {
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;
}

.stage {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 12px;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
}

.stageInner {
  display: flex;
  justify-content: center;
  background: #0b1220;
  border-radius: 12px;
  padding: 14px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.06);
}

.canvasShell {
  position: relative;
  display: inline-block;
  overflow: hidden;

  background-image:
    linear-gradient(rgba(15, 23, 42, 0.06) 1px, transparent 1px),
    linear-gradient(90deg, rgba(15, 23, 42, 0.06) 1px, transparent 1px);
  background-size: 24px 24px;
  background-color: rgba(255, 255, 255, 0.92);

  /* outline: 2px dashed rgba(37, 99, 235, 0.35);
  outline-offset: -10px; */

  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
}

.canvasHint {
  position: absolute;
  left: 14px;
  top: 14px;
  z-index: 5;
  pointer-events: none;
  background: rgba(255, 255, 255, 0.75);
  border: 1px solid rgba(15, 23, 42, 0.1);
  backdrop-filter: blur(6px);
  border-radius: 10px;
  padding: 8px 10px;
}

.hintTitle {
  font-size: 12px;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.1;
}

.hintDesc {
  margin-top: 4px;
  font-size: 12px;
  color: #64748b;
  line-height: 1.2;
}

.stageMeta {
  margin-top: 10px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.pill {
  font-size: 12px;
  color: #334155;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  border-radius: 999px;
  padding: 4px 10px;
}

.pill.strong {
  background: #eef2ff;
  border-color: #e0e7ff;
  color: #3730a3;
}

.timelineWrap {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 12px;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
}

.timelineHeader {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 10px;
}

.timelineTitle {
  font-weight: 700;
  font-size: 14px;
}

.timelineHint {
  color: #64748b;
  font-size: 12px;
}

.timeline {
  position: relative;
  height: 220px;
  background:
    repeating-linear-gradient(
      to right,
      rgba(15, 23, 42, 0.06) 0px,
      rgba(15, 23, 42, 0.06) 1px,
      transparent 1px,
      transparent 50px
    ),
    #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  overflow: auto;
}

.playhead {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  background: #ef4444;
  box-shadow: 0 0 0 1px rgba(239, 68, 68, 0.15);
  pointer-events: none;
}

.timeline-item {
  position: absolute;
  height: 40px;
  border-radius: 10px;
  cursor: grab;
  box-shadow: 0 1px 1px rgba(15, 23, 42, 0.06);
  border: 1px solid rgba(15, 23, 42, 0.08);
  overflow: hidden;
}

.timeline-item:active {
  cursor: grabbing;
}

.timeline-item.selected {
  outline: 2px solid rgba(15, 23, 42, 0.55);
  outline-offset: 0px;
}

.timeline-label {
  position: absolute;
  left: 10px;
  top: 9px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: rgba(255, 255, 255, 0.92);
  font-size: 12px;
  pointer-events: none;
  text-shadow: 0 1px 1px rgba(0, 0, 0, 0.25);
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: #ffffff;
}

.labelText {
  font-weight: 600;
}

.labelMuted {
  opacity: 0.85;
}

.timeline-handle {
  position: absolute;
  top: 0;
  right: 0;
  width: 8px;
  height: 100%;
  cursor: ew-resize;
  background: rgba(255, 255, 255, 0.22);
}
</style>
