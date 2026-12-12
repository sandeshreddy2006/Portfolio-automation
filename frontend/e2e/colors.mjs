// Isolated frontend integration test. Build first; no live users, emails or external APIs.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
const require = createRequire(import.meta.url);
const catalog = JSON.parse(readFileSync(new URL('../lib/template-color-catalog.ts', import.meta.url),'utf8').split(' = ')[1].trim().replace(/;$/,''));
const initial={template_id:'editorial',name:'Color Test',headline:'Engineer',bio:'A personal story.',projects:[{title:'My project',description:'My work',url:'https://example.com'}],links:[],colors:{}};
let draft=structuredClone(initial), published=structuredClone(initial), revision=1;
const stamp='2026-12-11T12:00:00Z';
const detail=()=>({slug:'color-test',revision,name:draft.name,template_id:draft.template_id,published:true,published_at:stamp,updated_at:stamp,has_unpublished_changes:JSON.stringify(draft)!==JSON.stringify(published),draft_content:draft,published_content:published});
const fixture=createServer(async(req,res)=>{
 res.setHeader('Content-Type','application/json');
 if(req.url==='/api/auth/session')return res.end(JSON.stringify({name:'Color Test',email:'color@example.com',is_admin:true,google_connected:false}));
 if(req.url==='/api/profile')return res.end(JSON.stringify({content:initial,resume_id:null,email:'color@example.com',google_connected:false}));
 if(req.url==='/api/public/color-test')return res.end(JSON.stringify({slug:'color-test',published_content:published,published_at:stamp,show_branding:false}));
 if(req.url==='/api/portfolios/color-test/publish'){published=structuredClone(draft);return res.end(JSON.stringify(detail()));}
 if(req.url==='/api/portfolios/color-test'){
  if(req.method==='PUT'){let body='';for await(const chunk of req)body+=chunk;draft=JSON.parse(body).draft_content;revision++;}
  return res.end(JSON.stringify(detail()));
 }
 res.end('{}');
});
await new Promise(r=>fixture.listen(0,'127.0.0.1',r));
const reservation=createServer();await new Promise(r=>reservation.listen(0,'127.0.0.1',r));const port=reservation.address().port;await new Promise(r=>reservation.close(r));
const base=`http://localhost:${port}`;
const server=spawn(process.execPath,[require.resolve('next/dist/bin/next'),'start','--hostname','127.0.0.1','--port',String(port)],{cwd:new URL('../',import.meta.url),env:{...process.env,BACKEND_URL:`http://127.0.0.1:${fixture.address().port}`},stdio:'ignore'});
let browser;
try{
 for(let i=0;i<100;i++){try{if((await fetch(base+'/preview-frame')).ok)break;}catch{}if(i===99)throw Error('Frontend startup failed');await new Promise(r=>setTimeout(r,200));}
 browser=await chromium.launch({channel:process.env.E2E_BROWSER??'chrome'});
 const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
 page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/editor/color-test');
 await page.getByRole('heading',{name:'Template colors',exact:true}).waitFor();
 const preview=page.frameLocator('iframe[title="Portfolio preview"]');
 await preview.getByRole('heading',{name:'Color Test',exact:true}).waitFor();
 const heading=preview.getByRole('heading',{name:'Color Test',exact:true});
 assert.equal(await heading.evaluate(el=>getComputedStyle(el).color),'rgb(27, 26, 23)');
 await page.getByRole('button',{name:'Click to select a color',exact:true}).click();
 await heading.click();
 await page.getByRole('button',{name:'Edit color #1b1a17',exact:true}).click();
 await page.getByLabel('HEX',{exact:true}).fill('#336699');
 await page.waitForFunction(()=>document.querySelector('iframe[title="Portfolio preview"]').contentDocument.querySelector('h1') && getComputedStyle(document.querySelector('iframe[title="Portfolio preview"]').contentDocument.querySelector('h1')).color==='rgb(51, 102, 153)');
 await page.getByLabel('R',{exact:true}).fill('120');
 await page.getByLabel('Color picker',{exact:true}).fill('#aabbcc');
 assert.equal(await page.getByLabel('HEX',{exact:true}).inputValue(),'#aabbcc');
 await page.getByRole('button',{name:'Save draft',exact:true}).click();await page.getByText('Draft saved.',{exact:true}).waitFor();
 assert.equal(draft.colors.editorial['1b1a17'],'#aabbcc');assert.deepEqual(published.colors,{});
 await page.getByRole('button',{name:'Publish changes',exact:true}).click();await page.getByText('Published. Your changes are live.',{exact:true}).waitFor();
 assert.equal(published.colors.editorial['1b1a17'],'#aabbcc');
 const visitor=await browser.newPage();await visitor.goto(base+'/p/color-test');
 assert.equal(await visitor.getByRole('heading',{name:'Color Test',exact:true}).evaluate(el=>getComputedStyle(el).color),'rgb(170, 187, 204)');
 await page.getByRole('button',{name:'Restore template defaults',exact:true}).click();
 await page.getByRole('button',{name:'Done selecting colors',exact:true}).click();
 assert.equal(await heading.evaluate(el=>getComputedStyle(el).color),'rgb(27, 26, 23)');
 await page.getByRole('button',{name:'Undo color change',exact:true}).click();
 await page.waitForFunction(()=>getComputedStyle(document.querySelector('iframe[title="Portfolio preview"]').contentDocument.querySelector('h1')).color==='rgb(170, 187, 204)');
 assert.equal(await heading.evaluate(el=>getComputedStyle(el).color),'rgb(170, 187, 204)');
 await page.screenshot({path:'/tmp/portfolabs-color-editor.png',animations:'disabled'});
 // Render every template with custom colors, then remove the overrides and verify exact fallback restoration.
 const check=await browser.newPage();await check.goto(base+'/preview-frame');await check.waitForTimeout(500);
 await check.evaluate(()=>{window.colorSelections=[];addEventListener('message',e=>{if(e.data?.type==='portfolio-color-selected')window.colorSelections.push(e.data);});});
 for(const [id,keys]of Object.entries(catalog)){
  const content={...initial,template_id:id,projects:[{...initial.projects[0],trainer_game:'train'}]};
  await check.evaluate(content=>{window.colorSelections=[];postMessage({type:'portfolio-preview',content,selectColors:true},location.origin);},content);
  await check.locator(`[data-template-theme="${id}"]`).waitFor({state:'attached'});
  const root=check.locator('[data-template-theme] > :first-child');
  const before=await root.evaluate(el=>[getComputedStyle(el).color,getComputedStyle(el).backgroundColor]);
  await check.locator('[data-template-theme] h1').first().click();
  await check.waitForFunction(()=>window.colorSelections.length>0);
  assert((await check.evaluate(()=>window.colorSelections.at(-1).keys)).length>0,`Click selection: ${id}`);
  await check.evaluate(content=>postMessage({type:'portfolio-preview',content},location.origin),{...content,colors:{[id]:Object.fromEntries(keys.map(k=>[k,'#225588']))}});
  await check.waitForFunction(()=>document.querySelector('[data-template-theme]').style.length>1);
  assert.equal(await root.evaluate((el,key)=>getComputedStyle(el).getPropertyValue(`--pf-color-c-${key}`).trim(),keys[0]),'#225588',id);
  await check.evaluate(content=>postMessage({type:'portfolio-preview',content},location.origin),content);
  await check.waitForFunction(()=>document.querySelector('[data-template-theme]').style.length===1);
  assert.deepEqual(await root.evaluate(el=>[getComputedStyle(el).color,getComputedStyle(el).backgroundColor]),before,id);
 }
 await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
 assert.deepEqual(errors,[]);
 console.log(`PASS: click selection, HEX/RGB/native picker, save draft, publish/public rendering, reset/undo, all ${Object.keys(catalog).length} templates, original defaults and mobile width.`);
}finally{await browser?.close();server.kill();await new Promise(r=>fixture.close(r));}
