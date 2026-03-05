import { ref, onBeforeUnmount, onMounted } from 'vue';
import type { EditorElement } from '@/models/element';
import { setCursor } from '@/utils/cursor';

export function useTimelineDrag(elements, playing, pause, pxPreSecond, timelineRef, maxDuration) {
  let timelineDragging = false;
  let timelineDragId: string | null = null;
  let timelineOffsetX = 0;

  // 时间轴move resize
  let timelineMode: 'move' | 'resize' | null;

  function handleTimelineMouseDown(e: MouseEvent, el: EditorElement) {
    if (playing.value) {
      pause();
    }
    timelineDragging = true;
    timelineDragId = el.id;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();

    // const edgeSize = 6;
    // const offsetX = e.clientX - rect.left;
    console.log((e.target as HTMLElement).classList);
    // const isResize = (e.target as HTMLElement).classList.contains('timeline-handle');
    // 考虑子元素嵌套情况
    const isResize = (e.target as HTMLElement).closest('.timeline-handle') !== null;
    if (isResize) {
      timelineMode = 'resize';
      setCursor('ew-resize');
    } else {
      timelineMode = 'move';
      timelineOffsetX = e.clientX - rect.left;
      setCursor('grabbing');
    }
  }

  function handleTimelineMouseMove(e: MouseEvent) {
    if (!timelineDragging || !timelineDragId) return;
    if (!timelineRef.value) return;
    const timelineRect = timelineRef.value.getBoundingClientRect();
    const mouseX = e.clientX - timelineRect.left;

    const el = elements.value.find((e) => e.id === timelineDragId);
    if (!el) return;

    switch (timelineMode) {
      case 'move':
        const newStart = (mouseX - timelineOffsetX) / pxPreSecond;
        el.start = Math.max(0, newStart);
        break;
      case 'resize':
        const newDuration = mouseX / pxPreSecond - el.start;
        el.duration = Math.min(maxDuration - el.start, Math.max(0.2, newDuration));
        break;
      default:
        break;
    }
  }

  function handleTimelineMouseUp() {
    timelineDragging = false;
    timelineDragId = null;
    timelineMode = null;
    setCursor('default');
  }

  onMounted(() => {
    window.addEventListener('mousemove', handleTimelineMouseMove);
    window.addEventListener('mouseup', handleTimelineMouseUp);
  });
  onBeforeUnmount(() => {
    // cancel();
    window.removeEventListener('mousemove', handleTimelineMouseMove);
    window.removeEventListener('mouseup', handleTimelineMouseUp);
  });

  return { handleTimelineMouseDown };
}
