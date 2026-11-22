// Run after npm run build. Isolated proxy fixture: no real accounts, emails or Google requests.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { chromium } from 'playwright-core';
const require = createRequire(import.meta.url);
let logouts = 0;
const fixture = createServer((req,res) => {
  res.setHeader('Content-Type','application/json');
  const account = { name:'Cookie Test',email:'cookie@example.com',google_connected:false };
  if(req.url === '/api/auth/login') {
    res.setHeader('Set-Cookie','portfolabs_session=test-session; Path=/; HttpOnly; SameSite=Lax');
    return res.end(JSON.stringify({step:'signed-in'}));
  }
  if(req.url === '/api/auth/session') return res.end(JSON.stringify(req.headers.cookie?.includes('portfolabs_session=test-session') ? account : null));
  if(req.url.startsWith('/api/auth/google/start')) {
    res.writeHead(303,{'Location':'/auth','Set-Cookie':'portfolabs_oauth=test-oauth; Path=/; HttpOnly; SameSite=Lax'});return res.end();
  }
  if(req.url === '/api/auth/logout') {logouts++;return res.end('{"step":"login"}');}
  if(req.url === '/api/portfolios') return res.end('[]');
  if(req.url === '/api/profile') return res.end(JSON.stringify({...account,content:{name:account.name,headline:'',bio:'',projects:[],links:[]},resume_id:null}));
  res.end('{}');
});
await new Promise(r=>fixture.listen(0,'127.0.0.1',r));
const reservation=createServer();await new Promise(r=>reservation.listen(0,'127.0.0.1',r));
const port=reservation.address().port;await new Promise(r=>reservation.close(r));
const base=`http://localhost:${port}`;
const server=spawn(process.execPath,[require.resolve('next/dist/bin/next'),'start','--hostname','127.0.0.1','--port',String(port)],{cwd:new URL('../',import.meta.url),env:{...process.env,BACKEND_URL:`http://127.0.0.1:${fixture.address().port}`},stdio:'ignore'});
let browser;
try {
  for(let n=0;n<100;n++){try{if((await fetch(`${base}/auth`)).ok)break;}catch{}if(n===99)throw Error('Server did not start');await new Promise(r=>setTimeout(r,200));}
  browser=await chromium.launch({channel:process.env.E2E_BROWSER??'chrome'});
  for(const choice of [null,'optional-declined-v1','essential-v1']) {
    const context=await browser.newContext();
    if(choice)await context.addCookies([{name:'portfolabs_cookie_preference',value:choice,url:base}]);
    const page=await context.newPage();page.setDefaultTimeout(12000);
    await page.goto(`${base}/auth`);
    const dialog=page.getByRole('dialog');await dialog.getByRole('heading',{name:'Sign in',exact:true}).waitFor();
    assert.equal(await dialog.locator('.cookie-panel').count(),0);
    assert(await dialog.getByRole('button',{name:'Continue with Google'}).isEnabled());
    await dialog.getByLabel('Email',{exact:true}).fill('cookie@example.com');
    await dialog.getByLabel('Password',{exact:true}).fill('Test-password-2026!');
    const loginResponse=page.waitForResponse(r=>r.url().endsWith('/api/auth/login'));await dialog.getByRole('button',{name:'Sign in',exact:true}).click();const response=await loginResponse;assert.equal(response.status(),200);await page.waitForURL('**/dashboard',{waitUntil:'domcontentloaded'});
    const session=async()=>await(await context.request.get(`${base}/api/auth/session`)).json();
    assert.equal((await session()).email,'cookie@example.com');
    await page.goto(`${base}/cookies`);
    await page.getByRole('button',{name:'Accept optional',exact:true}).click();
    const before=logouts;await page.getByRole('button',{name:'Decline optional',exact:true}).click();
    assert.equal(logouts,before);assert.equal((await session()).email,'cookie@example.com');
    const post=(path,origin=base)=>context.request.post(`${base}/api/auth/${path}`,{data:{},headers:{origin}});
    assert.equal((await post('login','https://untrusted.example')).status(),403);
    assert.equal((await post('register')).status(),400);
    assert.equal((await post('logout')).status(),200);assert.equal(await session(),null);
    const google=await context.request.get(`${base}/api/auth/google/start`,{maxRedirects:0});
    assert.equal(google.status(),303);assert(google.headers()['set-cookie'].includes('portfolabs_oauth='));
    await context.close();
  }
  const context=await browser.newContext({viewport:{width:360,height:780}});const page=await context.newPage();
  await page.goto(base);await page.getByRole('button',{name:'Decline optional',exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),360);
  await page.waitForTimeout(2500);
  await page.screenshot({path:'/tmp/portfolabs-cookie-popup.png',animations:'disabled'});
  await page.getByRole('button',{name:'Decline optional',exact:true}).click();await page.reload();
  assert.equal(await page.locator('.cookie-panel-banner').count(),0);await context.close();
  console.log('PASS: sign-in without consent, declined/legacy preferences, Google start, session forwarding, preference changes preserve login, logout, CSRF, Terms enforcement, mobile popup and saved choice.');
} finally {await browser?.close();server.kill();await new Promise(r=>fixture.close(r));}
