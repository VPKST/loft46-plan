import type { Config, Niche } from './types';
import { layouts } from './layouts';
import { readPreset } from './description';
import { shots } from './shots';
import { pieceById } from './pieces';
import { cameraParam, readCamera } from './cameraLink';

export const initialConfig = ():Config => ({layout:layouts[0].id,angle:'window-wide',mode:'photo',evening:false,extended:false,changes:{}});
export function readSelection(q:URLSearchParams):Config{
  const id=q.get('layout'),v=q.get('angle'),m=q.get('mode');
  const preset=readPreset(q.get('preset'));
  const c=preset&&(!id||id===preset.layout)?preset:initialConfig();
  if(layouts.some(l=>l.id===id)) c.layout=id!;
  if(shots.some(s=>s.id===v)) c.angle=v!;
  if(m==='photo'||m==='3d'||m==='plan')c.mode=m;
  if(c.mode==='3d')c.camera=readCamera(q.get('cam'));
  if(c.mode==='plan' && q.get('guests')==='2')c.entryGuests=true;
  c.evening=q.get('light')==='evening';c.extended=q.get('open')==='1';c.shaded=q.get('shade')==='1';
  const trees=q.get('trees');
  if(trees==='crowns'||trees==='plain')c.trees=trees;
  c.heatGuards=q.get('heat')==='guards';
  c.nicheGrille=q.get('grille')!=='open';
  const niche=q.get('corner');
  if(niche && ['lounge','buffet','portrait','work'].includes(niche))c.niche=niche as Niche;
  for(const [key,val] of q) if(key.startsWith('p.') && key!=='p.kitchen-stand' && /^[a-z0-9-]{1,35}$/.test(key.slice(2)) && (Object.hasOwn(pieceById,val)||val==='none')) c.changes[key.slice(2)]=val;
  return c;
}
export function selectionParams(c:Config){
  const q=new URLSearchParams({layout:c.layout,angle:c.angle,mode:c.mode});
  if(c.evening)q.set('light','evening');if(c.extended)q.set('open','1');if(c.shaded)q.set('shade','1');
  if(c.niche)q.set('corner',c.niche);
  if(c.trees&&c.trees!=='full')q.set('trees',c.trees);
  if(c.heatGuards)q.set('heat','guards');
  if(c.nicheGrille===false)q.set('grille','open');
  if(c.mode==='plan' && c.entryGuests)q.set('guests','2');
  const camera=c.mode==='3d'&&c.camera?cameraParam(c.camera):undefined;
  if(camera)q.set('cam',camera);
  Object.keys(c.changes).sort().forEach(k=>q.set('p.'+k,c.changes[k]));return q;
}
