// Build first. Uses the real template and software WebGL; no accounts or external model services.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { chromium } from 'playwright-core';
const require=createRequire(import.meta.url);
const sharp=require('sharp');
const reservation=createServer();await new Promise(r=>reservation.listen(0,'127.0.0.1',r));const port=reservation.address().port;await new Promise(r=>reservation.close(r));
const base=`http://localhost:${port}`;
const server=spawn(process.execPath,[require.resolve('next/dist/bin/next'),'start','--hostname','127.0.0.1','--port',String(port)],{cwd:new URL('../',import.meta.url),env:{...process.env,BACKEND_URL:'http://127.0.0.1:9'},stdio:'ignore'});
let browser;
try{
 for(let i=0;i<100;i++){try{if((await fetch(base+'/templates/arsenal/frame/full')).ok)break;}catch{}if(i===99)throw Error('Frontend did not start');await new Promise(r=>setTimeout(r,200));}
 browser=await chromium.launch({channel:process.env.E2E_BROWSER??'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1440,height:1000}});page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{window.arsenalAudioContexts=0;if(window.AudioContext){const Original=window.AudioContext;window.AudioContext=new Proxy(Original,{construct(target,args){window.arsenalAudioContexts++;return Reflect.construct(target,args);}});}});
 await page.goto(base+'/templates/arsenal');assert.equal(await page.getByRole('link',{name:'Use this template',exact:true}).count(),1);
 await page.goto(base+'/templates/arsenal/frame/full');await page.getByRole('heading',{name:'Alex Morgan',level:1,exact:true}).waitFor();
 await page.locator('[data-ready="true"]').waitFor();await page.waitForTimeout(1800);
 assert.equal(await page.locator('canvas').evaluate(el=>el.getContext('webgl').getError()),0);
 assert(await page.getByRole('button',{name:'Sound off',exact:true}).isVisible());
 assert.equal(await page.evaluate(()=>window.arsenalAudioContexts),0);
 await page.screenshot({path:'/tmp/portfolabs-arsenal-desktop.png'});
 const canvas=await page.locator('canvas').screenshot();const {data}=await sharp(canvas).removeAlpha().raw().toBuffer({resolveWithObject:true});
 let orange=0;for(let i=0;i<data.length;i+=3)if(data[i]>100&&data[i]>data[i+1]*1.4&&data[i+1]>data[i+2]*1.2)orange++;
 assert(orange>30,'Real 3D energy coils should be visibly rendered');
 await page.getByRole('button',{name:'Fire a reveal',exact:false}).click();await page.getByText('TARGET ACQUIRED',{exact:true}).waitFor();await page.getByRole('button',{name:'Fire a reveal',exact:false}).waitFor();
 await page.getByRole('button',{name:'Fire a reveal',exact:false}).click();await page.getByRole('status').filter({hasText:'Field Notes'}).waitFor();
 assert.equal(await page.evaluate(()=>window.arsenalAudioContexts),0,'Firing must stay silent until explicitly enabled');
 await page.getByRole('button',{name:'Pause motion',exact:true}).click();assert.equal(await page.locator('main[data-motion]').getAttribute('data-motion'),'off');
 await page.getByRole('link',{name:'Inspect project',exact:false}).click();assert.equal(new URL(page.url()).hash,'');
 for(const width of [360,768]){await page.setViewportSize({width,height:850});await page.evaluate(()=>scrollTo(0,0));assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);}
 await page.setViewportSize({width:360,height:850});await page.waitForTimeout(250);
 await page.screenshot({path:'/tmp/portfolabs-arsenal-mobile.png'});
 await page.emulateMedia({reducedMotion:'reduce'});
 // Context loss must reveal the persistent schematic rather than leave a blank hero.
 await page.locator('canvas').evaluate(el=>el.getContext('webgl').getExtension('WEBGL_lose_context')?.loseContext());
 await page.locator('[data-ready]').waitFor({state:'detached'});assert(await page.locator('svg').first().isVisible());
 const fallback=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
 await fallback.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type==='webgl'?null:original.call(this,type,...args);};});
 await fallback.goto(base+'/templates/arsenal/frame/sparse');await fallback.getByRole('heading',{name:'Sam Rivera',level:1}).waitFor();assert.equal(await fallback.locator('[data-ready]').count(),0);await fallback.getByRole('button',{name:'Fire a reveal',exact:false}).click();await fallback.getByRole('status').filter({hasText:'Your next collaboration'}).waitFor();
 assert.equal(await fallback.evaluate(()=>document.documentElement.scrollWidth),390);
 // Capture an actual template thumbnail, including the 3D view, for the homepage gallery.
 const thumb=await browser.newPage({viewport:{width:960,height:675},deviceScaleFactor:2,reducedMotion:'reduce'});await thumb.goto(base+'/templates/arsenal/frame/full');await thumb.locator('[data-ready="true"]').waitFor();await thumb.waitForTimeout(400);
 await sharp(await thumb.screenshot()).resize(960,675).webp({quality:88}).toFile('public/designs/arsenal.webp');
 // Verify that the actual GPU material responds to saved palette values, not only the surrounding UI.
 const colored=await browser.newPage({viewport:{width:960,height:675}});await colored.goto(base+'/preview-frame');await colored.waitForTimeout(500);
 const content={template_id:'arsenal',name:'Palette Test',headline:'Engineer',bio:'',projects:[],links:[],colors:{arsenal:{ff6a2a:'#22aacc'}}};
 await colored.evaluate(content=>postMessage({type:'portfolio-preview',content},location.origin),content);
 await colored.locator('[data-ready="true"]').waitFor();await colored.waitForTimeout(300);
 const pixels=await sharp(await colored.locator('canvas').screenshot()).removeAlpha().raw().toBuffer();
 let cyan=0;for(let i=0;i<pixels.length;i+=3)if(pixels[i+1]>100&&pixels[i+2]>100&&pixels[i]<pixels[i+1]*.6)cyan++;
 assert(cyan>30,'Custom energy color must be visible on the 3D model');
 assert.deepEqual(errors,[]);
 console.log('PASS: public access, actual WebGL rendering, project reveals, silent default, motion controls, 360/768px layouts, reduced motion, context loss, no-WebGL fallback 3D palette colors and gallery thumbnail.');
}finally{await browser?.close();server.kill();}
