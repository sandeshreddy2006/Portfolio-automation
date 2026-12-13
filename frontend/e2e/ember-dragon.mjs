// Isolated real-browser tests; build first. No live accounts or external project APIs.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { chromium } from 'playwright-core';
const require=createRequire(import.meta.url),sharp=require('sharp');
const reservation=createServer();await new Promise(r=>reservation.listen(0,'127.0.0.1',r));const port=reservation.address().port;await new Promise(r=>reservation.close(r));
const base=`http://localhost:${port}`;
const content={template_id:'ember-dragon',name:'Casey Rivera',headline:'Creative engineer',bio:'I build thoughtful experiences.',projects:Array.from({length:4},(_,i)=>({title:`Project ${i+1}`,description:`Detailed contribution ${i+1}.\n• A technical decision.`,url:'https://example.com'})),links:[],colors:{'ember-dragon':{ff3b1f:'#22aacc'}}};
const backend=createServer((req,res)=>{res.setHeader('Content-Type','application/json');if(req.url==='/api/public/ember-test')return res.end(JSON.stringify({slug:'ember-test',published_at:'2026-12-12T12:00:00Z',show_branding:false,published_content:content}));if(req.url==='/api/auth/session')return res.end('null');res.end('{}');});
await new Promise(r=>backend.listen(0,'127.0.0.1',r));
const server=spawn(process.execPath,[require.resolve('next/dist/bin/next'),'start','--hostname','127.0.0.1','--port',String(port)],{cwd:new URL('../',import.meta.url),env:{...process.env,BACKEND_URL:`http://127.0.0.1:${backend.address().port}`},stdio:'ignore'});
let browser;
try{
 for(let i=0;i<100;i++){try{if((await fetch(base+'/templates/ember-dragon/frame/full')).ok)break;}catch{}if(i===99)throw Error('Frontend startup failed');await new Promise(r=>setTimeout(r,200));}
 browser=await chromium.launch({channel:process.env.E2E_BROWSER??'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1440,height:1000}});page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'/templates/ember-dragon');assert(await page.getByRole('link',{name:'Use this template',exact:true}).isVisible());
 await page.goto(base+'/p/ember-test');await page.getByRole('dialog').waitFor();assert(await page.getByRole('heading',{name:'Casey Rivera',level:2}).isVisible());await page.getByRole('button',{name:'Skip intro',exact:false}).click();
 const opening=page.getByRole('dialog');assert.equal(await opening.getAttribute('data-exiting'),'true');assert(await opening.evaluate(el=>el.getAnimations().some(animation=>animation.playState==='running')),'The dialog should animate before closing');await opening.waitFor({state:'hidden'});
 await page.getByRole('button',{name:'Replay intro',exact:true}).click();await opening.waitFor();await page.getByRole('button',{name:'Enter portfolio',exact:false}).click();await opening.waitFor({state:'hidden'});assert(await page.getByRole('button',{name:'Replay intro',exact:true}).evaluate(el=>document.activeElement===el),'Focus should return to Replay');
 await page.getByRole('button',{name:'Replay intro',exact:true}).click();await opening.waitFor();await page.keyboard.press('Escape');await opening.waitFor({state:'hidden'});
 await page.getByRole('button',{name:'Replay intro',exact:true}).click();await opening.waitFor();await opening.waitFor({state:'hidden',timeout:6500});
 assert.equal(await page.locator('main[data-motion]').evaluate(el=>getComputedStyle(el).getPropertyValue('--accent').trim()),'#22aacc');
 assert(await page.locator('img[src="/ember-dragon/dragon.webp"]').first().evaluate(el=>el.complete&&el.naturalWidth>0));
 const dragon=page.locator('section[id="ember-top"] canvas[data-dragon-mesh]');await dragon.locator('..').and(page.locator('[data-ready]')).waitFor();
 assert.equal(await dragon.evaluate(el=>el.getContext('webgl').getError()),0);
 const frameA=await dragon.screenshot();await page.waitForTimeout(700);const frameB=await dragon.screenshot();assert(!frameA.equals(frameB),'The textured dragon mesh must visibly swim between frames');
 await page.getByRole('button',{name:'Awaken the flame',exact:false}).click();await page.waitForTimeout(250);await page.screenshot({path:'/tmp/ember-swimming-fire.png'});await page.getByRole('button',{name:'Awaken the flame',exact:false}).waitFor();
 await page.getByRole('button',{name:'Next project',exact:true}).click();await page.getByRole('status').filter({hasText:'Project 2'}).waitFor();
 const scene=page.getByRole('region',{name:'360-degree project carousel'});await scene.focus();await page.keyboard.press('ArrowRight');await page.getByRole('status').filter({hasText:'Project 3'}).waitFor();
 await page.getByRole('button',{name:'Open case study: Project 3',exact:true}).focus();await page.keyboard.press('Enter');await page.getByRole('dialog').waitFor();assert(await page.getByText('Detailed contribution 3.',{exact:false}).last().isVisible());await page.keyboard.press('Escape');
 await scene.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));await page.waitForTimeout(200);const box=await scene.boundingBox();const transform=()=>scene.locator('[style*="rotateY"]').first().getAttribute('style');const before=await transform();
 await page.mouse.move(box.x+30,box.y+50);await page.mouse.down();await page.mouse.move(box.x+930,box.y+50,{steps:30});await page.mouse.up();assert.notEqual(await transform(),before,'Full turn must preserve continuous angle');assert.equal(await page.locator('dialog[open]').count(),0,'Dragging must not open a case study');
 await page.screenshot({path:'/tmp/ember-orbit.png',fullPage:false});
 await page.getByRole('button',{name:'Grid',exact:true}).click();assert.equal(await page.getByRole('button',{name:'Expand case study',exact:false}).count(),4);await page.getByRole('button',{name:'Expand case study',exact:false}).first().click();await page.getByRole('dialog').waitFor();await page.getByRole('button',{name:'Close case study',exact:false}).click();
 await page.getByRole('button',{name:'Pause motion',exact:true}).click();assert.equal(await page.locator('main[data-motion]').getAttribute('data-motion'),'off');
 await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(150);const frozen=await dragon.getAttribute('data-swim-time');await page.waitForTimeout(300);assert.equal(await dragon.getAttribute('data-swim-time'),frozen,'Pause must stop the mesh animation');
 await page.getByRole('button',{name:'Replay intro',exact:true}).click();await page.getByRole('dialog').waitFor();await page.keyboard.press('Escape');
 await page.screenshot({path:'/tmp/ember-desktop.png',fullPage:true});
 const mobile=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});await mobile.goto(base+'/templates/ember-dragon/frame/full');await mobile.getByRole('heading',{level:1,name:'Alex Morgan',exact:true}).waitFor();assert.equal(await mobile.locator('dialog[open]').count(),0);
 assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth),390);const rail=mobile.getByLabel('Swipeable projects');assert(await rail.isVisible());assert(await rail.evaluate(el=>el.scrollWidth>el.clientWidth));await rail.locator('button').first().click();await mobile.getByRole('dialog').waitFor();await mobile.keyboard.press('Escape');await mobile.screenshot({path:'/tmp/ember-mobile.png',fullPage:true});
 const reduced=await browser.newPage({viewport:{width:960,height:675},reducedMotion:'reduce'});await reduced.goto(base+'/p/ember-test');await reduced.getByRole('heading',{level:1,name:'Casey Rivera',exact:true}).waitFor();assert.equal(await reduced.locator('dialog[open]').count(),0);assert(!await reduced.getByRole('region',{name:'360-degree project carousel'}).isVisible());assert(await reduced.getByText('Detailed contribution 1.',{exact:false}).first().isVisible());
 await reduced.getByRole('button',{name:'Replay intro',exact:true}).click();await reduced.getByRole('dialog').waitFor();await reduced.getByRole('button',{name:'Enter portfolio',exact:false}).click();assert.equal(await reduced.locator('dialog[open]').count(),0,'Reduced-motion dismissal must be immediate');
 await reduced.goto(base+'/templates/ember-dragon/frame/full');await reduced.getByRole('heading',{level:1,name:'Alex Morgan',exact:true}).waitFor();await reduced.locator('img[src="/ember-dragon/dragon.webp"]').first().evaluate(el=>el.decode());await sharp(await reduced.screenshot()).resize(960,675).webp({quality:88}).toFile('public/designs/ember-dragon.webp');
 // Static exports extract this exact SSR subtree; Next's streaming wrapper is not part of the exported document.
 const html=await (await fetch(base+'/p/ember-test',{headers:{'User-Agent':'Twitterbot'}})).text();
 const exported=await reduced.evaluate(html=>{const doc=new DOMParser().parseFromString(html,'text/html');return [...doc.querySelectorAll('link[rel="stylesheet"]')].map(el=>el.outerHTML).join('')+doc.querySelector('[data-portfolio-export]').outerHTML;},html);
 const nojs=await browser.newPage({javaScriptEnabled:false});await nojs.setContent(`<base href="${base}">${exported}`);assert(await nojs.getByText('Detailed contribution 1.',{exact:false}).first().isVisible());
 await dragon.evaluate(el=>el.getContext('webgl').getExtension('WEBGL_lose_context')?.loseContext());await page.waitForFunction(()=>!document.querySelector('#ember-top canvas[data-dragon-mesh]').parentElement.hasAttribute('data-ready'),null,{polling:100});assert.equal(await dragon.locator('..').locator('img').evaluate(el=>getComputedStyle(el).opacity),'1','Context loss must restore the detailed artwork');
 const preview=await browser.newPage();await preview.goto(base+'/preview-frame');await preview.waitForTimeout(500);
 const one={...content,projects:[content.projects[0]]};await preview.evaluate(content=>postMessage({type:'portfolio-preview',content},location.origin),one);
 await preview.getByRole('heading',{level:1,name:'Casey Rivera',exact:true}).waitFor();await preview.getByRole('button',{name:'Open case study: Project 1',exact:true}).click();await preview.getByRole('dialog').waitFor();await preview.keyboard.press('Escape');
 await preview.evaluate(content=>postMessage({type:'portfolio-preview',content},location.origin),{...content,projects:[]});await preview.getByText('New worlds are taking shape.',{exact:false}).waitFor();

 assert.deepEqual(errors,[]);console.log('PASS: public template, saved palette, artwork, intro skip/replay/Escape, keyboard and full-turn drag, case studies, grid, motion pause, mobile shelf, reduced motion, script-free content, gallery thumbnail.');
}finally{await browser?.close();server.kill();await new Promise(r=>backend.close(r));}
