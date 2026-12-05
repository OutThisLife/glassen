import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createOrb, createOrbSurface } from './orb/renderer.js'
import type { OrbOptions, OrbMount, OrbSurfaceMount } from './orb.js'
import { createDOMSource } from './orb-dom.js'
import './orb.css'

const Surface=createContext<OrbSurfaceMount|null|undefined>(undefined)
export function OrbSurface({children,style,className='',onReady}:{children:ReactNode;style?:CSSProperties;className?:string;onReady?:(surface:OrbSurfaceMount)=>void}) {
    const canvas=useRef<HTMLCanvasElement>(null),latest=useRef(onReady);latest.current=onReady
    const [surface,setSurface]=useState<OrbSurfaceMount|null>(null),[error,setError]=useState<string|null>(null)
    useEffect(()=>{
        let disposed=false
        const pending=createOrbSurface(canvas.current!,{onError:(cause:Error)=>setError(cause.message)})
        void pending.then(value=>{if(disposed)value.destroy();else{setSurface(value);latest.current?.(value)}}).catch(cause=>{if(!disposed)setError(cause.message)})
        return()=>{disposed=true;void pending.then(value=>value.destroy()).catch(()=>{})}
    },[])
    return <div className={`goop-orb-surface ${className}`} style={style}>
        <canvas ref={canvas} aria-hidden="true"/>
        <Surface.Provider value={surface}>{children}</Surface.Provider>
        {error&&<span className="goop-orb-error" role="status">{error}</span>}
    </div>
}
export interface GoopOrbProps extends OrbOptions {
    size?:number;children?:ReactNode;style?:CSSProperties;label?:string;liveChildren?:boolean
}
export function GoopOrb({children,size=480,style,label,liveChildren=false,...options}:GoopOrbProps) {
    return <OrbNode {...options} size={size} style={style} label={label} liveChildren={liveChildren}>{children}</OrbNode>
}
export type OrbContentProps = Pick<GoopOrbProps,'children'|'size'|'style'|'label'|'liveChildren'|'source'|'appearance'>
export function OrbContent(props:OrbContentProps) {
    return <OrbNode {...props} contentOnly interactive={false}/>
}
function OrbNode({children,size=480,style,label,liveChildren=false,contentOnly=false,shape,zIndex,interactive,appearance,refraction,dispersion,shadow,highlights,source,onMove}:GoopOrbProps&{contentOnly?:boolean}) {
    const options={shape,zIndex,interactive,appearance,refraction,dispersion,shadow,highlights,source,onMove}
    const shared=useContext(Surface),element=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null),content=useRef<HTMLDivElement>(null)
    const mounted=useRef<OrbMount|null>(null),dom=useRef<ReturnType<typeof createDOMSource>|null>(null),latest=useRef(options);latest.current=options
    const [error,setError]=useState<string|null>(null),hasChildren=children!==undefined
    useEffect(()=>{
        if(shared===null)return
        let disposed=false
        const childSource=hasChildren?createDOMSource(content.current!,{live:liveChildren,onError:(cause:Error)=>setError(cause.message)}):null
        dom.current=childSource
        const mount=async()=>{
            try {
                if(contentOnly&&!shared)throw new Error('OrbContent needs an OrbSurface.')
                const next=shared?shared[contentOnly?'addContent':'add'](element.current!,{...latest.current,source:latest.current.source??childSource}):await createOrb(canvas.current!,{...latest.current,source:latest.current.source??childSource})
                if(disposed)next.destroy();else{mounted.current=next;next.update({...latest.current,source:latest.current.source??childSource});setError(null)}
            }catch(cause){if(!disposed)setError(cause instanceof Error?cause.message:String(cause))}
        }
        void mount()
        return()=>{disposed=true;mounted.current?.destroy();mounted.current=null;childSource?.destroy();dom.current=null}
    },[shared,hasChildren,liveChildren,contentOnly])
    useEffect(()=>{mounted.current?.update({...options,source:options.source??dom.current})})
    useEffect(()=>{dom.current?.invalidate()},[children,options.appearance])
    return <div ref={element} className={contentOnly?'goop-orb-scene-content':'goop-orb'} style={{width:size,cursor:options.interactive===false?undefined:'grab',...style}} role="group" tabIndex={options.interactive===false?undefined:0} aria-label={label??(contentOnly?'Scene content':options.onMove?'Elastic glass. Drag or use arrow keys to stretch. Hold Command to move.':'Elastic glass. Pull or use arrow keys to stretch.')}>
        {hasChildren&&<div className="goop-orb-content" ref={content}>{children}</div>}
        {shared===undefined&&<canvas ref={canvas} aria-hidden="true"/>}
        {error&&<span className="goop-orb-error" role="status">{error}</span>}
    </div>
}
