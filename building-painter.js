// No-WebGL fallback. Keep one scratch canvas and resolve surface depth
// within a building before compositing it with the other map symbols.
function makeBuildingPainter(){
 const tile=document.createElement('canvas'),raster=tile.getContext('2d')
 const {min,max,floor,ceil}=Math
 let image,depth,coords=new Float64Array(0)
 return function(ctx,mesh,project,view,W,H,fast){
  const st=Math.sin(view.tilt),ct=Math.cos(view.tilt)
  const dx=Math.sin(view.yaw)*ct,dz=Math.cos(view.yaw)*ct
  let x0=W,x1=0,y0=H,y1=0,k=0
  if(coords.length<mesh.length*9)coords=new Float64Array(mesh.length*9)
  for(const face of mesh)for(let j=0;j<3;j++){
   const p=face[j],[x,y]=project(p[0],p[1],p[2])
   coords[k++]=x;coords[k++]=y;coords[k++]=dx*p[0]+st*p[1]+dz*p[2]
   x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y)
  }
  const left=max(0,floor(x0)),top=max(0,floor(y0))
  const dw=min(W,ceil(x1))-left,dh=min(H,ceil(y1))-top
  if(dw<=0||dh<=0)return
  const scale=min(fast?1:2,(fast?512:960)/max(dw,dh))
  const w=ceil(dw*scale),h=ceil(dh*scale),sx=w/dw,sy=h/dh
  // Round up allocations and update just the used rectangle on subsequent draws.
  if(!image||w>=tile.width||h>=tile.height){
   tile.width=max(tile.width,ceil((w+1)/64)*64)
   tile.height=max(tile.height,ceil((h+1)/64)*64)
   image=raster.createImageData(tile.width,tile.height)
   depth=new Float32Array(tile.width*tile.height)
  }
  const stride=tile.width,rgba=image.data
  for(let y=0;y<=h;y++){
   rgba.fill(0,y*stride*4,(y*stride+w+1)*4)
   depth.fill(-Infinity,y*stride,y*stride+w)
  }
  for(let i=0;i<mesh.length;i++){
   const m=i*9
   const ax=(coords[m]-left)*sx,ay=(coords[m+1]-top)*sy,az=coords[m+2]
   const bx=(coords[m+3]-left)*sx,by=(coords[m+4]-top)*sy
   const cx=(coords[m+6]-left)*sx,cy=(coords[m+7]-top)*sy
   const l=max(0,floor(min(ax,bx,cx))),r=min(w,ceil(max(ax,bx,cx)))
   const t=max(0,floor(min(ay,by,cy))),b=min(h,ceil(max(ay,by,cy)))
   const det=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay)
   if(l>=r||t>=b||Math.abs(det)<1e-7)continue
   const ux=(cy-ay)/det,uy=(ax-cx)/det,vx=(ay-by)/det,vy=(bx-ax)/det
   const uz=coords[m+5]-az,vz=coords[m+8]-az
   const color=parseInt(mesh[i][3],16)
   for(let y=t;y<b;y++){
    let u=ux*(l+.5-ax)+uy*(y+.5-ay),v=vx*(l+.5-ax)+vy*(y+.5-ay)
    for(let x=l,j=y*stride+l;x<r;x++,j++,u+=ux,v+=vx){
     if(u< -1e-7||v< -1e-7||u+v>1.0000001)continue
     const z=az+u*uz+v*vz
     if(z<=depth[j])continue
     depth[j]=z
     const p=j*4
     rgba[p]=color>>16;rgba[p+1]=(color>>8)&255;rgba[p+2]=color&255;rgba[p+3]=255
    }
   }
  }
  raster.putImageData(image,0,0,0,0,w+1,h+1)
  ctx.drawImage(tile,0,0,w,h,left,top,dw,dh)
 }
}
