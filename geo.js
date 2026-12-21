// Local equirectangular grid in metres. The ground and textures share this projection.
window.GyoenGeo=(()=>{
 const toLocal=(lon,lat)=>[lon,lat].every(Number.isFinite)?[340+(lon-138.57105)*90540,320+(lat-35.66535)*110950]:null
 const toGPS=(x,north)=>[x,north].every(Number.isFinite)?[138.57105+(x-340)/90540,35.66535+(north-320)/110950]:null
 function isOffSite(lon,lat,accuracy){
  const p=toLocal(lon,lat)
  if(!p||!Number.isFinite(accuracy)||accuracy<0)return false
  const x=p[0],y=640-p[1]
  let inside=false,nearest=Infinity
  for(let i=1;i<landscape.border.length;i++){
   const [a,b]=landscape.border[i-1],[c,d]=landscape.border[i]
   if((b>y)!=(d>y)&&x<a+(c-a)*(y-b)/(d-b))inside=!inside
   const t=Math.min(1,Math.max(0,((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2||1)))
   nearest=Math.min(nearest,Math.hypot(x-a-(c-a)*t,y-b-(d-b)*t))
  }
  return !inside&&nearest>accuracy+6
 }
 return {toLocal,toGPS,isOffSite}
})()
