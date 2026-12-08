/** Attach small sRGB material maps to the binary GLB. The exported room needs no external textures. */
import { deflateSync } from 'node:zlib';

const patterns=new Map();
const crcTable=Uint32Array.from({length:256},(_,byte)=>{
  let crc=byte;
  for(let bit=0;bit<8;bit++)crc=crc&1?0xedb88320^(crc>>>1):crc>>>1;
  return crc>>>0;
});
function chunk(type,data){
  const name=Buffer.from(type),out=Buffer.alloc(data.length+12);
  out.writeUInt32BE(data.length,0);name.copy(out,4);data.copy(out,8);
  let crc=0xffffffff;
  for(const byte of out.subarray(4,-4))crc=crcTable[(crc^byte)&255]^(crc>>>8);
  out.writeUInt32BE((crc^0xffffffff)>>>0,out.length-4);return out;
}
function pattern(name){
  if(patterns.has(name))return patterns.get(name);
  const wood=name==='wood',size=wood?256:128,raw=Buffer.alloc(size*(size+1));
  let seed=8129;
  for(let row=0;row<size;row++)for(let col=0;col<size;col++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const x=col/size*Math.PI*2,y=row/size*Math.PI*2,noise=seed/0xffffffff-.5;
    let value;
    if(wood){
      const warp=1.6*Math.sin(x+.70*Math.sin(y*2))+.65*Math.sin(2*x-y)+.29*Math.sin(x*5+.42*Math.cos(y));
      const ribbon=y*12+warp,rings=Math.cos(ribbon),fine=Math.sin(y*67+warp*3.4);
      value=245+3.1*Math.sin(y*2+.55*Math.sin(x))-7.5*Math.pow((rings+1)/2,4)-4.5*Math.pow((fine+1)/2,6)+noise*5;
    }else if(name==='square-weave'){
      const u=col*3%32,v=row*3%32;
      const border=(u<3||v<3||u>28||v>28);
      const inner=(u>=7&&u<=24&&v>=7&&v<=24)&&(u<=9||v<=9||u>=22||v>=22);
      const corner=(u>=14&&u<=17&&v>=7&&v<=17)||(u>=14&&u<=24&&v>=15&&v<=17);
      value=(border?205:inner||corner?217:246)+Math.cos(x*46+y*18)*2+noise*5;
    }else{
      const warp=Math.cos(x*32+.34*Math.sin(y*9)),weft=Math.cos(y*28+.36*Math.sin(x*5));
      value=240+4.4*warp+4.2*weft+3.4*Math.cos(x*16+y*14)*warp*weft+noise*5;
    }
    raw[row*(size+1)+col+1]=Math.min(255,Math.max(0,Math.round(value)));
  }
  const header=Buffer.alloc(13);header.writeUInt32BE(size,0);header.writeUInt32BE(size,4);header[8]=8;
  const bytes=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]);
  patterns.set(name,bytes);return bytes;
}
export function finishFor(piece,color,metallic){
  if(metallic)return null;
  const c=color.toLowerCase(),tone=piece.tone.toLowerCase(),frame=(piece.frame??'#b39a73').toLowerCase();
  if(piece.form==='walnut-cupboard' && c===frame)return 'wood';
  if(['ash-closed','ash-inside','maple-double','albert-four','albert-three'].includes(piece.form)&&c===tone)return 'wood';
  if(c===tone){
    if(piece.form==='vanity')return 'wood';
    if(['buttoned-vinyl','split-bucket'].includes(piece.form))return null;
    if(piece.form==='favour-square')return 'square-weave';
    if(['table','desk','side','tray','napkins'].includes(piece.kind)||piece.form==='bench-birch'||piece.form==='oak')return 'wood';
    if(['sofa','armchair','cushion','skirt','mat','floorlamp'].includes(piece.kind)||
      piece.kind==='chair'&&['upholstered','arms','sled','twin-oval'].includes(piece.form)||
      piece.kind==='blind'&&['roller','fabric'].includes(piece.form)||
      piece.kind==='stool'&&['round','box'].includes(piece.form))return 'woven';
  }
  if(c===frame){
    if(piece.form==='favour-square')return 'woven';
    const value=parseInt(c.slice(1),16),r=value>>16,g=(value>>8)&255,b=value&255;
    if(r>g+8&&g>b+11&&!['screen','lamp','blind','plant'].includes(piece.kind))return 'wood';
  }
  return null;
}
const pad4=n=>(4-n%4)%4;
export function embedFinishes(glb){
  const jlen=glb.readUInt32LE(12),doc=JSON.parse(glb.subarray(20,20+jlen)),bin=glb.subarray(28+jlen);
  const mats=doc.materials.filter(m=>['wood','woven','square-weave'].includes(m.name));
  if(!mats.length)return glb;
  const segments=[bin],byFinish=new Map();let total=bin.length;
  doc.images??=[];doc.textures??=[];doc.samplers??=[];
  const sampler=doc.samplers.push({magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497})-1;
  for(const material of mats){
    if(!byFinish.has(material.name)){
      const data=pattern(material.name),padding=Buffer.alloc(pad4(total));
      segments.push(padding,data);total+=padding.length;
      const view=doc.bufferViews.push({buffer:0,byteOffset:total,byteLength:data.length})-1;
      total+=data.length;const source=doc.images.push({mimeType:'image/png',bufferView:view})-1;
      byFinish.set(material.name,doc.textures.push({sampler,source})-1);
    }
    material.pbrMetallicRoughness.baseColorTexture={index:byFinish.get(material.name)};
  }
  doc.buffers[0].byteLength=total;
  const body=Buffer.concat([...segments,Buffer.alloc(pad4(total))]),json=Buffer.from(JSON.stringify(doc)),jpad=Buffer.alloc(pad4(json.length),32);
  const out=Buffer.alloc(28+json.length+jpad.length+body.length);out.write('glTF');out.writeUInt32LE(2,4);out.writeUInt32LE(out.length,8);
  out.writeUInt32LE(json.length+jpad.length,12);out.write('JSON',16);json.copy(out,20);jpad.copy(out,20+json.length);
  const next=20+json.length+jpad.length;out.writeUInt32LE(body.length,next);out.write('BIN\0',next+4);body.copy(out,next+8);
  return out;
}
