import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import type { Project } from '../../src/lib/models/types';

test('high cupboards show the chair clearances and an editable cutaway with three reserve seats',async({page})=>{
  await page.goto('/concepts/?photo=wall-tall-step');
  await page.getByRole('button',{name:'Три сложенных стула внутри',exact:true}).click();
  await expect(page.locator('img[data-photo-fit]')).toHaveAttribute('data-photo-fit','wall-tall-inside');
  await page.getByRole('button',{name:'План',exact:true}).click();
  await expect(page.getByLabel('Хранение между тамбуром и нишей')).toHaveValue('ash198-inside');
  await expect(page.getByText(/чистый проём 43 × 108/)).toBeVisible();
  const downloading=page.waitForEvent('download');await page.getByRole('button',{name:'Скачать проект',exact:true}).click();
  const project:Project=JSON.parse(await readFile((await (await downloading).path())!,'utf8'));
  expect(project.floors[0].furniture.filter(i=>i.customModelId==='lc-nika-folded')).toHaveLength(3);
  await page.getByLabel('Хранение между тамбуром и нишей').selectOption('maple185');
  await page.getByRole('button',{name:'Фото',exact:true}).click();
  await expect(page.locator('img[data-photo-fit]')).toHaveAttribute('data-photo-fit','wall-tall-maple');
});

test('wall storage switches the measured plan, photo and editable cabinets together',async({page})=>{
  await page.goto('/concepts/?layout=extend-bench&angle=bench-wide&mode=plan&shade=1');
  const choice=page.getByLabel('Хранение между тамбуром и нишей');
  await page.getByRole('img',{name:/отодвинутые стулья/}).waitFor();
  await choice.selectOption('used-walnut80');
  await expect(page.getByText(/перед фасадами свободно 297 см/)).toContainText('257 см');
  await expect(page.locator('svg title').filter({hasText:'Место для открывания створок'})).toHaveCount(2);
  const downloading=page.waitForEvent('download');
  await page.getByRole('button',{name:'Скачать проект',exact:true}).click();
  const project:Project=JSON.parse(await readFile((await (await downloading).path())!,'utf8'));
  expect(project.floors[0].furniture.filter(i=>i.customModelId==='lc-used-walnut80')).toHaveLength(2);
  await page.getByRole('button',{name:'Фото',exact:true}).click();
  const photo=page.locator('img[data-photo-fit]');
  await expect(photo).toHaveAttribute('data-photo-fit','wall-storage-pair');
  await page.getByRole('button',{name:'Одна низкая тумба · 159 см',exact:true}).click();
  await expect(photo).toHaveAttribute('data-photo-fit','wall-storage-low');
  await page.getByRole('button',{name:'План',exact:true}).click();
  await expect(choice).toHaveValue('triumph-low');
  await expect(page.getByText(/перед фасадами свободно 304 см/)).toContainText('268 см');
  await page.selectOption('#layout','long-supper');
  await expect(choice).toHaveValue('triumph-low');
});

test('a shared furnishing changes one seat and exports that exact room with its models',async({page})=>{
  await page.goto('/concepts/?layout=long-supper&angle=tree-door&mode=3d');
  const canvas=page.locator('canvas[data-plan3d-canvas]');
  await expect(canvas).toHaveAttribute('data-studio-ready','true',{timeout:45_000});
  await page.selectOption('#item','chair-1-1');
  await page.getByRole('button',{name:/DiAlOff/}).click();
  await expect(page).toHaveURL(/p.chair-1-1=dial2/);
  await expect(canvas).toHaveAttribute('data-studio-ready','true');
  const event=page.waitForEvent('download');
  await page.getByRole('button',{name:'Скачать проект',exact:true}).click();
  const file=await event;
  const project:Project=JSON.parse(await readFile((await file.path())!,'utf8'));
  const furniture=project.floors[0].furniture;
  expect(furniture.find(item=>item.id==='option-chair-1-1')?.customModelId).toBe('lc-dial2');
  expect(furniture.find(item=>item.id==='option-chair-1-2')?.customModelId).toBe('lc-white4');
  expect(furniture.find(item=>item.id==='option-table-1')?.customModelId).toBe('lc-credo110');
  for(const definition of project.customModels??[]){
    const data=Buffer.from(project.projectPackage!.assets['assets/'+definition.assetName],'base64');
    expect(data.subarray(0,4).toString()).toBe('glTF');
    expect(createHash('sha256').update(data).digest('hex')).toBe(definition.sha256);
  }
  await page.getByRole('link',{name:/Открыть в редакторе/}).click();
  await expect(page).toHaveURL(new RegExp('id='+project.id));
});

