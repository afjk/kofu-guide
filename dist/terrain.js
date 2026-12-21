// East and north in metres from the southwest corner of the local grid.
window.anchors=points.map(p=>p.xy)
window.makeMap=function(el,onSelect,onSeason){
 const en=window.guideLang==='en'
 const elevation=i=>(en?'Elevation ≈ ':'標高 約')+points[i].elevation+' m'
 const canvas=el.querySelector('canvas'),layer=document.getElementById('pins')
 const scene=document.getElementById('scene'),nearby=document.getElementById('nearby')
 const {max,min,sin,cos,hypot,exp,PI}=Math
 const clamp=(a,l=0,h=1)=>max(l,min(h,a))
 const smooth=a=>(a=clamp(a),a*a*(3-2*a))
 const init=()=>({yaw:-.24,tilt:.79,zoom:1,x:316,z:-313,h:274})
 let guidedView,view=init(),W=0,H=0,S=1,selected=-1,other=-1,frame=0,anim=0,pan=false
 const draw=groundRenderer(canvas)
 let terrain=null,revision=0,settle=0,fast=false,dragging=false,heights={}
 const baseScale=()=>max(.03,min((W-(W>580?80:45))/(W>580?578:492),(H-(H>500?148:86))/440))
 const decor=gardenObjects(scene,project,ground)
 const seasons=[...document.querySelectorAll('#seasons button')]
 function setSeason(key){
   const idx=seasons.findIndex(b=>b.dataset.season===key)
   if(idx<0)return
   seasons.forEach((b,i)=>setPressed(b,i===idx));decor.season(idx)
   onSeason(key)
   if([buttons[0],scan].some(b=>b.getAttribute('aria-pressed')==='true')){document.getElementById('garden').click()}
   else update()
 }
 seasons.forEach(b=>b.onclick=()=>setSeason(b.dataset.season))
 const scan=document.getElementById('scan')
 const buttons=['photo','lines','fine'].map(id=>document.getElementById(id))
 const status=document.getElementById('map-status')
 const retry=document.getElementById('retry')
 const line=document.getElementById('terrain-line')
 const strokes=['terrain-edge','terrain-ink'].map(id=>document.getElementById(id))
 const trailLayer=document.getElementById('trail-layer')
 const trailStrokes=['trail-border','trail-path'].map(id=>document.getElementById(id))
 let trail=[],surfaceTrail=[],ends=[]
 function sampleTrail(){
   surfaceTrail=[]
   if(!terrain||!trail.length)return
   surfaceTrail.push(ground(trail[0]))
   for(let i=1;i<trail.length;i++){
     const a=trail[i-1],b=trail[i]
     const steps=max(1,Math.ceil(hypot(b.x-a.x,b.north-a.north)/2))
     for(let k=1;k<=steps;k++){
       surfaceTrail.push(ground({x:a.x+(b.x-a.x)*k/steps,north:a.north+(b.north-a.north)*k/steps}))
     }
   }
 }
 function drawTrail(){
   if(!surfaceTrail.length)return
   const pair=(x,y)=>x.toFixed(1)+' '+y.toFixed(1)
   let d='',arrows='',run=0,a,b
   for(const p of surfaceTrail){
     const [u,v]=project(p.x,p.y,p.z)
     if(d){
       const dx=u-a,dy=v-b,len=hypot(dx,dy)
       run+=len
       if(run>=61&&len>.01){
         const x=dx/len,y=dy/len
         arrows+='M'+pair(u-4*x-2*y,v-4*y+2*x)+'L'+pair(u,v)+'L'+pair(u-4*x+2*y,v-4*y-2*x)
         run=0
       }
     }
     d+=(d?'L':'M')+pair(u,v)
     a=u;b=v
   }
   for(const node of trailStrokes)node.setAttribute('d',d)
   document.getElementById('trail-arrows').setAttribute('d',arrows)
   ends=[]
   for(const [id,p] of [['origin',surfaceTrail[0]],['end',surfaceTrail.at(-1)]]){
     const [x,y]=project(p.x,p.y,p.z),circle=document.getElementById('trail-'+id)
     circle.setAttribute('cx',x);circle.setAttribute('cy',y)
     const loop=hypot(surfaceTrail.at(-1).x-surfaceTrail[0].x,surfaceTrail.at(-1).z-surfaceTrail[0].z)<5
     if(!loop)ends.push({x,y})
     circle.style.display=id==='end'&&loop?'none':''
   }
   trailLayer.removeAttribute('hidden')
 }
 function setTrail(points=[],fit=false){
   trail=points;ends=[]
   trailLayer.setAttribute('hidden','')
   sampleTrail()
   measureControls()
   if(fit&&trail.length)frameTrip(trail[0],trail.at(-1),trail,true)
   else{
     if(!trail.length&&pendingTrip?.[3])pendingTrip=null
     update()
   }
 }
 let path=[],profile,revisionView=0,pendingFrame=false
 function project(x,y,z){
   x-=view.x;z-=view.z
   let d=sin(view.yaw)*x+cos(view.yaw)*z
   return [W/2+S*(cos(view.yaw)*x-sin(view.yaw)*z),H*.51+S*(sin(view.tilt)*d-cos(view.tilt)*(y-view.h))]
 }
 // A GPS fix belongs to the terrain, independent of the visitor's selected pin.
 const marker=document.createElement('div')
 marker.id='location-marker'
 marker.hidden=true
 marker.setAttribute('aria-hidden','true')
 const cone=document.createElement('div')
 cone.id='location-heading'
 cone.hidden=true
 marker.append(cone)
 scene.append(marker)
 let fix=null,dot=null,pendingTrip=null,locationPick=null,heading=null
 const inBounds=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.north)&&
   p.x>=0&&p.x<=680&&p.north>=0&&p.north<=640
 function ground({x,north},raised=false){
   // Interpolate on the same pair of triangles as the renderer, including
   // the last vertex along the east and north borders.
   const {k}=terrain,grid=raised===true&&terrain.display||terrain.grid,w=680*k+1
   const i=min(Math.floor(x*k),680*k-1),j=min(Math.floor(north*k),640*k-1)
   const u=x*k-i,v=north*k-j,a=j*w+i
   const y=u+v<=1 ? grid[a]*(1-u-v)+grid[a+1]*u+grid[a+w]*v
     : grid[a+w+1]*(u+v-1)+grid[a+w]*(1-u)+grid[a+1]*(1-v)
   return {x,y,z:-north}
 }
 // Use the same elevation samples for the profile and the projected trace.
 // Re-sample when switching between 2 m and 1 m terrain.
 function clearLine(){
   path=[]
   line.setAttribute('hidden','')
   profile?.hide()
 }
 function makeLine(){
   clearLine()
   if(!terrain||!guidedView)return
   const {trace,section}=guidedView
   if(!trace&&!section)return
   if(section){
     if(terrain.scanned){document.getElementById('photo').click();return}
     const [x,n]=anchors[selected],[u,v]=anchors[other]
     path=Array.from({length:121},(_,i)=>ground({x:x+(u-x)*i/120,north:n+(v-n)*i/120}))
     profile??=makeSectionProfile(document.getElementById('profile'),()=>{
       guidedView=null
       clearLine()
     })
     profile.show(selected,other,path.map(p=>p.y),guidedView.comparePins)
   }else path=trace.map(([x,north])=>ground({x,north}))
   line.classList.toggle('trace',!!trace)
   line.classList.toggle('section',!!section)
 }
 function drawLine(){
   if(!path.length)return
   const d=path.map(({x,y,z},i)=>{
     const [u,v]=project(x,y,z)
     return (i?'L':'M')+u.toFixed(1)+' '+v.toFixed(1)
   }).join('')
   for(const stroke of strokes)stroke.setAttribute('d',d)
   line.removeAttribute('hidden')
 }
 function takeControl(){
   revisionView++
   pendingFrame=false
   cancelAnimationFrame(anim)
 }
 function clearStudy(){
   takeControl()
   guidedView=null
   clearLine()
 }
 function setLocation(position){
   fix=inBounds(position)?{...position}:null
   if(!fix){marker.hidden=true;pendingTrip=null}
   // Moving on an otherwise stationary map does not require a new WebGL render.
   if(!frame&&terrain&&W&&H)renderMarkers()
 }
 // Project the horizontal direction vector just like project(). Only the
 // CSS cone changes when the sensor updates, not the terrain or GPS ellipse.
 function setHeading(degrees){
   heading=Number.isFinite(degrees)?degrees:null
   cone.hidden=heading===null
   if(cone.hidden)return
   const a=heading*PI/180+view.yaw
   cone.style.transform='rotate('+Math.atan2(sin(a),cos(a)*sin(view.tilt))+'rad)'
 }
 function placeLocation(){
   dot=null
   if(!fix)return
   const p=ground(fix),[x,y]=project(p.x,p.y,p.z)
   marker.hidden=x<0||x>W||y<0||y>H
   if(marker.hidden)return
   dot={x,y}
   marker.style.transform='translate3d('+x+'px,'+y+'px,0)'
   if(heading!==null)setHeading(heading)
   // Project the horizontal accuracy circle in the orthographic map.
   const size=2*fix.accuracy*S
   const diameter=Number.isFinite(size)&&size>0&&size<4*max(W,H)?size:0
   marker.style.width=diameter+'px'
   marker.style.height=diameter*sin(view.tilt)+'px'
 }
 function frameTrip(from,to,via,overview=false,local=false){
   if(!inBounds(from)||!inBounds(to))return
   clearStudy()
   if(!terrain||!W||!H){pendingTrip=[{...from},{...to},via,overview,local];return}
   pendingTrip=null
   if(local){
     // Keep the chosen yaw. Frame about 110 m across the shorter dimension.
     const {x,y,z}=ground(to)
     const zoom=clamp(min(W,H)/(110*baseScale()),.62,14)
     dismiss();preview(-1)
     move({...view,x,h:y,z,zoom,tilt:1.37})
     return
   }
   // Use every bend for the fit. The two ends of a loop can coincide.
   if(via?.length){
     const route=via.map(ground)
     const mid=key=>(min(...route.map(p=>p[key]))+max(...route.map(p=>p[key])))/2
     const x=mid('x'),h=mid('y'),z=mid('z')
     const yaw=Math.round(view.yaw/(2*PI))*2*PI,tilt=overview?1.24:1.1
     const width=2*max(...route.map(p=>Math.abs(p.x-x)))
     const height=2*max(...route.map(p=>Math.abs(sin(tilt)*(p.z-z)-cos(tilt)*(p.y-h))))
     const fit=min(max(W*.68,W-132)/max(1,width),max(H*.42,H-205)/max(1,height))
     const zoom=clamp(fit/baseScale(),.45,overview?3.25:4.8)
     dismiss();preview(-1)
     move({x,h,z,yaw,tilt,zoom},matchMedia('(prefers-reduced-motion: reduce)').matches?1:720)
     return
   }
   const a=ground(from),b=ground(to)
   const x=(a.x+b.x)/2,h=(a.y+b.y)/2,z=(a.z+b.z)/2
   const {yaw,tilt}=view
   // Allow for changes of elevation between the endpoints of a simulated leg.
   let width=0,height=0
   for(let i=0;i<=12;i++){
     const p=ground({x:a.x+(b.x-a.x)*i/12,north:-a.z-(b.z-a.z)*i/12})
     const depth=sin(yaw)*(p.x-x)+cos(yaw)*(p.z-z)
     width=max(width,2*Math.abs(cos(yaw)*(p.x-x)-sin(yaw)*(p.z-z)))
     height=max(height,2*Math.abs(sin(tilt)*depth-cos(tilt)*(p.y-h)))
   }
   const fit=min(max(W*.34,W-184)/max(1,width),max(H*.32,H-190)/max(1,height))
   const zoom=clamp(fit/baseScale(),.62,4.5)
   dismiss();preview(-1)
   move({...view,x,h,z,zoom})
 }
 const pins=anchors.map(([x,north],i)=>{
   const btn=document.createElement('button')
   btn.className='pin';if(i===14||i===15)btn.classList.add('town-pin')
   const number=String(i+1)
   btn.innerHTML='<b>'+number+'</b><span>'+points[i].name+'</span>'
   btn.setAttribute('aria-label',number+' '+points[i].name)
   // Pointer releases use the visible numbers, even if touch targets overlap.
   // Keep native button activation for keyboards and assistive technology.
   btn.onclick=e=>{
     if(e.detail!==0)return
     if(locationPick)finishPick({x,north})
     else onSelect(i)
   }
   layer.append(btn)
   return {i,x,z:-north,y:0,btn,sx:0,sy:0,nx:0,ny:0,dx:0,dy:0}
 })
 layer.style.visibility='hidden'
 async function loadGrid(k,kind='surface'){
   const key=kind+k
   if(heights[key])return heights[key]
   const response=await fetch(kind+k+'.bin')
   if(!response.ok)throw Error(response.status)
   const grid=new Float32Array(await response.arrayBuffer())
   if(grid.length!==(680*k+1)*(640*k+1))throw Error('grid')
   return heights[key]=grid
 }
 function setPressed(b,yes){b.setAttribute('aria-pressed',yes?'true':'false')}
 async function load(){
   const token=++revision
   const [photo,lines,fine]=buttons.map(b=>b.getAttribute('aria-pressed')==='true')
   const k=fine?2:1
   const scanned=scan.getAttribute('aria-pressed')==='true'
   status.textContent=terrain?(en?'Switching layers…':'表示を切り替えています…'):(en?'Loading terrain…':'地形を読み込んでいます…')
   retry.hidden=true
   const img=new Image()
   img.src=(photo||scanned?'aerial':'garden')+'.webp'
   try{
     const [grid,display]=await Promise.all([loadGrid(k),scanned?loadGrid(k,"scan"):null,img.decode()])
     if(token!==revision)return
     const firstLoad=!terrain
     terrain={grid,img,k,photo:photo||scanned,scanned,lines,display}
     document.getElementById('keep-option').hidden=photo||scanned
     document.getElementById('survey-note').hidden=!(photo||scanned)
     document.getElementById('modern-option').hidden=!photo||scanned
     sampleTrail()
     pins.forEach((p,i)=>{
       p.y=ground({x:p.x,north:-p.z}).y
       points[i].elevation=Math.round(p.y)
       if(display)p.y=ground({x:p.x,north:-p.z},true).y
       p.btn.setAttribute('aria-description',elevation(i))
     })
     buttons[2].setAttribute('aria-label',en?
       (fine?'Use the 1 m grid':'Use the detailed 0.5 m grid'):
       fine?'標準の1m格子に切り替え':'高精細な0.5m格子に切り替え')
     buttons[2].textContent=fine?'0.5 m':'1 m'
     document.getElementById('seasons').hidden=photo||scanned
     measureControls()
     document.getElementById('garden').setAttribute('aria-pressed',!photo&&!scanned)
     document.getElementById('elevation').textContent=selected<0?'':elevation(selected)
     layer.style.visibility='visible'
     if(firstLoad&&selected>=0&&!pendingTrip)framePoint(selected,other,guidedView)
     else makeLine()
     status.textContent=''
     update()
   }catch(e){
     if(token!==revision)return
     status.textContent=en?'Could not load the map.':'読み込めませんでした。'
     retry.hidden=false
     if(terrain){buttons.forEach((b,i)=>setPressed(b,[terrain.photo&&!terrain.scanned,terrain.lines,terrain.k===2][i]));setPressed(scan,terrain.scanned)}
   }
 }
 retry.onclick=load
 buttons.forEach(b=>b.onclick=()=>{setPressed(b,b.getAttribute('aria-pressed')!=='true');load()})
 for(const choice of [buttons[0],scan,document.getElementById('garden')])choice.onclick=()=>{
   if(choice===scan&&guidedView?.section)clearStudy()
   setPressed(buttons[0],choice===buttons[0]);setPressed(scan,choice===scan)
   setPressed(document.getElementById('garden'),choice.id==='garden')
   load()
 }
 function render(){
   frame=0
   S=baseScale()*view.zoom
   if(!W||!H||!terrain)return
   draw(terrain.display?{...terrain,grid:terrain.display}:terrain,view,W,H,S,fast)
   decor.paint(terrain,view,W,H,S,fast)
   drawTrail()
   drawLine()
   el.querySelector('#needle').style.transform='rotate('+view.yaw+'rad)'
   renderMarkers()
   if(pendingTrip){frameTrip(...pendingTrip);pendingTrip=null}
 }
 function renderMarkers(){
   placeLocation()
   // Each marker's centre is the projected grid point. Never move a marker
   // to find room for text or hide a neighbour because a label overlaps it.
   for(const p of pins){
     const {btn,i}=p,[x,y]=project(p.x,p.y,p.z)
     p.sx=x;p.sy=y
     btn.hidden=x<0||x>W||y<0||y>H
     if(btn.hidden){p.dx=p.dy=0;continue}
     btn.style.transform='translate3d('+p.sx+'px,'+p.sy+'px,0) translate(-50%,-50%)'
     btn.classList.toggle('current',i===selected)
     btn.classList.toggle('other',i===other)
     if(btn.getAttribute('aria-pressed')!==String(i===selected))setPressed(btn,i===selected)
   }
   placeNumbers()
   if(!fast&&!dragging&&selected>=0)placeCaptions()
   layer.classList.toggle('moving',fast||dragging)
 }
 // Keep numbers clear of the controls. Taper each margin diagonally at
 // its ends so rotating through a corner doesn't flip between placements.
 let margins=[]
 function measureControls(){
   const viewport=el.getBoundingClientRect()
   margins=['#north','.layers','#tools','.caption span:first-child','#trail-open','#seasons','#keep-option','#site-tools'].map(selector=>{
     const box=el.querySelector(selector)?.getBoundingClientRect()
     return box?.width?{left:box.left-viewport.left-15,right:box.right-viewport.left+15,
       top:box.top-viewport.top-15,bottom:box.bottom-viewport.top+15}:null
   })
 }
 function contain(p){
   const [north,layers,tools,credit,trail,seasons,keepBox,site]=margins
   let top=12,right=W-12,bottom=H-12
   if(north)top=max(top,north.bottom-max(0,p.nx-north.right))
   if(layers)top=max(top,layers.bottom-max(0,layers.left-p.nx))
   if(credit)bottom=min(bottom,credit.top+max(0,p.nx-credit.right))
   if(keepBox)top=max(top,keepBox.bottom-max(0,keepBox.left-p.nx))
   for(const r of [trail,seasons])if(r)bottom=min(bottom,r.top+max(0,p.nx-r.right,r.left-p.nx))
   p.ny=clamp(p.ny,min(top,H*.4),max(bottom,H*.6))
   if(tools)right=min(right,tools.left+max(0,tools.top-p.ny))
   const left=site?max(12,site.right-max(0,site.top-p.ny,p.ny-site.bottom)):12
   p.nx=clamp(p.nx,left,right)
 }
 function placeNumbers(){
   // Carry each badge's local offset with its anchor. Relax it towards zero,
   // separating touching badges along their shared axis, without changing slots.
   const visible=pins.filter(p=>!p.btn.hidden)
   const gap=W>640?36:28,inertia=dot ? .8 : .7
   for(const p of visible){
     p.nx=p.sx+p.dx*inertia
     p.ny=p.sy+p.dy*inertia
     // Let the roof read at overview scale. The pin stem stays on the
     // surveyed point; only its clickable number moves below the model.
     if(p.i===5&&keep.checked&&!terrain.photo&&other<0)
       p.ny=max(p.ny,p.sy+min(31,16+1.7*S))
     contain(p)
   }
   for(let pass=0;pass<32;pass++){
     let done=true
     for(let i=0;i<visible.length;i++){
       const p=visible[i]
       for(let j=0;j<i;j++){
         const q=visible[j],dx=p.nx-q.nx,dy=p.ny-q.ny,d=hypot(dx,dy)
         if(d>=gap-.01)continue
         const push=(gap-d)/2,tx=d?push*dx/d:push,ty=d?push*dy/d:0
         p.nx+=tx;p.ny+=ty;q.nx-=tx;q.ny-=ty
         done=false
       }
       // Leave the start and finish visible where a nearby pin would cover them.
       for(const point of ends){
         const dx=p.nx-point.x,dy=p.ny-point.y,d=hypot(dx,dy),limit=W>640?27:23
         if(d>=limit-.01)continue
         p.nx=point.x+(d?limit*dx/d:-limit)
         p.ny=point.y+(d?limit*dy/d:0)
         const y=p.ny
         contain(p)
         if(y!==p.ny&&Math.abs(p.ny-point.y)<limit){
           p.nx=point.x+(dx>0?1:-1)*Math.sqrt(limit**2-(p.ny-point.y)**2)
         }
         done=false
       }
       if(dot){
         // Keep the measured location fixed. Only displace the badge, carrying
         // the previous direction through exact overlaps and camera rotations.
         const dx=p.nx-dot.x,dy=p.ny-dot.y,d=hypot(dx,dy)
         if(d<21.99){
           p.nx=dot.x+(d?22*dx/d:0)
           p.ny=dot.y+(d?22*dy/d:dot.y<96?22:-22)
           // At an edge, slide along the control instead of repeatedly
           // pushing a number straight underneath it.
           const x=p.nx,y=p.ny
           contain(p)
           if(p.nx!==x&&Math.abs(p.nx-dot.x)<22){
             p.ny=dot.y+(dy<0?-1:1)*Math.sqrt(22**2-(p.nx-dot.x)**2)
           }else if(p.ny!==y&&Math.abs(p.ny-dot.y)<22){
             p.nx=dot.x+(dx<0?-1:1)*Math.sqrt(22**2-(p.ny-dot.y)**2)
           }
           done=false
         }
       }
       contain(p)
     }
     if(done)break
   }
   for(const p of visible){
     p.dx=p.nx-p.sx;p.dy=p.ny-p.sy
     p.btn.style.setProperty('--dx',p.dx+'px')
     p.btn.style.setProperty('--dy',p.dy+'px')
     const length=hypot(p.dx,p.dy)
     p.btn.classList.toggle('offset',length>13)
     if(length>13){
       p.btn.style.setProperty('--stem',length+'px')
       p.btn.style.setProperty('--angle',Math.atan2(p.dy,p.dx)+'rad')
     }
   }
 }
 function placeCaptions(){
   // Reserve room for every number. Only the optional name may change sides
   // or yield to a neighbour, and only once the view has stopped moving.
   for(const i of [selected,other]){
     if(i<0||pins[i].btn.hidden)continue
     const p=pins[i],half=25+points[i].name.length*(en?4:7)
     const keepVisible=i===5&&other<0&&!terrain.photo&&keep.checked
     let below=other>=0?(pins[selected].ny>pins[other].ny)===(i===selected):keepVisible||p.btn.classList.contains('below')
     function blocked(lower){
       const cy=p.ny+(lower?36:-36)
       if(cy<18||cy>H-18||cy<78&&p.nx+half>W-240)return true
       if(margins.slice(4).some(r=>r&&cy>=r.top&&cy<=r.bottom&&p.nx+half>r.left&&p.nx-half<r.right))return true
       if(dot&&Math.abs(dot.x-p.nx)<half&&Math.abs(dot.y-cy)<26)return true
       return pins.some(q=>q!==p&&!q.btn.hidden&&Math.abs(q.nx-p.nx)<half&&Math.abs(q.ny-cy)<29)
     }
     if(!keepVisible&&blocked(below)&&!blocked(!below))below=!below
     p.btn.classList.toggle('below',below)
     p.btn.classList.toggle('crowded',blocked(below))
   }
 }
 function update(moving=false){
   clearTimeout(settle);fast=moving
   if(moving)settle=setTimeout(()=>update(false),125)
   if(!frame)frame=requestAnimationFrame(render)
 }
 new ResizeObserver(()=>{
   W=el.clientWidth;H=el.clientHeight;measureControls()
   const d=min(devicePixelRatio,2);canvas.width=W*d;canvas.height=H*d
   if(pendingFrame&&W&&H)framePoint(selected,other,guidedView)
   update()
 }).observe(el)
 function focus(i,second=-1,angle){
   clearStudy()
   framePoint(i,second,angle)
 }
 // A new response supersedes all previous cues. Moving the map manually
 // also invalidates cues, even while the speech engine is still warming up.
 function present(answer,shouldFocus,speaking,enabled){
   clearStudy()
   const version=revisionView
   const study=enabled&&guideView(answer)
   const [a,b=-1]=study?.pair||answer.pair||[answer.index]
   if(!study){
     if(answer.index>=0&&(shouldFocus||answer.pair))framePoint(a,b,enabled?answer.view:undefined)
     return
   }
   const follow=study.when?.test(answer.text)
   const sync=speaking&&!matchMedia('(prefers-reduced-motion: reduce)').matches
   framePoint(a,b,follow&&!sync?study.next:study.first)
   if(!sync||!follow)return
   let used=false
   return sentence=>{
     if(used||version!==revisionView||document.hidden||!study.when.test(sentence))return
     used=true
     framePoint(a,b,study.next)
   }
 }
 function framePoint(i,second=-1,angle){
   pendingTrip=null
   guidedView=angle
   preview(-1);dismiss()
   if(i!==selected||second!==other){
     pins[selected]?.btn.classList.remove('below')
     pins[other]?.btn.classList.remove('below')
   }
   selected=i;other=second
   makeLine()
   document.getElementById('elevation').textContent=i<0||!terrain?'':elevation(i)
   if(i<0||!terrain){update();return}
   pendingFrame=!W||!H
   if(pendingFrame)return
   let {x,y,z}=pins[i]
   const pose={...view,x,h:y,z,zoom:[4,5,7,8].includes(i)?4.9:3.15}
   if(other>=0){
     const b=pins[other]
     const distance=hypot(x-b.x,z-b.z,y-b.y)
     const zoom=clamp(min(W*.71,H*.68)/max(1,distance)/baseScale(),.7,5)
     Object.assign(pose,{x:(x+b.x)/2,h:(y+b.y)/2,z:(z+b.z)/2,zoom,tilt:max(view.tilt,.8)})
   }
   if(i===5&&other<0&&!terrain.photo&&keep.checked&&(!angle||angle.span)){
     const span=angle?.span>160?116:82
     Object.assign(pose,{yaw:-.85,tilt:.53,x:373.5,z:-321,h:311.4,
       zoom:clamp(min(W/span,H/(span*.82))/baseScale(),.62,14)})
   }else if(angle?.section){
     // Match the left and right ends of the section. Even on a narrow
     // screen leave the two endpoint pins outside the zoom controls.
     const b=pins[other],dx=b.x-x,dn=z-b.z
     const width=min(W*.68,max(W*.42,W-198))
     const scale=min(width/max(hypot(dx,dn),1),H*.46/max(Math.abs(b.y-y),1))
     pose.zoom=clamp(scale/baseScale(),.62,14)
     pose.yaw=Math.atan2(dn,dx)
     pose.tilt=.54
   }else if(angle?.span){
     const [east,north]=angle.center||anchors[i]
     const middle=ground({x:east,north})
     const scale=min(W,H*1.28)/angle.span
     Object.assign(pose,{x:east,z:-north,h:middle.y,yaw:angle.yaw,tilt:angle.tilt,
       zoom:clamp(scale/baseScale(),.62,14)})
   }else if(angle){
     const yaw=angle==='side'?PI/2:0
     pose.yaw=yaw
     pose.tilt=angle==='side'?.38:1.42
   }
   pose.yaw+=Math.round((view.yaw-pose.yaw)/(2*PI))*2*PI
   move(pose,angle?min(1350,740+240*Math.abs(view.yaw-pose.yaw)):450)
 }
 setSeason(guide.season)
 const params=new URLSearchParams(location.search)
 if(params.get('grid')==='0.5')setPressed(buttons[2],true)
 const mode=params.get('layer')
 const keep=document.getElementById('keep')
 keep.checked=params.get('keep')!=='0'
 keep.onchange=()=>update()
 const modern=document.getElementById('modern')
 modern.checked=params.get('town')==='1'
 modern.onchange=()=>update()
 if(params.get('view')==='keep'&&!mode){
   // A direct link to the illustration without starting voice or GPS.
   const showKeep=()=>{
     if(!W||!H)return requestAnimationFrame(showKeep)
     if(revisionView||selected>=0)return
     view={yaw:-.85,tilt:.53,x:373.5,z:-321,h:311.4,zoom:clamp(min(W/78,H/64)/baseScale(),.62,14)}
     update()
   }
   requestAnimationFrame(showKeep)
 }
 if(mode==='scan'||mode==='photo')document.getElementById(mode).click()
 else load()
 function move(to,duration=450){
   cancelAnimationFrame(anim)
   const start=performance.now(),from={...view}
   function tick(t){let k=matchMedia('(prefers-reduced-motion: reduce)').matches?1:smooth((t-start)/duration)
    for(let key in from)view[key]=from[key]+(to[key]-from[key])*k
    update(k<1);if(k<1)anim=requestAnimationFrame(tick)}
   anim=requestAnimationFrame(tick)
 }
 function slide(dx,dy){
   let a=dx/S,b=dy/S/sin(view.tilt)
   view.x=clamp(view.x-a*cos(view.yaw)-b*sin(view.yaw),0,680)
   view.z=clamp(view.z+a*sin(view.yaw)-b*cos(view.yaw),-640,0)
 }
 let hovered=-1
 function preview(i){
   if(i===hovered)return
   pins[hovered]?.btn.classList.remove('preview')
   hovered=i
   pins[i]?.btn.classList.add('preview')
 }
 function dismiss(){nearby.hidden=true}
 document.addEventListener('pointerdown',e=>{if(!nearby.hidden&&!nearby.contains(e.target))dismiss()})
 document.addEventListener('keydown',e=>{if(e.key==='Escape')dismiss()})
 function candidates(e){
   if(!terrain||layer.hidden)return []
   const rect=scene.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top
   const r=e.pointerType==='mouse'?18:22
   return pins.filter(p=>!p.btn.hidden)
     .map(p=>({i:p.i,d:hypot(x-p.nx,y-p.ny)}))
     .filter(p=>p.d<=r).sort((a,b)=>a.d-b.d)
 }
 function pickLocation(callback){
   if(callback)clearStudy()
   locationPick=callback
   scene.classList.toggle('picking-location',!!callback)
   preview(-1);dismiss()
 }
 function finishPick(result){
   const callback=locationPick
   pickLocation(null)
   callback(result)
 }
 function pointOnTerrain(e){
   if(!terrain||!S)return null
   const rect=scene.getBoundingClientRect()
   const u=(e.clientX-rect.left-W/2)/S,v=(e.clientY-rect.top-H*.51)/S
   const {yaw,tilt,x,z,h}=view
   const a=sin(yaw),b=cos(yaw),c=sin(tilt),d=cos(tilt)
   // Invert the orthographic camera from the front clip plane towards the
   // back. Stop at the first crossing, so a far hillside cannot win a tap.
   const ray=t=>({x:x+b*u+a*(c*v+d*t),north:-z+a*u-b*(c*v+d*t)})
   const step=.5/terrain.k
   let above=null
   for(let t=680;t>=-680;t-=step){
     const point=ray(t)
     if(!inBounds(point)){above=null;continue}
     const delta=h-d*v+c*t-ground(point,true).y
     if(above!==null&&delta<=0)return ray(t+step*(-delta)/(above-delta))
     above=delta>0?delta:null
   }
   return null
 }
 function pick(e){
   const hits=candidates(e)
   if(locationPick){
     if(hits.length&&hits[0].d<=12){
       const [x,north]=anchors[hits[0].i]
       finishPick({x,north})
     }else finishPick(pointOnTerrain(e))
     return
   }
   if(!hits.length)return
   // A clear tap starts the audio immediately. Offer names only for a near tie.
   const tolerance=e.pointerType==='mouse'?2:6
   const close=hits.filter(p=>p.d-hits[0].d<=tolerance)
   if(close.length===1){onSelect(close[0].i);return}
   nearby.replaceChildren(...close.map(({i})=>{
     const b=document.createElement('button')
     b.textContent=pins[i].btn.getAttribute('aria-label')
     b.onclick=()=>{dismiss();onSelect(i)}
     return b
   }))
   nearby.hidden=false
 }
 const pointers=new Map()
 let tap=null
 const pair=()=>{let [a,b]=pointers.values();return [(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2,hypot(a.clientX-b.clientX,a.clientY-b.clientY)]}
 scene.oncontextmenu=e=>e.preventDefault()
 scene.onpointerleave=()=>preview(-1)
 scene.onpointerdown=e=>{
   takeControl();preview(-1);dismiss()
   scene.setPointerCapture(e.pointerId)
   tap=!pointers.size&&e.button===0&&!e.shiftKey?e:null
   pointers.set(e.pointerId,e)
 }
 function releasePointer(e){
   if(!pointers.delete(e.pointerId))return false
   tap=null
   if(!pointers.size&&dragging){dragging=false;update(true)}
   return true
 }
 scene.onlostpointercapture=scene.onpointercancel=releasePointer
 const withinTap=e=>tap&&tap.pointerId===e.pointerId&&hypot(e.clientX-tap.clientX,e.clientY-tap.clientY)<(e.pointerType==='mouse'?4:8)
 scene.onpointerup=e=>{
   const activate=withinTap(e)
   if(releasePointer(e)&&activate)pick(e)
 }
 scene.onpointermove=e=>{
   const old=pointers.get(e.pointerId)
   if(!old){
     if(e.pointerType==='mouse'&&!pointers.size)preview(candidates(e)[0]?.i??-1)
     return
   }
   if(withinTap(e))return
   tap=null;dragging=true
   if(pointers.size===2){
    let [x,y,d]=pair();pointers.set(e.pointerId,e);let [a,b,r]=pair();slide(a-x,b-y);view.zoom=clamp(view.zoom*r/max(1,d),.62,14)
   }else{
    pointers.set(e.pointerId,e)
    let dx=e.clientX-old.clientX,dy=e.clientY-old.clientY
    if(pan||e.buttons===2||e.shiftKey)slide(dx,dy)
    else{view.yaw-=dx*.008;view.tilt=clamp(view.tilt+dy*.007,.22,1.56)}
   }
   update(true)
 }
 const zoom=k=>{takeControl();preview(-1);dismiss();view.zoom=clamp(view.zoom*k,.62,14);update(true)}
 scene.onwheel=e=>{e.preventDefault();zoom(exp(-e.deltaY*.0015))}
 function reset(){clearStudy();pendingTrip=null;pins[other]?.btn.classList.remove('below');other=-1;preview(-1);dismiss();move(init())}
 return {setSeason,setTrail,focus,present,preview,reset,zoom,setLocation,setHeading,frameTrip,pickLocation,
   refreshControls(){measureControls();update()},
   centerLocation(){if(fix)frameTrip(fix,fix,null,false,true)},
   overview(){selected=-1;reset()},
   togglePins(){preview(-1);dismiss();layer.hidden=!layer.hidden},
   north(){takeControl();move({...view,yaw:Math.round(view.yaw/(2*PI))*2*PI})},
   pan(){takeControl();return pan=!pan}
 }
}
