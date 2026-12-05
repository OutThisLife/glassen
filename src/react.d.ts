import type {ReactNode, CSSProperties, ReactElement} from 'react'
import type {GlassOptions, GlassSurfaceMount} from './index.js'
export interface GlassProps extends GlassOptions {
  size?:number; children?:ReactNode; style?:CSSProperties; label?:string; liveChildren?:boolean
}
export function Glass(props:GlassProps):ReactElement
export function GlassSurface(props:{children:ReactNode;style?:CSSProperties;className?:string;onReady?:(surface:GlassSurfaceMount)=>void}):ReactElement
export function GlassContent(props:Pick<GlassProps,'children'|'size'|'style'|'label'|'liveChildren'|'source'|'appearance'>):ReactElement