test('photo links use real images without starting the 3D engine and export their full resolution',async({page})=>{
  const models:string[]=[];
  page.on('request',req=>{if(/loft46\.openplan\.json|\.glb|concepts\/models\//.test(req.url()))models.push(req.url());});
  await page.goto('/concepts/?layout=extend-bench&angle=kitchen-wide&mode=photo&shade=1');
  const photo=page.locator('img[data-photo-fit]');
  await expect(photo).toHaveAttribute('data-photo-fit','kitchen-wide');
  await page.getByRole('button',{name:'Кухня',exact:true}).click();
  await expect(photo).toHaveAttribute('data-photo-fit','kitchen');
  await page.getByRole('button',{name:'Сравнить кадры'}).click();
  await page.getByRole('button',{name:'Столешница со стороны чайника'}).click();
  await expect(page.locator('.stage figure')).toHaveCount(2);
  await page.reload();
  await expect(photo).toHaveAttribute('data-photo-fit','kitchen-oblique');
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Скачать PNG',exact:true}).click();
  const png=await readFile((await (await download).path())!);
  expect(png.toString('hex',0,8)).toBe('89504e470d0a1a0a');
  expect(png.readUInt32BE(16)).toBeGreaterThan(900);
  await expect(page.locator('canvas')).toHaveCount(0);expect(models).toEqual([]);
  await page.getByRole('button',{name:'План',exact:true}).click();
  await expect(page.getByRole('img',{name:/отодвинутые стулья/})).toBeVisible();
  expect(models.some(u=>u.includes('/models/'))).toBe(false);
});

test('unsupported photo combinations stay editable without displaying an unrelated photo',async({page})=>{
  await page.goto('/concepts/?layout=long-supper&angle=kitchen&mode=photo&p.kitchen-microwave=none');
  await expect(page.getByRole('heading',{name:/Для этой комбинации/})).toBeVisible();
  await expect(page.locator('img[data-photo-fit]')).toHaveCount(0);
  await page.getByRole('button',{name:'Посмотреть выбранное в 3D'}).click();
  await expect(page).toHaveURL(/p.kitchen-microwave=none/);
  await expect(page.locator('canvas[data-plan3d-canvas]')).toHaveAttribute('data-studio-ready','true',{timeout:45_000});
});

test('a rotated view stays with a chair replacement and reopens from its shared URL',async({page})=>{
  await page.goto('/concepts/?layout=long-supper&angle=from-entry&mode=3d');
  const canvas=page.locator('canvas[data-plan3d-canvas]');
  await expect(canvas).toHaveAttribute('data-studio-ready','true',{timeout:45_000});
  const share=page.getByRole('button',{name:'Ссылка',exact:true});
  await share.click();
  const camera=()=>new URL(page.url()).searchParams.get('cam');
  const initial=camera();
  const area=(await canvas.boundingBox())!;
  await page.mouse.move(area.x+area.width*.50,area.y+area.height*.47);
  await page.mouse.down();await page.mouse.move(area.x+area.width*.59,area.y+area.height*.49,{steps:10});await page.mouse.up();
  await page.selectOption('#item','chair-1-1');
  await page.getByRole('button',{name:/DiAlOff/}).click();
  await expect(page).toHaveURL(/p.chair-1-1=dial2/);
  await share.click();
  const chosen=camera()!;
  expect(chosen).toMatch(/^m,/);expect(chosen).not.toBe(initial);
  await page.reload();await expect(canvas).toHaveAttribute('data-studio-ready','true',{timeout:45_000});
  await share.click();expect(camera()).toBe(chosen);
  await page.getByRole('button',{name:'Вид сверху и прогулка',exact:true}).click();
  await page.getByRole('button',{name:'Прогулка',exact:true}).click();
  await page.getByRole('button',{name:'Шаг вперёд'}).click();await share.click();
  const walked=camera()!;expect(walked).toMatch(/^w,/);
  await page.reload();
  await expect(page.getByRole('button',{name:'Прогулка',exact:true})).toHaveAttribute('aria-pressed','true',{timeout:45_000});
  await share.click();expect(camera()).toBe(walked);
});

test('a shared walk preserves the lens height and distance to a close subject',async({page})=>{
  const closeSubject='w,0,694,130,101,824,81,108,52';
  const link='/concepts/?preset=dinner&mode=3d&cam='+encodeURIComponent(closeSubject);
  await page.goto(link);
  await expect(page.locator('canvas[data-plan3d-canvas]')).toHaveAttribute('data-studio-ready','true',{timeout:45_000});
  await page.getByRole('button',{name:'Ссылка',exact:true}).click();
  expect(new URL(page.url()).searchParams.get('cam')).toBe(closeSubject);
  await page.getByRole('button',{name:'Шаг вперёд',exact:true}).click();
  await page.getByRole('button',{name:'Ссылка',exact:true}).click();
  const next=new URL(page.url()).searchParams.get('cam')!;
  expect(next).not.toBe(closeSubject);
  expect(next.split(',')[3]).toBe('130');
});

test('the vestibule camera shows the room from a budget preset while the front door is open',async({page})=>{
  await page.goto('/concepts/?preset=dinner&angle=entry&mode=3d');
  const view=page.locator('canvas[data-plan3d-canvas]');
  await expect(view).toHaveAttribute('data-studio-frame',/\/entry\/false\/false\/false\/true/,{timeout:45_000});
  await expect(page.locator('#layout')).toHaveValue('reception');
  await expect(page.locator('#layout option:checked')).toHaveText('Ужин у лавки и кофе');
  const tonalRange=await view.evaluate(canvas=>{
    const sample=document.createElement('canvas');
    sample.width=36;sample.height=48;
    const ctx=sample.getContext('2d')!;
    ctx.drawImage(canvas as HTMLCanvasElement,0,0,36,48);
    const bytes=ctx.getImageData(0,0,36,48).data;
    const tones=Array.from({length:36*48},(_,i)=>(bytes[i*4]+bytes[i*4+1]+bytes[i*4+2])/3).sort((a,b)=>a-b);
    return tones[Math.floor(tones.length*.9)]-tones[Math.floor(tones.length*.1)];
  });
  expect(tonalRange).toBeGreaterThan(30);
  await page.getByRole('button',{name:'План',exact:true}).click();
  await expect(page.getByRole('button',{name:'Гости у вешалки · 2'})).toBeVisible();
});


test('a narrow phone can share the floor plan with both guests at the coat hooks',async({page})=>{
  await page.setViewportSize({width:360,height:780});
  await page.goto('/concepts/?preset=dinner&mode=plan');
  const guests=page.getByRole('button',{name:'Гости у вешалки · 2'});
  await guests.click();
  await expect(page.locator('.stats b').nth(1)).toHaveText('54 см');
  await page.getByRole('button',{name:'Ссылка',exact:true}).click();
  await expect(page).toHaveURL(/guests=2/);
  await page.reload();
  await expect(guests).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.doors b')).toContainText('вешалок');
  await page.selectOption('#item','entry-shoes');
  await page.getByRole('button',{name:/Рыжий кот/}).click();
  for(const width of [320,360,375,390,412]){
    await page.setViewportSize({width,height:780});
    const next=page.getByRole('button',{name:'Следующий ракурс'});
    await next.scrollIntoViewIfNeeded();
    await expect(next).toBeInViewport({ratio:1});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await guests.click();
  await expect(page).not.toHaveURL(/guests=/);
  await expect(page.locator('.stats b').nth(1)).toHaveText('66 см');
});
