import { ref, computed } from 'vue';
import type { EditorElement } from '@/models/element';
import { compileRenderList } from '@/core/render/compileRenderList';

export function useEditorStore() {
  // 当前播放时间（秒）
  const currentTime = ref(0);
  const duration = ref(10);
  const playing = ref(false);

  const elements = ref<EditorElement[]>([
    // 背景卡片（大底）
    {
      id: 'bg',
      type: 'shape',
      start: 0,
      duration: 10,
      zIndex: 0,
      left: 40,
      top: 40,
      width: 720,
      height: 370,
      rotate: 0,
      opacity: 1,
      fill: 'rgba(255,255,255,0.92)',
    },

    // 左侧信息卡片区域（让画面有层次）
    {
      id: 'panel',
      type: 'shape',
      start: 0,
      duration: 10,
      zIndex: 1,
      left: 70,
      top: 90,
      width: 300,
      height: 260,
      rotate: 0,
      opacity: 1,
      fill: 'rgba(15,23,42,0.06)',
    },

    // 标题
    {
      id: 'title',
      type: 'text',
      start: 0.2,
      duration: 9.8,
      zIndex: 3,
      left: 90,
      top: 110,
      width: 280,
      height: 60,
      rotate: 0,
      opacity: 1,
      text: 'Mini Video Editor',
      fontSize: 26,
      color: '#0f172a',
    },

    // 副标题（更像产品文案）
    {
      id: 'subtitle',
      type: 'text',
      start: 0.3,
      duration: 9.7,
      zIndex: 3,
      left: 90,
      top: 150,
      width: 280,
      height: 80,
      rotate: 0,
      opacity: 1,
      text: 'Vue3 + Canvas · rAF Playback',
      fontSize: 14,
      color: '#475569',
    },

    // 角标（像 logo / tag）
    {
      id: 'badge',
      type: 'shape',
      start: 0.5,
      duration: 9.5,
      zIndex: 2,
      left: 90,
      top: 255,
      width: 120,
      height: 34,
      rotate: 0,
      opacity: 1,
      fill: 'rgba(37,99,235,0.12)',
    },
    {
      id: 'badgeText',
      type: 'text',
      start: 0.5,
      duration: 9.5,
      zIndex: 3,
      left: 102,
      top: 262,
      width: 200,
      height: 30,
      rotate: 0,
      opacity: 1,
      text: 'DEMO PROJECT',
      fontSize: 12,
      color: '#1d4ed8',
    },

    // 主图（右侧，视觉中心）
    {
      id: 'hero',
      type: 'image',
      start: 1,
      duration: 9,
      zIndex: 2,
      left: 410,
      top: 90,
      width: 320,
      height: 240,
      rotate: 0,
      opacity: 1,
      src: '/demo.jpg',
    },

    // 图片下方说明文字（让画面更像成品）
    {
      id: 'caption',
      type: 'text',
      start: 1.2,
      duration: 8.8,
      zIndex: 3,
      left: 410,
      top: 340,
      width: 320,
      height: 30,
      rotate: 0,
      opacity: 1,
      text: 'Image layer (start=1s, duration=9s)',
      fontSize: 12,
      color: '#64748b',
    },
  ]);

  const renderList = computed(() => compileRenderList(elements.value, currentTime.value));

  const ESP = 1e-3;
  function seek(t: number) {
    const clamped = Math.min(Math.max(t, 0), duration.value);
    // 吸附到末尾，避免9.99999显示抖动
    currentTime.value = duration.value - clamped < ESP ? duration.value : clamped;
  }

  // 选中元素
  const selectedId = ref<string | null>(null);
  return {
    currentTime,
    duration,
    playing,
    elements,
    renderList,
    seek,
    selectedId,
  };
}
