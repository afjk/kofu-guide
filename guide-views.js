window.guideView=({index:i,pair,section,card,opening,view})=>{
 if(section&&pair)return {pair,first:{section:true,comparePins:true}}
 if(pair)return {pair,first:'above'}
 if(window.guideLang==='en'&&view&&points[i])return {first:view}
 if(!points[i]||(!opening&&!['look','why','detail'].includes(card)))return
 const span=[138,175,100,122,164,150,120,135,140,160,125,206,131,167,180,122,154,182][i]
 const yaw=[-1.22,-.81,.13,.21,-.42,.55,-.3,.8,.6,.99,-.1,-.32,-1,.03,.23,.12,-.43,-.24][i]
 const first={span,yaw,tilt:card==='look'?.54:.78}
 if(!opening)return {first}
 // Use the card's second sentence as the camera cue in English.
 // A spoken GPS preface must not advance the camera early.
 const cue=window.guideLang==='en'&&points[i].intro.split(/[.!?]\s+(?=[A-Z0-9“])/)[1]
 const when=cue?{test:text=>text.includes(cue)}:/石垣|見え|見渡|眺め|見上|並ん|町家|石段|近づ|木の門|水面|城下町/
 return {first:{...first,span:span*1.4,tilt:1.05},when,next:first}
}
