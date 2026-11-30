import { pathContains2D, pathStrokeContains2D } from './path.js';

/** Canvas-compatible affine transforms: [a,b,c,d,e,f]. */
export const Affine2D = Object.freeze({
    identity: () => [1,0,0,1,0,0],
    multiply(a,b) {
        return [a[0]*b[0]+a[2]*b[1], a[1]*b[0]+a[3]*b[1],
            a[0]*b[2]+a[2]*b[3], a[1]*b[2]+a[3]*b[3],
            a[0]*b[4]+a[2]*b[5]+a[4], a[1]*b[4]+a[3]*b[5]+a[5]];
    },
    compose(x,y,r,sx,sy) {
        const c=Math.cos(r), s=Math.sin(r);
        return [c*sx,s*sx,-s*sy,c*sy,x,y];
    },
    point(m,x,y) { return [m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]]; },
    inverse(m) {
        const [a,b,c,d,e,f]=m, det=a*d-b*c;
        if(!Number.isFinite(det)||Math.abs(det)<1e-12)return null;
        return [d/det,-b/det,-c/det,a/det,(c*f-d*e)/det,(b*e-a*f)/det];
    }
});
function finite(...values) {
    if(!values.every(Number.isFinite))throw new RangeError('Expected finite numbers');
}
function positive(n) {
    finite(n);
    if(n<=0)throw new RangeError('Expected positive number');
    return n;
}
export class Node2D {
    constructor(id) {
        if(typeof id!=='string'||!id)throw new TypeError('Node id required');
        this.id=id; this.parent=null; this.children=[];
        this.x=this.y=this.rotation=0; this.scaleX=this.scaleY=1;
        this.visible=true; this.opacity=1; this.pickable=true; this.clip=null;
    }
    add(node) {
        if(!(node instanceof Node2D))throw new TypeError('Expected Node2D');
        for(let p=this;p;p=p.parent)if(p===node)throw new Error('Scene cycle');
        if(node.parent===this)return node;
        node.parent?.remove(node);
        this.children.push(node); node.parent=this;
        return node;
    }
    remove(node) {
        const i=this.children.indexOf(node);
        if(i>=0){this.children.splice(i,1);node.parent=null;}
    }
    setPosition(x,y){finite(x,y);this.x=x;this.y=y;return this;}
    setRotation(r){finite(r);this.rotation=r;return this;}
    setScale(x,y=x){finite(x,y);this.scaleX=x;this.scaleY=y;return this;}
    setClip(path){if(path!==null&&path?.type!=='path')throw new TypeError('Expected path or null');this.clip=path;return this;}
    localMatrix(){return Affine2D.compose(this.x,this.y,this.rotation,this.scaleX,this.scaleY);}
}
export class Scene2D extends Node2D {
    constructor(id='scene',{background='#101923'}={}){super(id);this.background=background;}
}
function pointsOf(points,min) {
    if(!Array.isArray(points)||points.length<min)throw new RangeError('Insufficient points');
    return points.map(p=>{
        if(!Array.isArray(p)||p.length!==2)throw new TypeError('Expected coordinate pair');
        finite(...p);return Object.freeze([...p]);
    });
}
export class Shape2D extends Node2D {
    constructor(id,geometry,{fill='#38a99b',stroke=null,lineWidth=1}={}) {
        super(id); finite(lineWidth);
        if(lineWidth<0)throw new RangeError('Invalid line width');
        this.geometry=geometry;this.fill=fill;this.stroke=stroke;this.lineWidth=lineWidth;
    }
    static rectangle(id,width,height,style){return new Shape2D(id,{type:'rect',width:positive(width),height:positive(height)},style);}
    static circle(id,radius,style){return new Shape2D(id,{type:'circle',radius:positive(radius)},style);}
    static polygon(id,points,style){return new Shape2D(id,{type:'polygon',points:pointsOf(points,3)},style);}
    static path(id,path,style){
        if(path?.type!=='path')throw new TypeError('Expected built path');
        return new Shape2D(id,path,style);
    }
    /** Bounds are explicit local layout dimensions, not measured glyph outlines. */
    static text(id,text,width,height,{font='16px sans-serif',...style}={}){
        if(typeof text!=='string'||typeof font!=='string'||!font.trim())throw new TypeError('Invalid text or font');
        return new Shape2D(id,{type:'text',text,width:positive(width),height:positive(height),font},style);
    }
    static polyline(id,points,style){return new Shape2D(id,{type:'line',points:pointsOf(points,2)},{fill:null,stroke:'#8395a7',...style});}
}
export class Camera2D {
    constructor({x=0,y=0,zoom=1}={}){this.setPosition(x,y);this.setZoom(zoom);}
    setPosition(x,y){finite(x,y);this.x=x;this.y=y;return this;}
    setZoom(z){this.zoom=positive(z);return this;}
    matrix(w,h){return [this.zoom,0,0,this.zoom,w/2-this.x*this.zoom,h/2-this.y*this.zoom];}
    screenToWorld(x,y,w,h){return Affine2D.point(Affine2D.inverse(this.matrix(w,h)),x,y);}
}
/** Parent before children; siblings in insertion order. */
export function collect2D(root) {
    const result=[];
    function walk(node,parent,alpha,clips){
        if(!node.visible)return;
        const opacity=alpha*Math.max(0,Math.min(1,node.opacity));
        if(!(opacity>0))return;
        const matrix=Affine2D.multiply(parent,node.localMatrix());
        const nextClips=node.clip?[...clips,{path:node.clip,matrix}]:clips;
        if(node instanceof Shape2D)result.push({node,matrix,opacity,clips:nextClips});
        for(const child of node.children)walk(child,matrix,opacity,nextClips);
    }
    walk(root,Affine2D.identity(),1,[]);return result;
}
function segmentDistance(x,y,a,b){
    const dx=b[0]-a[0],dy=b[1]-a[1],len=dx*dx+dy*dy;
    const t=len?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/len)):0;
    return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);
}
function contains(shape,x,y){
    const g=shape.geometry,half=shape.stroke?shape.lineWidth/2:0;
    if(g.type==='path') return (shape.fill!=null&&pathContains2D(g,x,y))||
        (half>0&&pathStrokeContains2D(g,x,y,half));
    if(g.type==='text') return (shape.fill!=null||half>0)&&Math.abs(x)<=g.width/2&&Math.abs(y)<=g.height/2;
    if(g.type==='circle'){
        const d=Math.hypot(x,y);
        return (shape.fill!=null&&d<=g.radius)||(half>0&&Math.abs(d-g.radius)<=half);
    }
    let points=g.points;
    if(g.type==='rect'){
        if(shape.fill!=null&&Math.abs(x)<=g.width/2&&Math.abs(y)<=g.height/2)return true;
        points=[[-g.width/2,-g.height/2],[g.width/2,-g.height/2],[g.width/2,g.height/2],[-g.width/2,g.height/2]];
    }
    const closed=g.type!=='line';
    if(half>0)for(let i=0;i<points.length-(closed?0:1);i++){
        if(segmentDistance(x,y,points[i],points[(i+1)%points.length])<=half)return true;
    }
    if(!closed||shape.fill==null||g.type==='rect')return false;
    let inside=false;
    for(let i=0,j=points.length-1;i<points.length;j=i++){
        const [xi,yi]=points[i],[xj,yj]=points[j];
        if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside;
    }
    return inside;
}
export function pick2D(scene,camera,x,y,w,h){
    const world=camera.screenToWorld(x,y,w,h),shapes=collect2D(scene);
    for(let i=shapes.length-1;i>=0;i--){
        const {node,matrix,clips}=shapes[i];
        if(!node.pickable)continue;
        if(clips.some(clip=>{const inverse=Affine2D.inverse(clip.matrix);return !inverse||!pathContains2D(clip.path,...Affine2D.point(inverse,...world));}))continue;
        const inverse=Affine2D.inverse(matrix);
        if(!inverse)continue;
        const local=Affine2D.point(inverse,...world);
        if(contains(node,...local))return {node,world,local};
    }
    return null;
}
