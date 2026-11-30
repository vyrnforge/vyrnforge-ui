import type { ReactElement, CSSProperties } from 'react';
import type { ViewportOptions2D, GraphicsViewport2D, Hit2D } from '../2d/index.js';
export interface Graphics2DProps extends ViewportOptions2D {
    className?:string;style?:CSSProperties;
    onReady?:(viewport:GraphicsViewport2D)=>void;
    onPick?:(hit:Hit2D|null,viewport:GraphicsViewport2D)=>void;
}
export function Graphics2D(props:Graphics2DProps):ReactElement;
