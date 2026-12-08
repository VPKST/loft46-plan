import type { DepthOffset } from '$lib/utils/depthOrder';
import type { Door, FurnitureItem } from '$lib/models/types';

// Dimensions and offsets traced from the two photographs of the suspended sink cabinet.
export const washbasin = { x:747, y:545, width:46, depth:28, height:94.3 };
export const sinkFeed = { x:799.5, y:560.5, width:61, elevation:47 };

// The cabinet run is estimated from the photo between the side wall and the tall unit.
export const kitchenCounter = {
  x:828, y:286.5, width:121, depth:60.5, top:86,
  bowlOffset:5, bowlWidth:31, rim:0.8, upperBottom:125
};

// In the owner's photograph 492 the open hall door has its hinges on the viewer's right.
export function studioDoor(door:Door):Door {
  if(door.id!=='to-hall')return door;
  return {...door,swingDirection:'right',frameColor:'#e7e4dc',leafStyle:'victorian'};
}

const tileLinings=new Set(['wc-end-tile','wc-side-tile','wc-door-tile','lc-existing-clay-end','lc-existing-clay-side','lc-existing-clay-door']);

/** At grazing angles a slope-based depth bias can project the edge of these tiles through the opposite wall. */
export function liningDepth(item:FurnitureItem,depth:DepthOffset):DepthOffset {
  return item.customModelId&&tileLinings.has(item.customModelId)?{...depth,polygonOffsetFactor:0}:depth;
}
