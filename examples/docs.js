import {createGlassSurface,glassDefaults,initGlass} from 'glassen'
import wasm from 'glassen/wasm/goo_core_bg.wasm'
import 'glassen/style.css'

await initGlass(wasm)
const defaults=await glassDefaults(),form=document.querySelector('#controls'),scene=document.querySelector('#scene')
const image=document.createElement('canvas');image.width=1600;image.height=800
const pen=image.getContext('2d'),lenses=[]
let revision=0,siteDark=matchMedia('(prefers-color-scheme:dark)').matches
const source={sample:()=>({image,version:revision})}
const surface=await createGlassSurface(document.querySelector('canvas'),{onError:error=>{document.querySelector('#error').textContent=error.message}})
const content=surface.addContent(document.querySelector('#content'),{source})
const input=name=>form.elements.namedItem(name),number=name=>+input(name).value
const sliders={
    instances:['Instances',1,12,1,1],size:['Size',160,720,10,520],
    refraction:['Refraction',0,350,1,defaults.refraction],dispersion:['Dispersion',0,12,.1,defaults.dispersion],
    shadow:['Shadow',0,2,.05,defaults.shadow],highlights:['Highlights',0,3,.05,defaults.highlights],
    fontSize:['Size',32,240,1,156],weight:['Weight',100,900,100,900],
    leading:['Leading',.5,2,.01,1],tracking:['Tracking',-.1,.3,.005,0],opacity:['Opacity',0,1,.01,1],
}
for(const [name,[label,min,max,step,value]] of Object.entries(sliders)){
    const row=document.createElement('label');row.htmlFor=name
    row.innerHTML=`<span class="gpc-key">${label}</span><input type="range" id="${name}" name="${name}" min="${min}" max="${max}" step="${step}" value="${value}"><output for="${name}">${value}</output>`
    document.querySelector(name in defaults||['instances','size'].includes(name)?'#glass-ranges':'#type-ranges').append(row)
}
if(!('letterSpacing' in pen)){input('tracking').disabled=true;input('tracking').title='Letter spacing needs a newer browser.'}
function appearance(){return input('appearance').value==='auto'?(siteDark?'dark':'light'):input('appearance').value}
function drawType(){
    const look=appearance();document.documentElement.dataset.theme=look
    pen.clearRect(0,0,image.width,image.height)
    pen.fillStyle=getComputedStyle(document.body).color;pen.globalAlpha=number('opacity')
    const size=number('fontSize')*2,lines=input('text').value.split('\n')
    pen.font=`${number('weight')} ${size}px ${input('font').value}`
    pen.textAlign='center';pen.textBaseline='middle'
    if('letterSpacing' in pen)pen.letterSpacing=`${number('tracking')*size}px`
    lines.forEach((line,index)=>pen.fillText(line,image.width/2,image.height/2+(index-(lines.length-1)/2)*size*number('leading')))
    revision++;content.update({appearance:look})
}
function syncLenses(reset=false){
    const count=number('instances')
    while(lenses.length>(reset?0:count)){const lens=lenses.pop();lens.mount.destroy();lens.element.remove()}
    while(lenses.length<count){
        const element=document.createElement('div');element.className='goop-orb lens';element.tabIndex=0
        element.setAttribute('role','group');element.setAttribute('aria-label',`Glass lens ${lenses.length+1}. Drag to stretch. Hold Command to move.`)
        scene.append(element)
        const lens={element,x:0,y:0}
        lens.mount=surface.add(element,{onMove(delta){lens.x+=delta.x;lens.y+=delta.y;element.style.transform=`translate(${lens.x}px,${lens.y}px)`}})
        lenses.push(lens)
    }
    const columns=Math.min(count,4),rows=Math.ceil(count/columns)
    lenses.forEach((lens,index)=>{
        lens.element.style.width=`${number('size')}px`
        lens.element.style.left=`calc(50% - ${number('size')/2}px + ${(index%columns-(columns-1)/2)*Math.min(140,scene.clientWidth/columns)}px)`
        lens.element.style.top=`calc(50% - ${number('size')/2}px + ${(Math.floor(index/columns)-(rows-1)/2)*100}px)`
        lens.element.tabIndex=input('interactive').checked?0:-1
        lens.mount.update({appearance:appearance(),interactive:input('interactive').checked,...Object.fromEntries(['refraction','dispersion','shadow','highlights'].map(name=>[name,number(name)]))})
    })
}
function update(event){
    for(const range of form.querySelectorAll('input[type=range]')){
        range.nextElementSibling.value=range.value
        range.style.setProperty('--progress',`${(range.value-range.min)/(range.max-range.min)*100}%`)
    }
    const name=event?.target?.name
    if(!name||['text','font','fontSize','weight','leading','tracking','opacity','appearance'].includes(name))drawType()
    if(!name||!['text','font','fontSize','weight','leading','tracking','opacity'].includes(name))syncLenses()
}
form.addEventListener('input',update)
form.addEventListener('reset',()=>queueMicrotask(()=>{syncLenses(true);update()}))
addEventListener('message',event=>{if(event.source===parent&&event.data?.type==='shader-docs-theme'){siteDark=event.data.dark;update()}})
const resize=new ResizeObserver(()=>{syncLenses();parent.postMessage({type:'shader-docs-size',height:document.body.getBoundingClientRect().height},'*')})
resize.observe(document.body);resize.observe(scene)
update()
window.addEventListener('pagehide',()=>{resize.disconnect();surface.destroy()},{once:true})
document.documentElement.dataset.ready='true'
