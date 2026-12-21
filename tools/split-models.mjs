// Kofu is deployed as a static directory. Both pieces are served unchanged.
// To regenerate, run prepare-vincent.mjs and prepare-en-asr.mjs first.
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
for(const [file,hash] of [
 ['vincent/model.onnx','3a63a18b3f5cb1dbd99d7f53cb60fdb995e23a21e98d21f9f32d378668dab98e'],
 ['en-asr/decoder_model_merged_quantized.onnx','eed87831c3a6103534aae7d47a5d485025c659a1323901513961c39fe8a1a367']
]){
 const asset=new URL('../dist/'+file,import.meta.url)
 const bytes=await readFile(asset)
 if(createHash('sha256').update(bytes).digest('hex')!==hash)throw Error('Unexpected model '+file)
 const mid=Math.ceil(bytes.length/2)
 await writeFile(new URL(asset+'.part0'),bytes.subarray(0,mid))
 await writeFile(new URL(asset+'.part1'),bytes.subarray(mid))
}
