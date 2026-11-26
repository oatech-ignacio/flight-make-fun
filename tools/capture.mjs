import { spawn } from 'node:child_process';
import { writeFile, readFile, mkdir, mkdtemp, rm } from 'node:fs/promises';

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const port = 11000 + Math.floor(Math.random() * 30000), base = 'http://127.0.0.1:8080';
const profile = await mkdtemp('/tmp/skyhaven-capture-'), display = `:${200 + Math.floor(Math.random() * 20000)}`;
const virtualDisplay = spawn('/usr/bin/Xvfb', [display, '-screen', '0', '1280x720x24', '-nolisten', 'tcp'], { stdio: 'ignore' });
await wait(400);
const chrome = spawn('/usr/bin/google-chrome', ['--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--hide-scrollbars', '--window-size=1280,720', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, DISPLAY: display } });
const errors = [], diagnostics = []; chrome.stderr.on('data', data => { const message = data.toString(); if (/gpu|egl|angle|webgl/i.test(message)) diagnostics.push(message); });
let socket, server;
try {
  try { await fetch(base); } catch {
    server = spawn(process.execPath, ['serve.ts'], { stdio: 'ignore' });
    let serving = false;
    for (let i = 0; i < 50; i++) { try { await fetch(base); serving = true; break; } catch { await wait(100); } }
    if (!serving) throw new Error('Local game server did not start');
  }
  let target;
  for (let i = 0; i < 100; i++) { try { target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json(); break; } catch { await wait(100); } }
  if (!target) throw new Error('Chrome debugging endpoint did not start');
  socket = new WebSocket(target.webSocketDebuggerUrl); await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let serial = 0; const pending = new Map();
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    if (message.id) { const p = pending.get(message.id); if (p) { pending.delete(message.id); message.error ? p.reject(new Error(JSON.stringify(message.error))) : p.resolve(message.result); } }
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
    if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') errors.push(message.params.entry.text);
  };
  function send(method, params = {}) { const id = ++serial; return new Promise((resolve, reject) => { pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params })); }); }
  async function evaluate(expression) { const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (result.exceptionDetails) throw new Error(result.exceptionDetails.text); return result.result.value; }
  async function navigate(query = '') {
    const navigation = await send('Page.navigate', { url: `${base}/${query}` });
    if (navigation.errorText) throw new Error(navigation.errorText);
    for (let i = 0; i < 240; i++) { await wait(125); if (await evaluate('window.__shotReady === true')) return; }
    throw new Error(`Shot did not become ready: ${query} / ${errors.join('\n')} / ${diagnostics.join('\n')}`);
  }
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  if (!process.argv.includes('--test')) {
    const shots = JSON.parse(await readFile(new URL('../shots.json', import.meta.url), 'utf8'));
    const filter = process.argv.find(a => a.startsWith('--shot='))?.split('=')[1];
    await mkdir(new URL('../screenshots/', import.meta.url), { recursive: true });
    for (const shot of shots) {
      if (filter && !shot.query.includes(`shot=${filter}&`)) continue;
      await navigate(shot.query); await wait(300);
      const capture = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88, captureBeyondViewport: false, fromSurface: true });
      const data = Buffer.from(capture.data, 'base64'); await writeFile(new URL(`../screenshots/${shot.name}`, import.meta.url), data);
      console.log(`${shot.name}: ${data.length} bytes / 1280×720 / ${await evaluate('JSON.stringify(window.__game.snapshot())')}`);
      if (data.length > 245760) throw new Error(`${shot.name} exceeds the 240 KiB target`);
    }
  } else {
    await navigate();
    const result = await evaluate(`(() => {
      const g = window.__game, report = [];
      const key = (code, type = 'keydown') => window.dispatchEvent(new KeyboardEvent(type, {code, bubbles:true}));
      g.launch(0); key('KeyW'); g.step(3); key('KeyW','keyup');
      report.push({test:'keyboard throttle',pass:g.state.throttle>.95,state:g.snapshot()});
      g.state.flaps=1; g.step(8); key('ArrowDown'); g.step(2.5); key('ArrowDown','keyup'); g.step(5);
      report.push({test:'takeoff',pass:!g.state.grounded&&!g.state.crashed,state:g.snapshot()});
      key('KeyG');key('KeyF');key('ArrowLeft');g.step(1.5);key('ArrowLeft','keyup');g.step(5);key('ArrowRight');g.step(1.5);key('ArrowRight','keyup');
      g.step(65);report.push({test:'complete first solo coastal departure',pass:g.run.result?.success===true,state:g.snapshot()});
      g.launch(1); const gate=g.run.mission.route[0];g.state.pos.set(gate.x,gate.y,gate.z+85);g.state.vel.set(0,0,-37);g.state.yaw=0;g.run.previous.copy(g.state.pos);g.step(2);
      report.push({test:'ring crossing',pass:g.run.gate>=1,state:g.snapshot()});
      for(let i=1;i<g.run.mission.route.length;i++){const p=g.run.mission.route[i];g.state.pos.set(p.x,p.y,p.z+70);g.state.vel.set(0,0,-37);g.state.pitch=.025;g.state.roll=0;g.state.yaw=0;g.run.previous.copy(g.state.pos);g.step(2);}
      report.push({test:'ring course completion',pass:g.run.result?.success===true&&g.run.gate===8,state:g.snapshot()});
      g.launch(1);key('KeyW');g.step(.45);key('KeyW','keyup');
      const steer=(code,active)=>key(code,active?'keydown':'keyup');
      for(let tick=0;tick<3200&&!g.run.done;tick++){
        const s=g.state,p=g.run.mission.route[g.run.gate];if(!p)break;
        const desiredYaw=Math.atan2(-(p.x-s.pos.x),-(p.z-s.pos.z));
        const error=Math.atan2(Math.sin(desiredYaw-s.yaw),Math.cos(desiredYaw-s.yaw));
        const bank=Math.max(-.55,Math.min(.55,error*1.35));
        const bankError=bank-s.roll-s.rollRate*.42;
        steer('ArrowLeft',bankError>.018);steer('ArrowRight',bankError<-.018);
        const climb=Math.max(-5,Math.min(5,(p.y-s.pos.y)*.14));
        const cl=620*9.81/(.5*1.225*Math.exp(-s.pos.y/10000)*Math.max(400,s.speed*s.speed)*15.4*Math.cos(s.roll));
        const pitch=Math.atan2(climb,Math.max(25,s.speed))+(cl-.32)/4.8;
        const pitchError=pitch-s.pitch-s.pitchRate*.4;
        steer('ArrowDown',pitchError>.009);steer('ArrowUp',pitchError<-.009);g.step(.05);
      }
      for(const code of ['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'])key(code,'keyup');
      report.push({test:'continuous ring course by keyboard',pass:g.run.result?.success===true&&g.run.gate===8,state:g.snapshot()});
      g.launch(2);g.step(100);report.push({test:'full approach energy stability',pass:!g.state.crashed&&g.run.result?.success===true,state:g.snapshot()});
      g.launch(2);g.state.pos.set(-650,27,600);g.state.vel.set(0,-1.2,-29);g.state.pitch=0;g.state.throttle=.05;g.step(4);
      report.push({test:'scored runway landing',pass:!!g.state.lastLanding&&!g.state.crashed&&g.state.lastLanding.score>50,state:g.snapshot(),landing:g.state.lastLanding});
      g.launch(2);g.state.pos.set(-650,27,600);g.state.vel.set(0,-12,-31);g.state.gear=false;g.step(1);
      report.push({test:'crash cause',pass:g.state.crashed&&!!g.run.result,state:g.snapshot()});
      g.launch(7);const fuel=g.state.fuel;g.step(10);report.push({test:'fuel burn',pass:g.state.fuel<fuel});
      key('KeyP');const pos=g.state.pos.clone();g.step(3);report.push({test:'pause',pass:g.screen==='pause'&&g.state.pos.equals(pos)});key('KeyP');
      key('KeyC');key('KeyG');key('KeyF');report.push({test:'camera/configuration keys',pass:g.state.gear&&g.state.flaps===1});
      return report;
    })()`);
    await writeFile(new URL('../out/browser-tests.json', import.meta.url), JSON.stringify({ result, errors }, null, 2));
    for (const r of result) console.log(`${r.pass ? 'PASS' : 'FAIL'} ${r.test}: ${JSON.stringify(r.state || {})}`);
    if (result.some(r => !r.pass)) process.exitCode = 1;
  }
  if (errors.length) { console.error('BROWSER ERRORS', errors); process.exitCode = 1; } else console.log('No browser console errors.');
} finally { socket?.close(); chrome.kill('SIGTERM'); server?.kill('SIGTERM'); virtualDisplay.kill('SIGTERM'); await wait(150); await rm(profile, { recursive: true, force: true }); }
