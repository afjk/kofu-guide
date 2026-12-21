// Fetch both pieces in parallel inside the worker, in their original order.
export async function readAsset(file,base,split=false){
  const chunks=await Promise.all((split?[file+'.part0',file+'.part1']:[file]).map(async path=>{
    const response=await fetch(new URL(path,base),{mode:'same-origin'})
    if(!response.ok)throw Error('Missing local model data')
    return new Uint8Array(await response.arrayBuffer())
  }))
  if(!split)return chunks[0]
  const bytes=new Uint8Array(chunks[0].length+chunks[1].length)
  bytes.set(chunks[0])
  bytes.set(chunks[1],chunks[0].length)
  return bytes
}
