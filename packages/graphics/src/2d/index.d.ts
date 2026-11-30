export type Point2D = readonly [number,number];
export type Matrix2D = [number,number,number,number,number,number];
export const Affine2D: {
    identity():Matrix2D; multiply(a:Matrix2D,b:Matrix2D):Matrix2D;
    compose(x:number,y:number,r:number,sx:number,sy:number):Matrix2D;
    point(m:Matrix2D,x:number,y:number):[number,number]; inverse(m:Matrix2D):Matrix2D|null;
};
export type PathCommand2D =
    | readonly ['M'|'L',number,number]
    | readonly ['Q',number,number,number,number]
    | readonly ['C',number,number,number,number,number,number]
    | readonly ['Z'];
export type FillRule2D = 'nonzero'|'evenodd';
export interface PathGeometry2D {
    readonly type:'path';readonly commands:readonly PathCommand2D[];
    readonly fillRule:FillRule2D;
    readonly subpaths:readonly {readonly points:readonly Point2D[];readonly closed:boolean}[];
}
export class PathBuilder2D {
    moveTo(x:number,y:number):this;lineTo(x:number,y:number):this;
    quadraticTo(cx:number,cy:number,x:number,y:number):this;
    cubicTo(cx1:number,cy1:number,cx2:number,cy2:number,x:number,y:number):this;
    close():this;build(options?:{fillRule?:FillRule2D;curveSteps?:number}):PathGeometry2D;
}
export function pathContains2D(path:PathGeometry2D,x:number,y:number):boolean;
export function pathStrokeContains2D(path:PathGeometry2D,x:number,y:number,halfWidth:number):boolean;
export interface GradientStop2D {readonly offset:number;readonly color:string}
export interface GradientPaint2D {
    readonly type:'linear'|'radial';readonly coordinates:readonly number[];
    readonly stops:readonly GradientStop2D[];
}
export type Paint2D = string|GradientPaint2D;
export function linearGradient2D(x0:number,y0:number,x1:number,y1:number,stops:readonly GradientStop2D[]):GradientPaint2D;
export function radialGradient2D(x0:number,y0:number,r0:number,x1:number,y1:number,r1:number,stops:readonly GradientStop2D[]):GradientPaint2D;
export class Node2D {
    constructor(id:string);
    id:string;parent:Node2D|null;children:Node2D[];
    x:number;y:number;rotation:number;scaleX:number;scaleY:number;visible:boolean;opacity:number;pickable:boolean;
    add<T extends Node2D>(node:T):T;remove(node:Node2D):void;
    setPosition(x:number,y:number):this;setRotation(r:number):this;setScale(x:number,y?:number):this;
    clip:PathGeometry2D|null;setClip(path:PathGeometry2D|null):this;
    localMatrix():Matrix2D;
}
export class Scene2D extends Node2D {
    constructor(id?:string,options?:{background?:string|null});background:string|null;
}
export type ShapeGeometry2D = {type:'rect';width:number;height:number}|{type:'circle';radius:number}|{type:'polygon'|'line';points:readonly Point2D[]}|PathGeometry2D|{type:'text';text:string;width:number;height:number;font:string};
export interface ShapeStyle2D {fill?:Paint2D|null;stroke?:Paint2D|null;lineWidth?:number}
export class Shape2D extends Node2D {
    constructor(id:string,geometry:ShapeGeometry2D,style?:ShapeStyle2D);
    geometry:ShapeGeometry2D;fill:Paint2D|null;stroke:Paint2D|null;lineWidth:number;
    static rectangle(id:string,width:number,height:number,style?:ShapeStyle2D):Shape2D;
    static circle(id:string,radius:number,style?:ShapeStyle2D):Shape2D;
    static polygon(id:string,points:readonly Point2D[],style?:ShapeStyle2D):Shape2D;
    static path(id:string,path:PathGeometry2D,style?:ShapeStyle2D):Shape2D;
    static text(id:string,text:string,width:number,height:number,style?:ShapeStyle2D&{font?:string}):Shape2D;
    static polyline(id:string,points:readonly Point2D[],style?:ShapeStyle2D):Shape2D;
}
export class Camera2D {
    constructor(options?:{x?:number;y?:number;zoom?:number});x:number;y:number;zoom:number;
    setPosition(x:number,y:number):this;setZoom(z:number):this;
    matrix(w:number,h:number):Matrix2D;screenToWorld(x:number,y:number,w:number,h:number):[number,number];
}
export interface Hit2D {node:Shape2D;world:Point2D;local:Point2D}
export function collect2D(root:Node2D):{node:Shape2D;matrix:Matrix2D;opacity:number;clips:{path:PathGeometry2D;matrix:Matrix2D}[]}[];
export function pick2D(scene:Scene2D,camera:Camera2D,x:number,y:number,w:number,h:number):Hit2D|null;
export interface RenderStats2D {drawCalls:number;shapes:number;triangles:0;resources:0}
export interface ViewportStats2D extends RenderStats2D {backend:'canvas';cpuMs:number;frameIntervalMs:number;width:number;height:number}
export class CanvasRenderer2D {
    constructor(canvas:HTMLCanvasElement);canvas:HTMLCanvasElement;disposed:boolean;stats:RenderStats2D;
    resize(w:number,h:number,dpr?:number):void;render(scene:Scene2D,camera:Camera2D,selected?:Shape2D|null):RenderStats2D;dispose():void;
}
export interface ViewportOptions2D {
    scene:Scene2D;camera:Camera2D;backend?:'auto'|'canvas';mode?:'demand'|'continuous';
    label?:string;maxDpr?:number;maxPixels?:number;
    update?:(dt:number,viewport:GraphicsViewport2D)=>void;onError?:(error:unknown)=>void;
}
export class GraphicsViewport2D {
    constructor(host:HTMLElement,options:ViewportOptions2D);
    readonly host:HTMLElement;readonly canvas:HTMLCanvasElement;readonly renderer:CanvasRenderer2D;
    readonly backend:'canvas';readonly mode:'demand'|'continuous';readonly paused:boolean;readonly disposed:boolean;
    readonly stats:Readonly<ViewportStats2D>|null;readonly selected:Shape2D|null;scene:Scene2D;camera:Camera2D;
    setBackend(backend:'auto'|'canvas'):'canvas';setMode(mode:'demand'|'continuous'):void;setPaused(paused:boolean):void;
    invalidate():void;select(node:Shape2D|null):void;pick(x:number,y:number):Hit2D|null;
    subscribe(listener:(stats:Readonly<ViewportStats2D>)=>void):()=>void;dispose():void;
}
