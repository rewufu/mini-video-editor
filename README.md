# mini-video-editor

一个基于 **Vue3 + Canvas** 实现的视频编辑器核心渲染 Demo。

本项目重点不在 UI，而在于实现 **视频编辑器核心架构**：

- 时间驱动渲染
- Canvas 图层渲染
- Timeline 编辑
- 元素拖拽 / Resize
- JSON 导出

该 Demo 用于展示视频编辑器的核心技术实现思路。

并可与 Node + ffmpeg 视频生成服务配合，实现从前端编辑到视频输出的完整链路。

## Demo

![editor](./cut.png)

---

## Features

- Canvas 编辑器
- 元素拖拽 / Resize
- Timeline 时间轴
- rAF 播放驱动
- JSON 导出

实现视频编辑器的核心能力：

- 时间驱动架构
- 渲染分层设计
- 播放控制机制
- 基础编辑交互

---

## Tech Stack

- Vue3
- TypeScript
- Canvas API
- requestAnimationFrame
- Vite

---

## Architecture

编辑器核心架构：

```
Editor State
   ↓
compileRenderList（时间过滤 + zIndex 排序）
   ↓
Canvas Renderer
   ↓
rAF 驱动播放
```

系统分为三层：

### 1️ 数据层（Editor State）

- 存储元素列表
- 当前播放时间
- 选中状态
- 播放状态

### 2 渲染编译层（compileRenderList）

- 根据 currentTime 过滤可见元素
- 按 zIndex 排序
- 输出当前帧渲染列表

### 3️ 渲染层（CanvasRenderer）

- 遍历 renderList
- 执行绘制
- 管理图片缓存
- 处理重绘调度

该分层结构使播放逻辑与渲染解耦，为后续扩展提供基础。

## Export

将编辑器数据导出为 JSON：

```json
{
  "duration": 10,
  "elements": [...]
}
```

可发送至 Node 服务，通过 ffmpeg / ffcreator 生成最终视频。

## Run

```
npm install
npm run dev
```
