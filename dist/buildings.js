// Local axes run along the ridge, up and towards the front. Dimensions in metres.
// Shape and colour are baked once for each terrain grid, never per camera move.
function makeKofuBuildings(ground,software=false) {
 const {abs,min,max,hypot,cos,sin,PI}=Math
 const keep={x:373.5,north:321,name:'天守（推定復元）',type:'keep',h:304.4}
 const buildings=landscape.buildings.map(([p,type,name],id)=>{
   const corners=p.slice(0,-1).map(([x,y])=>[x,y-640])
   // Fit the minimum-area oriented rectangle, with its long edge as the ridge.
   let best=Infinity,frame
   for(const [i,[x,z]] of corners.entries()){
     const [xx,zz]=corners[(i+1)%corners.length]
     if(hypot(xx-x,zz-z)<.15)continue
     let a=Math.atan2(zz-z,xx-x)
     const u=corners.map(([x,z])=>x*cos(a)+z*sin(a)),v=corners.map(([x,z])=>-x*sin(a)+z*cos(a))
     let w=max(...u)-min(...u),d=max(...v)-min(...v)
     if(w*d>=best)continue
     best=w*d
     const X=(min(...u)+max(...u))/2,Z=(min(...v)+max(...v))/2
     const east=X*cos(a)-Z*sin(a),north=-X*sin(a)-Z*cos(a)
     if(d>w){[w,d]=[d,w];a+=PI/2}
     a=Math.atan2(sin(2*a),cos(2*a))/2
     frame={x:east,north,w,d,a}
   }
   // Inari's footprint includes its eaves reaching over the southwest slope.
   if(name==='稲荷櫓'){frame.north+=.92;frame.x+=.45}
   const modern=frame.north<170&&(name==='町家'||name==='こうふ亀屋座')
   return {...frame,corners,name,type,modern,id,h:ground(frame).y}
 }).sort((a,b)=>Number(b.modern)-Number(a.modern))
 // The recess in the middle of the platform is lower than the edges.
 // The long side faces west, above the original approach to the anagura.
 Object.assign(keep,{w:18,d:14,a:80*PI/180})
 buildings.push(keep)
 for(const o of buildings)o.mesh=build(o)
 return buildings

 function build(o){
   const {x,north,h,a,w,d,name}=o,mesh=[]
   const ca=cos(a),sa=sin(a)
   // In the Canvas fallback the terrain has no depth buffer. Stop the
   // buried wall skirts at the local ground plane instead.
   const pos=([u,y,v])=>{
     const X=x+u*ca-v*sa,Z=-north+u*sa+v*ca
     if(software&&y<0){
       const contact=o===keep?ground({x:X,north:-Z}).y-h-.02:-.09
       y=max(contact,y)
     }
     return [X,h+y,Z]
   }
   const tri=(A,B,C,color)=>mesh.push([pos(A),pos(B),pos(C),color])
   const quad=(A,B,C,D,col)=>{tri(A,B,C,col);tri(A,C,D,col)}
   const wood=['72523d','503b30','956b49'],ink=['45332b','352926','5f4734']
   const plaster=['fff4d9','ded5bf','fff8e8'],pine=['b6804b','805234','d5a866']
   const trim=['47637b','2b455c','66849c'],slate=['536e88','364e66','6d89a2','293e51']
   const gold=['e3a738','b57321','ffda64']
   // A box has 4 walls and a cap. The closed base is used only for overhangs.
   function box(u,y,v,W,H,D,pal,closed=false){
     const X=W/2,Z=D/2,ring=k=>[[u-X,k,v-Z],[u+X,k,v-Z],[u+X,k,v+Z],[u-X,k,v+Z]]
     const b=ring(y),t=ring(y+H)
     for(let i=0;i<4;i++){
       const j=(i+1)%4
       quad(b[i],b[j],t[j],t[i],pal[i%2])
     }
     quad(...t,pal[2]);if(closed)quad(...b,pal[1])
   }
   // Face indices 0/2 look across the eaves, 1/3 look out of the gable ends.
   const side=(i,u,y,v)=>i===0?[u,y,v]:i===1?[v,y,-u]:i===2?[-u,y,-v]:[-v,y,u]
   function panel(i,u,y,v,W,H,col){
     quad(side(i,u-W/2,y,v),side(i,u+W/2,y,v),side(i,u+W/2,y+H,v),side(i,u-W/2,y+H,v),col)
   }
   function windows(W,D,y,H,n,slots=3,col='352d2a',gap=.47){
     for(let i=0;i<4;i++){
       const length=i%2?D:W,v=(i%2?W:D)/2+.045
       const count=i%2?max(1,n-1):n
       const step=min(gap,length/(count*slots*1.6))
       for(let j=0;j<count;j++)for(let k=0;k<slots;k++){
         const u=(j+.5-count/2)*length/count+(k+.5-slots/2)*step
         panel(i,u,y,v,step*.59,H,col)
       }
     }
   }
   // The folded slopes share both endpoints at every corner. An irimoya
   // terminates the hip below the ridge, leaving two white triangular ends.
   function roof(y,W,D,rise,ridge,lift=.35,pal=slate,thick=.19,irimoya=false){
     const A=W/2,B=D/2,R=ridge/2,full=ridge===W
     const J=irimoya?R:A*.53+R*.47,K=irimoya?B*.60:B*.53
     const H=rise*(irimoya?.29:.39)
     for(let i=0;i<4;i++){
       const end=i%2,aw=end?B:A,ad=end?A:B
       const col=pal[end]
       const pt=(u,v,t)=>side(i,u,y+t,v)
       const count=lift?4:1
       function strip(j){
         const u=j*2/count-1,up=lift*u**4
         return [pt(aw*u,ad,up),pt(aw*u,ad,up-thick),
           pt((end?K:J)*u,end?J:K,H+up*(irimoya?0:.22)),pt(end?0:R*u,end?R:0,rise)]
       }
       let [e,g,s,r]=strip(0)
       for(let j=1;j<=count;j++){
         const [E,G,S,T]=strip(j)
         if(!(end&&full))quad(g,G,E,e,pal[3])
         if(!end||!full){
           quad(e,E,S,s,col)
           if(end){
             if(!irimoya)tri(s,S,r,col)
           }else quad(s,S,T,r,i===0?pal[2]:col)
         }
         tri(g,G,[0,y-thick-.02,0],'584332')
         e=E;g=G;s=S;r=T
       }
       if(end&&(irimoya||full)){
         const L=full?B:K,V=full?A:R,t=full?0:H
         const outside=(u,h)=>pt(u,V+.13,h)
         const face=full?'644c3c':'f8eace'
         if(!full)tri(pt(-L,V,t),pt(L,V,t),pt(0,V,rise),face)
         if(!full)for(let j=-1;j<=1;j++)panel(i,j*.38,y+H+.11,V+.03,.17,(rise-H)*.35,'604936')
         for(const sign of [-1,1]){
           const k=L*sign,mid=K*sign
           const edge=(u,b,v,f)=>{
             quad(pt(u,V,b),pt(v,V,f),outside(v,f),outside(u,b),pal[0])
             quad(outside(u,b),outside(v,f),outside(v,f-thick),outside(u,b-thick),pal[3])
           }
           if(full){
             // Match the folded roof edge instead of cutting across it.
             const j=H+lift*.22
             tri(pt(0,V,-thick),pt(k,V,lift),pt(mid,V,j),face)
             tri(pt(0,V,-thick),pt(mid,V,j),pt(0,V,rise),face)
             tri(pt(0,V,-thick),pt(k,V,-thick),pt(k,V,lift),face)
             edge(k,lift,mid,j);edge(mid,j,0,rise)
           }else{
             edge(k,t,0,rise)
           }
         }
       }
     }
     if(ridge>0)box(0,y+rise-.06,0,ridge+.36,.25,.31,trim,true)
   }
   // Raised triangular dormer, with a white tympanum and a folded blue bargeboard.
   function gable(i,y,width,depth,rise,face='fff2d6',slots=true){
     const p=(u,t,v=0)=>side(i,u,y+t,depth+v)
     const L=width/2
     tri(p(-L,0),p(L,0),p(0,rise),face)
     for(const sign of [-1,1]){
       const k=sign*(L+.32)
       quad(p(k,-.03,.2),p(0,rise+.26,.2),p(0,rise+.26,-L*.96),p(k,-.03,-L*.96),sign<0?'425c76':'577790')
       quad(p(k,-.03,.2),p(0,rise+.26,.2),p(0,rise+.07,.2),p(k,-.22,.2),'253b52')
       quad(p(sign*L,0,.055),p(0,rise,.055),p(0,rise-.17,.055),p(sign*L,-.17,.055),'765338')
     }
     if(slots)for(let j=-1;j<=1;j++)panel(i,j*width*.068,y+.12,depth+.03,width*.035,rise*.4,'3a3028')
   }
   function skirt(W,D,y,H,pal=wood){
     box(0,y,0,W+.05,H,D+.05,pal)
     box(0,y+H-.07,0,W+.13,.11,D+.13,ink)
   }
   function eave(W,D,y){
     box(0,y-.26,0,W+.1,.25,D+.1,wood)
     box(0,y-.12,0,W+.34,.12,D+.34,ink,true)
   }
   function canopy(i,y,w,v,out){
     const p=(u,z)=>side(i,u,y-.31*z,v+z*out)
     quad(p(-w/2,0),p(w/2,0),p(w/2,1),p(-w/2,1),i%2?'435e73':'657f94')
     panel(i,0,y-.44,v+out,w,.14,'3a4146')
   }
   function shachi(s,y,u){
     // Faceted silhouette of a raised tail, facing outwards.
     const edge=[[.58,.08],[.48,.44],[.13,.6],[-.03,1.02],[.08,1.39],[-.43,1.26],[-.55,.87],[-.42,.33],[-.27,.04]]
     const p=([x,t],v)=>[s*(u+x),y+t,v]
     for(let i=0;i<edge.length;i++){
       const k=(i+1)%edge.length,A=edge[i],B=edge[k]
       quad(p(A,-.14),p(A,.14),p(B,.14),p(B,-.14),gold[i%3])
       for(const v of [-.14,.14])tri(p(A,v),p(B,v),p([-.21,.48],v*1.8),i%3===0?gold[2]:gold[0])
     }
     box(s*u,y-.04,0,1.14,.19,.49,gold,true)
   }
   function tenshu(){
     // A three-tier hypothesis for the illustrated layer only.
     box(0,-.35,0,w,6.15,d,plaster)
     skirt(w,d,-.46,2.56,wood)
     // West access drops into the anagura. The rest of the timber apron
     // sits on top of the surveyed platform, not down in the stone walls.
     box(-2.25,-3.9,6.61,4.4,4.09,.76,ink)
     panel(0,-2.25,-3.45,7.01,3.27,3.39,'362b25')
     for(const u of [-3.87,-2.25,-.63])panel(0,u,-3.55,7.035,.14,3.57,'846044')
     for(let i=0;i<4;i++){
       const L=i%2?d:w,V=(i%2?w:d)/2
       const divisions=i%2?9:12
       for(let j=0;j<=divisions;j++)
         panel(i,(L-.17)*(j/divisions-.5),-.48,V+.062,.105,2.51,'423025')
       panel(i,0,.08,V+.072,L,.15,'392f29')
       panel(i,0,5.01,V+.061,L,.24,'e9d8bb')
     }
     for(const i of [0,2]){
       panel(i,0,-.36,d/2+.09,3.15,3.06,'513727')
       for(const j of [-1,0,1])panel(i,j*1.55,-.39,d/2+.12,.14,3.08,'281f1c')
       panel(i,0,2.47,d/2+.14,3.42,.22,'31261f')
       for(const j of [-1,1])panel(i,j*.23,1.06,d/2+.14,.12,.19,'deac48')
       canopy(i,2.97,4.4,d/2+.08,1.35)
     }
     for(let i=0;i<4;i++)for(const s of [-1,1]){
       const W=i%2?d:w,v=(i%2?w:d)/2
       for(let j=0;j<3;j++)panel(i,s*(W*.296+.58*(j-1)),2.96,v+.025,.34,1.42,'372c25')
       panel(i,s*(W/2-.16),-.49,v+.049,.26,6.07,'654733')
     }
     eave(w,d,5.8);roof(5.65,21.6,17.8,4.75,7.3,.83,slate,.32)
     for(const i of [0,2])gable(i,6.04,8.6,8.23,3.48)
     box(0,6.42,0,12.7,5.28,9.8,plaster)
     skirt(12.7,9.8,6.51,2.14)
     windows(12.7,9.8,9.14,1.32,3)
     eave(12.7,9.8,11.7);roof(11.56,16.3,13.35,3.22,4.32,.67,slate,.28)
     for(const i of [1,3])gable(i,11.98,5.4,7.39,1.81,'ead9ba',false)
     box(0,12.63,0,7.6,4.57,6.35,plaster)
     box(0,13.57,0,9.94,.52,8.57,wood,true)
     box(0,13.94,0,10.04,.16,8.67,ink,true)
     for(let i=0;i<4;i++){
       const W=i%2?8.46:9.85,v=(i%2?9.85:8.46)/2
       if(!(i%2))for(const y of [14.35,14.94])box(0,y,i===0?v:-v,W,.12,.14,ink,true)
       if(i%2)for(const y of [14.35,14.94])box(i===1?v:-v,y,0,.14,.12,W,ink,true)
       for(let j=0;j<=6;j++){
         const [u,y,z]=side(i,W*(j/6-.5),14.08,v)
         box(u,y,z,.145,1.08,.145,wood)
       }
       const L=i%2?6.35:7.6,V=(i%2?7.6:6.35)/2
       for(let j=-1;j<=1;j++){
         panel(i,j*L*.29,14.48,V+.03,.86,1.63,'3f332c')
         panel(i,j*L*.29,14.48,V+.04,.073,1.66,'ac8453')
       }
       for(const sign of [-1,1])panel(i,sign*(L/2-.11),14.08,V+.03,.22,3,'715039')
     }
     eave(7.6,6.35,17.2);roof(17,11.22,9.76,3.5,7.9,.77,slate,.29,true)
     for(const s of [-1,1])shachi(s,20.7,3.82)
   }
   function gate(){
     const upper=name==='山手渡櫓門'||name==='鉄門'
     const iron=name==='鉄門',shift=iron?-1.57:0
     const gap=iron?4.6:upper?4.25:min(3.52,w*.58)
     const y=upper?4.2:3.1,depth=upper?d*.86:min(d*.86,2.45)
     const frame=upper?ink:wood
     for(const s of [-1,1]){
       const edge=shift+s*(gap/2+.2),span=w/2-abs(edge)
       if(upper)box((edge+s*w/2)/2,-2.5,0,span,y+2.5,depth,wood)
       else box((edge+s*w/2)/2,-2,0,span,y+1,.46,wood)
       for(const q of [-1,1]){
         box(edge,-2,q*depth/2,.42,y+2,.42,frame)
         if(upper)box(s*(w/2-.22),-2,q*depth/2,.4,y+2,.42,frame)
         box(0,y-.49,q*depth/2,w+.6,.34,.37,frame,true)
       }
       box(edge,-1,0,.17,y+1,depth,ink)
     }
     box(0,y-.18,0,w+.3,.28,depth+.12,frame,true)
     if(upper){
       const H=iron?2.99:3.72
       box(0,y,0,w,H,d,plaster,true)
       skirt(w,d,y,.38)
       windows(w,d,y+1,1.14,3)
       for(const i of [0,2])canopy(i,y+.33,w+.68,d/2,.85)
       eave(w,d,y+H)
       roof(y+H-.04,w+2.2,d+2.38,iron?2.28:2.85,w-d*.61,.5)
     }else{
       const W=w+1.36,D=max(depth+.88,d+.61)
       roof(y+.14,W,D,min(1.62,D*.38),W,.32)
     }
   }
   function inari(){
     const W=w*.84,D=d*.80
     box(0,-4.7,0,W,9.7,D,plaster)
     skirt(W,D,-4.75,5.24,wood)
     windows(W,D,2.26,1.16,3)
     eave(W,D,4.92);roof(4.86,W+2.37,D+2.37,3,W*.42,.43)
     const U=W*.68,V=D*.61
     box(0,5.29,0,U,3.38,V,plaster)
     windows(U,V,6.86,1.06,2)
     eave(U,V,8.64);roof(8.6,U+2,V+2,2.26,U*.80,.44,slate,.21,true)
   }
   function machiya(){
     const hall=name==='こうふ亀屋座',store=name==='小さな蔵の美術館'
     const paint=[['f6e5c7','d7bea1','fff2d5'],['c4a17d','ae8363','e1c093'],plaster][o.id%3]
     const W=w-.24,D=hall?d*.84:d-.24,Y=hall?7.95:store?8.36:min(6.35,min(w,d)*1.3)+.22*(o.id%3)
     const fac=hall?ink:paint
     box(0,-1.21,0,W,Y+1.21,D,fac)
     const first=Y*.53
     skirt(W,D,-1.24,first+1.24,hall?plaster:store?ink:wood)
     for(let i=0;i<4;i++){
       const L=i%2?D:W,Z=(i%2?W:D)/2
       if(L<3.4)continue
       const count=max(1,Math.floor(L/3.7))
       for(let k=0;k<count;k++){
         const u=L*((k+.5)/count-.5)
         panel(i,u,.22,Z+.046,L/count*.73,first-.62,hall?'49322a':'392c26')
         if(!hall){
           for(let q=-1;q<=1;q++)panel(i,u+q*L/count*.194,.22,Z+.079,.14,first-.62,'b89163')
         }
       }
       canopy(i,first+.15,L,Z+.08,hall?1.03:.53)
     }
     windows(W,D,first+.66,max(.32,Y-first-1.36),max(1,Math.floor(W/3.42)),store?2:3,hall?'dcb177':'41332a')
     eave(W,D,Y)
     const H=min(3.5,D*.285),R=W+.78
     const tiles=hall?slate:[slate,['596a74','415263','73838d','37424e'],['435769','384653','566d7e','2a3847']][o.id%3]
     roof(Y,R,D+1.07,H,R,hall?.3:0,tiles)
     if(hall){
       // Ochre theatre sign on the west gable.
       const i=3
       panel(i,0,first+.19,W/2+.56,6.55,3.79,'995324')
       panel(i,0,first+.38,W/2+.61,6.23,3.39,'edae59')
       for(let j=-2;j<=2;j++)panel(i,j*.93,first+1.33,W/2+.64,.44,1.56,'704127')
     }
   }
   function bell(){
     for(let j=0;j<4;j++){
       const W=5.17-j*.36,Y=j*2.68
       box(0,j?Y:-1,0,W,j?2.7:3.7,W,['9f5c3d','763f2e','a87550'])
       box(0,Y+2.48,0,W+.22,.21,W+.22,ink,true)
       if(j===3)windows(W,W,Y+.39,1.96,1,1,'352a26',1.04)
     }
     for(const s of [-1,1])for(const t of [-1,1])box(1.43*s,10.7,1.43*t,.29,2.54,.29,wood)
     box(0,11.47,0,1.22,1.65,1.22,trim,true)
     box(0,13.1,0,3.86,.21,3.86,ink,true)
     roof(13.24,5.05,5.05,1.86,.22,.22)
   }
   function modernBlock(){
     // Keep the actual concave footprints of larger civic buildings. Triangulate
     // the roof by clipping ears instead of fanning across recessed corners.
     const P=o.corners.map(([X,Z])=>[(X-x)*ca+(Z+north)*sa,-(X-x)*sa+(Z+north)*ca])
     const Y=name==='城のホテル'?14.2:name==='ヨドバシカメラ'?10.6:name==='北別館'?9.4:6.4
     const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
     if(P.reduce((sum,p,j)=>sum+cross([0,0],p,P[(j+1)%P.length]),0)<0)P.reverse()
     const at=([u,v],k=Y)=>[u,k,v]
     for(let j=0;j<P.length;j++){
       const A=P[j],B=P[(j+1)%P.length],dx=B[0]-A[0],dz=B[1]-A[1],length=hypot(dx,dz)
       const band=(b,t,color)=>quad(at(A,b),at(B,b),at(B,t),at(A,t),color)
       let y=-2.4
       const front=abs(dx)>abs(dz)
       for(let k=2;k<Y-1&&length>2.5;k+=3.2){
         band(y,k,front?'e6d7be':'c9bda9')
         band(k,k+1.04,front?'92a2a3':'758d98');y=k+1.04
       }
       band(y,Y-.27,front?'e6d7be':'c9bda9')
       band(Y-.27,Y,'9b9785')
     }
     while(P.length>2){
       const i=P.findIndex((b,j)=>{
         const a=P[(j+P.length-1)%P.length],c=P[(j+1)%P.length]
         return cross(a,b,c)>=0&&!P.some(q=>q!==a&&q!==b&&q!==c&&cross(a,b,q)>0&&cross(b,c,q)>0&&cross(c,a,q)>0)
       })
       if(i<0)break
       tri(at(P[(i+P.length-1)%P.length]),at(P[i]),at(P[(i+1)%P.length]),'c5baa4')
       P.splice(i,1)
     }
   }
   function house(){
     const shrine=name==='庄城稲荷大明神',hall=name==='武徳殿'||name==='恩賜林記念館'
     if(!hall&&(w>29||o.corners.length>5||name==='八光地産ビル'))return modernBlock()
     const W=w*.96,D=d*.96
     const Y=hall?6.36:shrine?2.9:min(4.64+o.id%3*.47,d*1.27)
     const plain=['f3e6cf','cec1a9','ece3cc']
     box(0,-1.8,0,W,Y+1.8,D,shrine?['b14a2f','833f2a','df954a']:plain)
     if(d<1.55)return
     skirt(W,D,-1.86,2.78,hall||shrine?wood:['aa8b67','93775e','b99778'])
     windows(W,D,Y*.46,Y*.28,max(1,Math.floor(W/4.7)),hall?3:2,'615046',.61)
     const R=min(hall?4.62:3.5,D*.31)
     const pal=hall||shrine?slate:[['8c9591','707a7a','a0aaa5','6c7371'],['b19479','997456','c5a48a','85684f'],['778796','5c6d7a','8e9eac','526574']][o.id%3]
     roof(Y,W+.85,D+.91,R,max(.2,W-D*.56),hall?.5:shrine?.37:0,pal)
     if(hall)for(const i of [0,2])gable(i,Y+.27,7.65,D/2+.1,2.75)
     if(shrine)canopy(0,2.46,3.5,D/2,1.6)
   }
   if(o===keep)tenshu()
   else if(name==='謝恩碑')box(0,-4,0,w,27,d,['cfc8b7','8a837b','dfd4bc'])
   else if(name==='稲荷櫓')inari()
   else if(name.includes('門'))gate()
   else if(name==='時の鐘')bell()
   else if(o.type==='special')machiya()
   else house()
   return mesh
 }
}
