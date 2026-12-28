import { test, expect } from '@playwright/test';

test('world renders and free camera supports travel, movement and overview',async({page})=>{
  test.setTimeout(360000);
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto('/');
  const canvas=page.locator('#world');
  await expect(canvas).toHaveAttribute('data-ready','true',{timeout:90000});
  await expect(page.locator('#region')).toContainText('Kieler Förde');
  await expect(page.locator('#hud')).toBeVisible();
  await expect(canvas).toHaveAttribute('data-terrain-source','dem');
  await page.keyboard.press('KeyP');
  await expect(page.locator('#diagnostics')).toBeVisible();
  await expect(page.locator('#diag-buffers')).toContainText('MiB');
  await page.keyboard.press('KeyP');
  await expect(page.locator('#diagnostics')).toBeHidden();
  const pos=async()=>Promise.all(['data-camera-x','data-camera-y','data-camera-z'].map(k=>canvas.getAttribute(k).then(Number)));
  await expect.poll(async()=>Number(await canvas.getAttribute('data-tree-count')),{timeout:30000}).toBeGreaterThan(100);
  await page.waitForTimeout(3000);
  await page.screenshot({path:'test-results/initial.png'});
  await page.getByRole('button',{name:'Bodenansicht (G)'}).click();
  await expect(canvas).toHaveAttribute('data-survey','true',{timeout:20000});
  await expect(canvas).toHaveAttribute('data-clearance','1.70',{timeout:20000});
  await expect.poll(async()=>Number(await canvas.getAttribute('data-ground-cover')),{timeout:30000}).toBeGreaterThan(100);
  await expect.poll(async()=>Number(await canvas.getAttribute('data-close-chunks')),{timeout:90000}).toBeGreaterThan(0);
  await expect.poll(async()=>Number(await canvas.getAttribute('data-terrain-nodes'))).toBeLessThanOrEqual(640);
  await page.screenshot({path:'test-results/ground.png'});
  const surveyStart=await pos();
  await page.keyboard.down('KeyW');
  try {
    await expect.poll(async()=>{const p=await pos();return Math.hypot(p[0]-surveyStart[0],p[2]-surveyStart[2]);},{timeout:20000}).toBeGreaterThan(.5);
  } finally {await page.keyboard.up('KeyW');}
  await expect(canvas).toHaveAttribute('data-clearance','1.70',{timeout:20000});
  await page.keyboard.press('KeyG');
  await expect(canvas).toHaveAttribute('data-survey','false',{timeout:20000});
  const start=await pos();
  await page.keyboard.down('KeyW');
  try {
    await expect.poll(async()=>{let p=await pos();return Math.hypot(p[0]-start[0],p[2]-start[2]);},{timeout:20000}).toBeGreaterThan(1);
  } finally { await page.keyboard.up('KeyW'); }
  const before=await pos();
  await page.keyboard.down('KeyE');
  try {
    await expect.poll(async()=>(await pos())[1]-before[1],{timeout:20000}).toBeGreaterThan(1);
  } finally { await page.keyboard.up('KeyE'); }
  await page.getByRole('button',{name:'Gesamtansicht'}).click();
  await expect.poll(async()=>(await pos())[1],{timeout:20000}).toBeGreaterThan(50000);
  await expect(canvas).toHaveAttribute('data-ground-cover','0',{timeout:20000});
  await expect(canvas).toHaveAttribute('data-close-chunks','0',{timeout:20000});
  await expect(canvas).toHaveAttribute('data-terrain-nodes','128',{timeout:20000});
  await page.screenshot({path:'test-results/overview.png'});
  await page.getByRole('button',{name:'Kiel',exact:true}).click();
  await expect.poll(async()=>(await pos())[1],{timeout:20000}).toBeLessThan(200);
  await page.waitForTimeout(4000);
  await page.screenshot({path:'test-results/kiel.png'});
  await page.getByRole('combobox',{name:'Region auswählen'}).selectOption('selenter');
  await expect(canvas).toHaveAttribute('data-water-kind','lake',{timeout:20000});
  await expect(canvas).toHaveAttribute('data-water-level','14.40');
  await page.waitForTimeout(3000);
  await page.screenshot({path:'test-results/selenter-see.png'});
  await page.getByRole('button',{name:'Bodenansicht (G)'}).click();
  await expect(canvas).toHaveAttribute('data-clearance','1.70',{timeout:20000});
  await expect.poll(async()=>(await pos())[1],{timeout:20000}).toBeCloseTo(16.1,1);
  await page.getByRole('combobox',{name:'Region auswählen'}).selectOption('skagen');
  await expect(page.locator('#region')).toContainText('Nordjütland');
  await expect(canvas).toHaveAttribute('data-terrain-source','synthetic');
  await expect.poll(async()=>Number(await canvas.getAttribute('data-terrain-nodes'))).toBeLessThanOrEqual(640);
  expect(errors).toEqual([]);
});
