import { arrangement } from './zones';
import { clashes, measureRoute, type Shell } from './clearance';
import { pieces } from './pieces';
import type { Config, Layout, Niche, Placement } from './types';

export function itemOptions(slot:Placement) {
  if(slot.options)return slot.options;
  if(slot.key==='base')return ['base-birch','base-linen'];
  return pieces.filter(piece=>piece.kind===slot.piece.kind).map(piece=>piece.id);
}

export function fitIssue(layout:Layout,choice:Config,shell:Shell) {
  const result=arrangement(layout,choice);
  const conflict=result.issues[0]??clashes(result.places,shell)[0];
  if(conflict)return conflict;
  const route=measureRoute(shell,result.places);
  return route.width<55?'На пути к санузлу остаётся '+route.width+' см для прохода.':'';
}

/** The same copied link must load identical pieces in the fitting room and the editor. */
export function validSelection(layout:Layout,choice:Config,shell:Shell):{choice:Config;notice:string} {
  const empty={...choice,changes:{}};
  if(!Object.keys(choice.changes).length&&!choice.niche&&!choice.extended)return {choice:empty,notice:''};
  const allowed=new Map<string,string[]>(),corners:Niche[]=['lounge','buffet','portrait','work'];
  // Keep the user's presets for a folded table or an inactive niche program.
  for(const niche of corners)for(const extended of [false,true]){
    for(const slot of arrangement(layout,{...empty,niche,extended}).places){
      const key=slot.choiceKey??slot.key;
      if(!allowed.has(key))allowed.set(key,itemOptions(slot));
      if(slot.role==='chair'&&!allowed.has('chairs'))allowed.set('chairs',itemOptions(slot));
    }
  }
  const entries=Object.entries(choice.changes).filter(([key,id])=>allowed.get(key)?.includes(id));
  const candidate={...choice,changes:Object.fromEntries(entries)};
  const issue=fitIssue(layout,candidate,shell);
  if(!issue)return {choice:candidate,notice:''};
  // A stale shared URL may refer to a physical combination that no longer fits.
  // Prefer one rejected edit over discarding a compatible set of other choices.
  for(const [key] of entries){
    const changes={...candidate.changes};delete changes[key];
    const next={...candidate,changes};
    if(!fitIssue(layout,next,shell))return {choice:next,notice:issue};
  }
  let valid:Config={...empty,extended:false,niche:undefined};
  for(const patch of [{niche:choice.niche},{extended:choice.extended}]){
    const next={...valid,...patch};if(!fitIssue(layout,next,shell))valid=next;
  }
  for(const [key,id] of entries){
    const next={...valid,changes:{...valid.changes,[key]:id}};
    if(!fitIssue(layout,next,shell))valid=next;
  }
  return {choice:valid,notice:issue};
}
