import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import type { Project } from '../../src/lib/models/types';

test('a shared furnishing changes one seat and exports that exact room with its models',async({page})=>{
  await page.goto('/concepts/?layout=long-supper&angle=tree-door&mode=photo');
  const canvas=page.locator('canvas[data-plan3d-canvas]');
  await expect(canvas).toHaveAttribute('data-studio-ready','true',{timeout:45_000});
  await page.selectOption('#item','chair-1-1');
  await page.getByRole('button',{name:'Сравнить замену',exact:true}).click();
  await page.getByRole('button',{name:/DiAlOff/}).click();
  await expect(page.getByRole('img',{name:/Первый вид/})).toBeVisible();
  await expect(page).toHaveURL(/p.chair-1-1=dial2/);
  await page.getByRole('button',{name:'3D',exact:true}).click();
  await expect(canvas).toHaveAttribute('data-studio-ready','true');
  await expect(page).toHaveURL(/angle=tree-door/);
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

test('photo, model and plinth choices reopen without a local import',async({page})=>{
  await page.goto('/concepts/?layout=long-supper&angle=kitchen&mode=photo&p.kitchen-plinth=kick-oak&p.kitchen-microwave=none');
  await expect(page.getByRole('button',{name:'Снять PNG',exact:true})).toBeEnabled({timeout:45_000});
  await page.selectOption('#item','kitchen-plinth');
  await expect(page.getByRole('button',{name:/Дуб Вотан/})).toHaveAttribute('aria-pressed','true');
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Снять PNG',exact:true}).click();
  const png=await readFile((await (await download).path())!);
  expect(png.toString('hex',0,8)).toBe('89504e470d0a1a0a');
  expect(png.readUInt32BE(16)).toBeGreaterThan(900);
  expect(png.readUInt32BE(20)).toBe(1600);
  await page.getByRole('button',{name:'План',exact:true}).click();
  await expect(page.getByRole('img',{name:/отодвинутые стулья/})).toBeVisible();
});
