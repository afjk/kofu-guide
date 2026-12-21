// Draw illustrated landmarks in the terrain's framebuffer. All surfaces use
// the same orthographic projection and depth scale as the elevation mesh.
function solidRenderer(gl){
 const program=gl.createProgram()
 function shader(type,source){
  const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  gl.attachShader(program,s)
 }
 shader(gl.VERTEX_SHADER,`#version 300 es
 layout(location=0) in vec3 xyz;
 layout(location=1) in vec3 rgb;
 layout(location=2) in vec2 uv;
 uniform vec4 angle;
 uniform vec3 center;
 uniform vec2 scale;
 out vec3 color;
 out vec2 tex;
 void main(){
   vec3 a=xyz-center;
   float d=angle.x*a.x+angle.y*a.z;
   gl_Position=vec4(scale.x*(angle.y*a.x-angle.x*a.z),scale.y*(angle.w*a.y-angle.z*d)-.02,-(d*angle.w+a.y*angle.z)/1000.,1.);
   color=rgb;tex=uv;
 }`)
 shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec3 color;
 in vec2 tex;
 uniform sampler2D leaves;
 out vec4 pixel;
 void main(){
   if(tex.x<0.)pixel=vec4(color,1.);
   else {pixel=texture(leaves,tex);if(pixel.a<.45)discard;pixel.a=1.;}
 }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 const loc=n=>gl.getUniformLocation(program,n)
 const vao=gl.createVertexArray(),buffer=gl.createBuffer(),texture=gl.createTexture()
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
 for(const [i,count,offset] of [[0,3,0],[1,3,12],[2,2,24]]){
  gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,count,gl.FLOAT,false,32,offset)
 }
 gl.bindVertexArray(null)
 let last
 const colors={}
 return (objects,v,W,H,S,atlas,season,onlyTown)=>{
  const verts=[],sy=Math.sin(v.yaw),cy=Math.cos(v.yaw)
  function vertex(p,c,u=-1,t=-1){
   const rgb=colors[c]??=c.match(/../g).map(x=>parseInt(x,16)/255)
   verts.push(...p,...rgb,u,t)
  }
  function quad(a,b,c,d,col){for(const p of [a,b,c,a,c,d])vertex(p,col)}
  function post(x,y,z,r,h,c){
   const p=(w,k)=>[x+w*cy,y+k,z-w*sy]
   quad(p(-r,0),p(r,0),p(r,h),p(-r,h),c)
  }
  for(const o of objects){
   const {x,h,r,j,t}=o,z=-o.north
   if(onlyTown&&!o.modern)continue
   if(r){
    const bare=season===3&&t>=2
    post(x,h-.35,z,.098*r,(bare?2.44:1.95)*r+.35,'67503e')
    if(bare){
     for(let k=0;k<7;k++){
      const a=2.4*k+j,b=x+Math.cos(a)*r*.65,d=z+Math.sin(a)*r*.65
      quad([x,h+r,z],[x+.1*r,h+r,z],[b,h+r*2.2,d],[b,h+r*2.1,d],'74593f')
     }
    }else{
     const point=(u,w)=>{
      const right=(2*u-1)*r*1.08,up=(1-2*w)*r*1.18,away=up*Math.sin(v.tilt)
      vertex([x+right*cy-away*sy,h+r*1.55+up*Math.cos(v.tilt),z-right*sy-away*cy],'ffffff',(t+u)/8,(j+w)/4)
     }
     point(0,0);point(1,0);point(1,1);point(0,0);point(1,1);point(0,1)
    }
    continue
   }
   const stone=o.name==='謝恩碑',tower=o.name==='稲荷櫓',gate=o.name.includes('門')
   const high=stone?23:tower||o.name==='こうふ亀屋座'?8:gate?5.8:o.type==='plain'?3.6:5.1
   function floor(y,height,factor){
    const ring=(ratio,dy)=>o.p.map(([a,b])=>[x+(a-x)*factor*ratio,y+dy,z+(b-640-z)*factor*ratio])
    const bottom=ring(1,y===h?-4:0),top=ring(1,height),out=ring(1.12,height),ridge=ring(.54,height+2)
    const cap=stone?top:ridge
    for(let i=1;i<top.length;i++){
     const a=top[i-1],b=top[i],dx=b[0]-a[0],dz=b[2]-a[2]
     const shade=Math.abs(dx)<Math.abs(dz)
     quad(bottom[i-1],bottom[i],b,a,stone?shade?'8a837b':'cfc8b7':shade?'c8bba3':'fff1dc')
     if(!stone){
      const dark=gate||tower?'233d4c':o.type==='plain'?'957851':'444953'
      const light=gate||tower?'526974':o.type==='plain'?'b8a07b':'70737b'
      quad(out[i-1],out[i],ridge[i],ridge[i-1],shade?dark:light)
      quad(a,b,out[i],out[i-1],'574934')
      if(S>2&&o.type!=='plain'){
       const len=Math.hypot(dx,dz),n=Math.ceil(len/1.45)
       for(let k=0;k<n;k++)post(a[0]+dx*k/n+sy*.08,y-.3,a[2]+dz*k/n+cy*.08,.095,height+.3,'694d38')
      }
     }
     if(i>1)for(const q of [cap[0],cap[i-1],cap[i]])vertex(q,stone?'dfd4bc':'65615b')
    }
   }
   floor(h,high,1)
   if(tower)floor(h+high+1,4,.72)
  }
  gl.useProgram(program);gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STREAM_DRAW)
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,texture)
  if(last!==atlas){
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas)
   gl.generateMipmap(gl.TEXTURE_2D);last=atlas
  }
  gl.uniform1i(loc('leaves'),2)
  gl.uniform4f(loc('angle'),sy,cy,Math.sin(v.tilt),Math.cos(v.tilt))
  gl.uniform2f(loc('scale'),2*S/W,2*S/H);gl.uniform3f(loc('center'),v.x,v.h,v.z)
  gl.drawArrays(gl.TRIANGLES,0,verts.length/8);gl.bindVertexArray(null)
 }
}
