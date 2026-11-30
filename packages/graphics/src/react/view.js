import { createElement, useEffect, useRef } from 'react';

/** React owns the host; the native viewport owns rendering and resources. */
export function createGraphicsView(Viewport, hooks={createElement,useEffect,useRef}) {
    const {createElement:element,useEffect:effect,useRef:ref}=hooks;
    return function GraphicsView({
        scene,camera,backend='auto',mode='demand',maxDpr,maxPixels,
        label,update,onError,onReady,onPick,className,style
    }) {
        const host=ref(null), instance=ref(null), applied=ref(null);
        const current=ref({backend,mode,update,onError,onReady,onPick});
        effect(()=>{
            current.current={backend,mode,update,onError,onReady,onPick};
        },[backend,mode,update,onError,onReady,onPick]);
        effect(()=>{
            const container=host.current;
            if(!container)return;
            const initial=current.current;
            const viewport=new Viewport(container,{
                scene,camera,backend:initial.backend,mode:initial.mode,maxDpr,maxPixels,label,
                update:(dt,v)=>current.current.update?.(dt,v),
                onError:error=>current.current.onError?.(error)
            });
            instance.current=viewport;
            applied.current={backend:initial.backend,mode:initial.mode};
            const click=event=>{
                if(event.target!==viewport.canvas)return;
                current.current.onPick?.(viewport.pick(event.clientX,event.clientY),viewport);
            };
            container.addEventListener('click',click);
            const cleanup=()=>{
                container.removeEventListener('click',click);
                viewport.dispose();
                if(instance.current===viewport){instance.current=null;applied.current=null;}
            };
            try{current.current.onReady?.(viewport);}
            catch(error){cleanup();throw error;}
            return cleanup;
        },[scene,camera,maxDpr,maxPixels,label]);
        effect(()=>{
            const viewport=instance.current;
            if(!viewport||!applied.current)return;
            if(applied.current.backend!==backend){
                viewport.setBackend(backend);
                applied.current.backend=backend;
            }
            if(applied.current.mode!==mode){
                viewport.setMode(mode);
                applied.current.mode=mode;
            }
        },[backend,mode]);
        return element('div',{ref:host,className,style:{width:'100%',height:'100%',minWidth:0,...style}});
    };
}
