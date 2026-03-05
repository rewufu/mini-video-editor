export type ElementType = 'shape' | 'text' | 'image';

export interface BaseElement {
  id: string;
  type: ElementType;

  start: number;
  duration: number;

  zIndex: number;
  left: number;
  top: number;
  width: number;
  height: number;

  rotate?: number;
  opacity?: number;
}

export interface ShapeElement extends BaseElement {
  type: 'shape';
  fill?: string;
}

export interface TextElement extends BaseElement {
  type: 'text';
  text: string;
  fontSize?: number;
  color?: string;
  fontFamily?: string;
}

export interface ImageElement extends BaseElement {
  type: 'image';
  src: string;
}

export type EditorElement = ShapeElement | TextElement | ImageElement;
