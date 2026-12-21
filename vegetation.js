// Tree symbols represent stands, not individual surveyed trees. The positions
// and shadows of the symbols track the orthographic view of the DEM.
function gardenObjects(scene,project,ground){
 const under=document.createElement('canvas'),over=document.createElement('canvas')
 scene.prepend(under);scene.querySelector('#surface').after(over)
 const table=[
 ['337451','498852','649b54','8db749','b4c654','f3aaba','ffcfcc','78a344'],
 ['1d5943','28734c','468747','63a343','75ad4a','64a844','428839','388149'],
 ['236349','557940','a5a438','d98527','efb83a','d24720','ed702d','d8a530'],
 ['235343','536c54','827c55','af9875','b1a289','89795e','ad9474','928668']
 ]
 const gl=scene.querySelector('#surface').getContext('webgl2')
 const solids=gl?solidRenderer(gl):null
 let season,atlas
 function crowns(index){
  const sheet=document.createElement('canvas')
  sheet.width=8*96;sheet.height=4*96
  const g=sheet.getContext('2d')
  let seed=335260
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  for(let c=0;c<8;c++)for(let j=0;j<4;j++){
    let base=table[index][c].match(/../g).map(t=>parseInt(t,16))
    const shade=v=>'rgb('+base.map(n=>Math.round(v>0?n+(255-n)*v:n*(1+v))).join(',')+')'
    g.save();g.translate(96*c+48,j*96+48)
    g.fillStyle=shade(-.45);g.beginPath();g.arc(0,1,33,0,Math.PI*2);g.fill()
    // A broad crown is built from successively finer leaves in the light.
    for(let direction=0;direction<19;direction++){
      const a=direction*2.39996,r=direction<11?28+rand()*3:rand()*20
      const x=r*Math.cos(a),y=r*Math.sin(a),radius=10+rand()*6
      const v=.05-(x*.005+y*.009)+rand()*.12-.06
      const gradient=g.createLinearGradient(x-4,y-radius,x+5,y+radius)
      gradient.addColorStop(0,shade(v+.22));gradient.addColorStop(.65,shade(v-.06));gradient.addColorStop(1,shade(v-.28))
      g.fillStyle=gradient;g.beginPath();g.arc(x,y,radius,0,Math.PI*2);g.fill()
      for(let q=0;q<27;q++){
       const u=rand()*Math.PI*2,k=Math.sqrt(rand())*radius
       const X=x+Math.cos(u)*k,Y=y+Math.sin(u)*k
       g.fillStyle=shade(v+.08+rand()*.32-.23+(y-Y)*.015)
       g.beginPath();g.arc(X,Y,1+rand()*2.3,0,Math.PI*2);g.fill()
      }
    }
    g.restore()
  }
  return sheet
 }
 const objects=[...landscape.trees.map(([x,y,r,t,j])=>({x,north:640-y,r,t,j})),...landscape.buildings.map(([p,type,name])=>{
   const x=p.reduce((n,v)=>n+v[0],0)/p.length,north=640-p.reduce((n,v)=>n+v[1],0)/p.length
   const area=p.slice(1).reduce((s,b,i)=>s+p[i][0]*b[1]-p[i][1]*b[0],0)
   if(area<0)p=[...p].reverse()
   return {x,north,p,type,name,modern:north<170&&(name==='町家'||name==='こうふ亀屋座')}
 })]
 let mounted=null
 function paint(terrain,view,W,H,S,fast){
  const ratio=fast?1:Math.min(devicePixelRatio,2)
  function size(c){
   const w=Math.ceil(W*ratio),h=Math.ceil(H*ratio)
   if(c.width!==w||c.height!==h){c.width=w;c.height=h}
   const g=c.getContext('2d');g.setTransform(ratio,0,0,ratio,0,0);g.clearRect(0,0,W,H)
   return g
  }
  const b=size(under),g=size(over)
  const polygon=(ctx,p,fill,line,l)=>{
   ctx.beginPath();ctx.moveTo(...p[0]);for(let i=1;i<p.length;i++)ctx.lineTo(...p[i])
   ctx.closePath();ctx.fillStyle=fill;ctx.fill()
   if(line){ctx.strokeStyle=line;ctx.lineWidth=l;ctx.stroke()}
  }
  if(mounted!==terrain.grid){
   for(const p of objects)p.h=ground(p).y
   mounted=terrain.grid
  }
  const boundary=landscape.border.map(([x,y])=>project(x,ground({x,north:640-y}).y,y-640))
  const rise=Math.cos(view.tilt),depth=17*S*rise
  const lower=boundary.map(([x,y])=>[x,y+depth])
  polygon(b,lower,'#9d805d')
  b.lineJoin='round'
  for(let i=1;i<boundary.length;i++){
   let [x,y]=boundary[i-1],[u,v]=boundary[i]
   if(u>x)continue
   let delta=.8+.17*(v-y)/(Math.hypot(u-x,v-y)||1)
   function band(start,end,r,g,k){
    const color='rgb('+[r,g,k].map(z=>Math.round(z*delta)).join(',')+')'
    polygon(b,[[x,y+depth*start],[u,v+depth*start],[u,v+depth*end],[x,y+depth*end]],color,color,.8)
   }
   band(0,1,186,143,98);band(.19,.84,219,181,131);band(.1,.34,192,152,96);band(0,.18,156,139,99)
  }
  polygon(b,boundary,'#b7a67e')
  const town=terrain.photo&&!terrain.scanned&&document.getElementById('modern').checked
  if(terrain.photo&&!town)return
  if(!atlas)atlas=crowns(season)
  const draw=[]
  for(let p of objects){
   if(town&&!p.modern)continue
   const [x,y]=project(p.x,p.h,-p.north),margin=(p.r?4*p.r:100)*S
   if(x<-margin||y<-margin||x>W+margin||y>H+margin)continue
   p.sx=x;p.sy=y;draw.push(p)
  }
  if(solids)return solids(draw,view,W,H,S,atlas,season,town)
  const depthOf=p=>Math.sin(view.yaw)*p.x-Math.cos(view.yaw)*p.north
  draw.sort((a,b)=>depthOf(a)-depthOf(b))
  g.lineJoin='round';g.lineCap='round'
  for(const p of draw){
    const {sx:x,sy:y,h,r,j}=p
    let t=p.t
    if(!r){
     const gate=p.name.includes('門'),tower=p.name==='稲荷櫓',stele=p.name==='謝恩碑'
     const scaleY=rise*S, eaves=gate||tower||p.name==='こうふ亀屋座'
     const high=(stele?23:tower?8:gate?5.8:eaves?8:p.type==='plain'?3.6:5.1)*scaleY
     const pts=p.p.map(([a,b])=>project(a,h,b-640))
     const ink=stele?'#625a52':'#514536',roof=p.type==='plain'?'#947956':gate||tower?'#263d47':'#515159'
     function shell(pts,offset,height,factor,stone=false){
       const mid=y-offset
       const foot=pts.map(([u,v])=>[x+(u-x)*factor,mid+(v-y)*factor])
       const top=foot.map(([u,v])=>[u,v-height])
       for(let i=1;i<foot.length;i++){
         const a=foot[i-1],b=foot[i]
         if(a[0]<=b[0])continue
         const shade=b[1]>a[1]
         polygon(g,[a,b,top[i],top[i-1]],stone?(shade?'#88817b':'#cfc7b6'):shade?'#f7edd6':'#cabda7',ink,.5)
         if(!stone&&height>8&&a[0]>b[0]+6){
          const n=Math.ceil((a[0]-b[0])/7)
          g.strokeStyle='#604634';g.lineWidth=Math.max(.7,S*.28)
          for(let j=0;j<n;j++){
           const u=a[0]+(b[0]-a[0])*j/n,v=a[1]+(b[1]-a[1])*j/n
           g.beginPath();g.moveTo(u,v);g.lineTo(u,v-height);g.stroke()
          }
         }
       }
       if(stone){polygon(g,top,'#ddd2b7',ink,.5);return}
       const out=top.map(([u,v])=>[x+(u-x)*1.17,mid-height+(v-mid+height)*1.17])
       polygon(g,out,roof,ink,.6)
       const ridge=out.map(([u,v])=>[x+(u-x)*.56,mid-height+(v-mid+height)*.56-2*scaleY])
       for(let i=1;i<out.length;i++)polygon(g,[out[i-1],out[i],ridge[i],ridge[i-1]],out[i][1]>out[i-1][1]?roof:'#ffffff3f')
       polygon(g,ridge,roof,'#ecdcb680',.6)
     }
     shell(pts,0,high,1,stele)
     if(tower)shell(pts,high+scaleY,4*scaleY,.72)
     continue
    }
    const R=r*S,cy=y-R*rise*1.55
    if(!fast&&R>4){
      g.fillStyle='#61513e';g.fillRect(x-R*.105,cy,R*.21,y-cy)
    }
    if(season===3&&t>=2){
      g.strokeStyle=['#5f533d','#806c50','#806e50','#8e7d5d'][j];g.lineWidth=Math.max(.68,R*.11)
      g.beginPath();g.moveTo(x,y);g.lineTo(x,cy-R*.79)
      for(let k=0;k<7;k++){const a=2.4*k+j;g.moveTo(x,cy);g.lineTo(x+Math.cos(a)*R*.7,cy+Math.sin(a)*R*.72-R*.4)}
      g.stroke()
    }else g.drawImage(atlas,96*t,96*j,96,96,x-R*1.08,cy-R*1.2,R*2.16,R*2.35)
  }
 }
 return {paint,season(i){season=i;atlas=null}}
}
