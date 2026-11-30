export type Point2D = readonly [number,number];
export type Matrix2D = [number,number,number,number,number,number];
export const Affine2D: {
    identity():Matrix2D; multiply(a:Matrix2D,b:Matrix2D):Matrix2D;
    compose(x:number,y:number,r:number,sx:number,sy:number):Matrix2D;
    point(m:Matrix2D,x:number,y:number):[number,number]; inverse(m:Matrix2D):Matrix2D|null;
};
export class Node2D {
    constructor(id:string);
    id:string;parent:Node2D|null;children:Node2D[];
    x:number;y:number;rotation:number;scaleX:number;scaleY:number;visible:boolean;opacity:number;pickable:boolean;
    add<T extends Node2D>(node:T):T;remove(node:Node2D):void;
    setPosition(x:number,y:number):this;setRotation(r:number):this;setScale(x:number,y?:number):this;
    localMatrix():Matrix2D;
}
export class Scene2D extends Node2D {
    constructor(id?:string,options?:{background?:string|null});background:string|null;
}
export type ShapeGeometry2D = {type:'rect';width:number;height:number}|{type:'circle';radius:number}|{type:'polygon'|'line';points:readonly Point2D[]};
export interface ShapeStyle2D {fill?:string|null;stroke?:string|null;lineWidth?:number}
export class Shape2D extends Node2D {
    constructor(id:string,geometry:ShapeGeometry2D,style?:ShapeStyle2D);
    geometry:ShapeGeometry2D;fill:string|null;stroke:string|null;lineWidth:number;
    static rectangle(id:string,width:number,height:number,style?:ShapeStyle2D):Shape2D;
    static circle(id:string,radius:number,style?:ShapeStyle2D):Shape2D;
    static polygon(id:string,points:readonly Point2D[],style?:ShapeStyle2D):Shape2D;
    static polyline(id:string,points:readonly Point2D[],style?:ShapeStyle2D):Shape2D;
}
export class Camera2D {
    constructor(options?:{x?:number;y?:number;zoom?:number});x:number;y:number;zoom:number;
    setPosition(x:number,y:number):this;setZoom(z:number):this;
    matrix(w:number,h:number):Matrix2D;screenToWorld(x:number,y:number,w:number,h:number):[number,number];
}
export interface Hit2D {node:Shape2D;world:Point2D;local:Point2D}
export function collect2D(root:Node2D):{node:Shape2D;matrix:Matrix2D;opacity:number}[];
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
