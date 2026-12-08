import type { Door } from '$lib/models/types';

// Dimensions and offsets traced from the two photographs of the suspended sink cabinet.
export const washbasin = { x:747, y:545, width:46, depth:28, height:94.3 };
export const sinkFeed = { x:799.5, y:560.5, width:61, elevation:47 };

// In the owner's photograph 492 the open hall door has its hinges on the viewer's right.
export function studioDoor(door:Door):Door {
  if(door.id!=='to-hall')return door;
  return {...door,swingDirection:'right',frameColor:'#e7e4dc',leafStyle:'victorian'};
}
