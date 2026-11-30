import type { ReactElement, CSSProperties } from 'react';
import type { ViewportOptions, GraphicsViewport } from '../viewport.js';
import type { Hit } from '../rendering.js';
export interface Graphics3DProps extends Omit<ViewportOptions,'capabilities'|'factories'> {
    className?:string;style?:CSSProperties;
    onReady?:(viewport:GraphicsViewport)=>void;
    onPick?:(hit:Hit|null,viewport:GraphicsViewport)=>void;
}
export function Graphics3D(props:Graphics3DProps):ReactElement;
