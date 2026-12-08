export interface StudioCamera {
  kind:'matched'|'orbit'|'walk';
  section:boolean;
  eye:[number,number,number];
  target:[number,number,number];
  fov:number;
}

const kinds={m:'matched',o:'orbit',w:'walk'} as const;

/** A share URL contains only the eye, point of interest, and lens of the user's chosen view. */
export function readCamera(value:string|null):StudioCamera|undefined {
  if(!value||value.length>145)return;
  const [kind,cut,...raw]=value.split(',');
  if(!Object.hasOwn(kinds,kind)||!['0','1'].includes(cut)||raw.length!==7)return;
  if(raw.some(s=>!/^[-]?\d{1,5}(?:\.\d{1,3})?$/.test(s)))return;
  const [x,y,z,tx,ty,tz,fov]=raw.map(Number);
  if(raw.slice(0,6).some(s=>Math.abs(Number(s))>30000)||fov<15||fov>135||Math.hypot(tx-x,ty-y,tz-z)<1)return;
  return {kind:kinds[kind as keyof typeof kinds],section:cut==='1',eye:[x,y,z],target:[tx,ty,tz],fov};
}

export function cameraParam(view:StudioCamera):string|undefined {
  const kind=view.kind==='matched'?'m':view.kind==='orbit'?'o':'w';
  const rounded=[...view.eye,...view.target,view.fov].map(v=>Math.round(v*100)/100);
  const value=[kind,view.section?1:0,...rounded].join(',');
  return readCamera(value)?value:undefined;
}
