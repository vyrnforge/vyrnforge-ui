import { Affine2D, collect2D, tiles2D } from './scene.js';
import { imageSource2D } from './images.js';

const NS='http://www.w3.org/2000/svg';
let nextRenderer=0;
const matrix=m=>'matrix('+m.join(' ')+')';
const pathData=path=>path.commands.map(command=>command.join(' ')).join(' ');
function element(doc,name,attrs={},parent=null){
    const node=doc.createElementNS(NS,name);
    for(const [key,value] of Object.entries(attrs))node.setAttribute(key,String(value));
    if(parent)parent.appendChild(node);
    return node;
}
function geometry(doc,g,parent){
    if(g.type==='circle')return element(doc,'circle',{cx:0,cy:0,r:g.radius},parent);
    if(g.type==='path')return element(doc,'path',{d:pathData(g),'fill-rule':g.fillRule},parent);
    if(g.type==='polygon'||g.type==='line')return element(doc,g.type==='polygon'?'polygon':'polyline',{points:g.points.map(p=>p.join(',')).join(' '),'fill-rule':'evenodd'},parent);
    return element(doc,'rect',{x:-g.width/2,y:-g.height/2,width:g.width,height:g.height},parent);
}
function paint(doc,defs,value,id){
    if(value==null)return 'none';
    if(typeof value==='string')return value;
    const c=value.coordinates;
    const gradient=value.type==='linear'
        ?element(doc,'linearGradient',{id,gradientUnits:'userSpaceOnUse',x1:c[0],y1:c[1],x2:c[2],y2:c[3]},defs)
        :element(doc,'radialGradient',{id,gradientUnits:'userSpaceOnUse',fx:c[0],fy:c[1],fr:c[2],cx:c[3],cy:c[4],r:c[5]},defs);
    for(const stop of value.stops)element(doc,'stop',{offset:stop.offset,'stop-color':stop.color},gradient);
    return 'url(#'+id+')';
}
function image(doc,parent,source,x,y,width,height,smoothing){
    return element(doc,'image',{href:imageSource2D(source),x,y,width,height,preserveAspectRatio:'none','image-rendering':smoothing?'auto':'pixelated'},parent);
}

/** DOM SVG reference renderer; full redraw in 0.7, retained diffing deferred. */
export class SVGRenderer2D {
    constructor(svg){
        this.canvas=svg;this.document=svg.ownerDocument;this.disposed=false;
        this.width=this.height=0;this.prefix='vf-svg-'+(++nextRenderer)+'-';
        this.stats={drawCalls:0,shapes:0,tiles:0,triangles:0,resources:0};
        svg.setAttribute('preserveAspectRatio','none');
    }
    resize(w,h){
        if(this.disposed)throw new Error('Renderer disposed');
        this.width=w;this.height=h;
        this.canvas.setAttribute('viewBox','0 0 '+w+' '+h);
    }
    render(scene,camera,selected=null){
        if(this.disposed)throw new Error('Renderer disposed');
        const doc=this.document, root=doc.createDocumentFragment();
        const defs=element(doc,'defs',{},root);
        const output=element(doc,'g',{'pointer-events':'none'},root);
        if(scene.background!=null)element(doc,'rect',{width:this.width,height:this.height,fill:scene.background},output);
        const view=element(doc,'g',{transform:matrix(camera.matrix(this.width,this.height))},output);
        let sequence=0,drawCalls=0,shapes=0,tiles=0;
        const id=()=>this.prefix+(++sequence);
        const resources=new Set();
        for(const {node,matrix:world,opacity,clips} of collect2D(scene)){
            let parent=view;
            for(const clip of clips){
                const clipId=id();
                const definition=element(doc,'clipPath',{id:clipId,clipPathUnits:'userSpaceOnUse'},defs);
                element(doc,'path',{d:pathData(clip.path),transform:matrix(clip.matrix),'clip-rule':clip.path.fillRule},definition);
                parent=element(doc,'g',{'clip-path':'url(#'+clipId+')'},parent);
            }
            const group=element(doc,'g',{transform:matrix(world),opacity},parent);
            const g=node.geometry;
            if(g.type==='sprite'){
                image(doc,group,g.source,-g.width/2,-g.height/2,g.width,g.height,g.smoothing);resources.add(g.source);drawCalls++;
            }else if(g.type==='tilemap'){
                for(const tile of tiles2D(g)){
                    if(tile.entry.type==='color')element(doc,'rect',{x:tile.x,y:tile.y,width:tile.width,height:tile.height,fill:tile.entry.color},group);
                    else {image(doc,group,tile.entry.source,tile.x,tile.y,tile.width,tile.height,tile.entry.smoothing);resources.add(tile.entry.source);}
                    tiles++;drawCalls++;
                }
            }else{
                let shape;
                if(g.type==='text'){
                    shape=element(doc,'text',{x:0,y:0,'text-anchor':'middle','dominant-baseline':'central'},group);
                    shape.style.font=g.font;shape.textContent=g.text;
                }else shape=geometry(doc,g,group);
                shape.setAttribute('fill',g.type==='line'?'none':paint(doc,defs,node.fill,id()));
                shape.setAttribute('stroke',node.lineWidth>0?paint(doc,defs,node.stroke,id()):'none');
                shape.setAttribute('stroke-width',String(node.lineWidth));
                if(node.fill!=null&&g.type!=='line')drawCalls++;
                if(node.stroke&&node.lineWidth>0)drawCalls++;
            }
            if(node===selected){
                const outline=geometry(doc,g,group);
                outline.setAttribute('fill','none');outline.setAttribute('stroke','#f6ce77');
                outline.setAttribute('stroke-width',String(3/camera.zoom));drawCalls++;
            }
            shapes++;
        }
        this.canvas.replaceChildren(root);
        return this.stats={drawCalls,shapes,tiles,triangles:0,resources:resources.size};
    }
    dispose(){if(this.disposed)return;this.disposed=true;this.canvas.replaceChildren();}
}
