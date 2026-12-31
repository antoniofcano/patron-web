/* Prueba de las cinco landings en Chromium. No abre enlaces externos ni publica. */
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const pages = ['index.html', 'metodo.html', 'sim.html', 'vessel.html', 'ayuda.html'];
const mime = { '.html':'text/html; charset=utf-8', '.css':'text/css', '.svg':'image/svg+xml', '.webp':'image/webp', '.png':'image/png', '.woff':'font/woff' };
const server = http.createServer(async (req, res) => {
  try {
    let relative = decodeURIComponent(new URL(req.url, 'http://localhost').pathname).replace(/^\/+/, '');
    if (!relative) relative = 'index.html';
    const file = path.resolve(root, relative);
    if (!file.startsWith(root + path.sep)) throw new Error('Forbidden');
    const bytes = await fs.readFile(file);
    res.writeHead(200, {'Content-Type':mime[path.extname(file)] || 'application/octet-stream'});
    res.end(bytes);
  } catch { if (!res.headersSent) res.writeHead(404); res.end(); }
});

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch({headless:true});
    const errors = [];
    for (const width of [320, 390, 768, 1440]) {
      const page = await browser.newPage({viewport:{width,height:900}});
      page.on('pageerror', e => errors.push(e.message));
      page.on('response', r => {if (r.url().startsWith(origin) && r.status() >= 400) errors.push(r.status() + ' ' + r.url());});
      await page.route('**/*', route => route.request().url().startsWith(origin) ? route.continue() : route.abort());
      for (const name of pages) {
        const response = await page.goto(origin + '/' + name);
        assert.equal(response.status(), 200);
        await page.evaluate(() => document.fonts.ready);
        const metrics = await page.evaluate(() => ({
          width: document.documentElement.scrollWidth,
          viewport: innerWidth,
          images: [...document.images].every(i => i.complete && i.naturalWidth > 0),
          logoWidth: document.querySelector('.site-brand img').getBoundingClientRect().width,
          logoHeight: document.querySelector('.site-brand').getBoundingClientRect().height,
          headingCount: document.querySelectorAll('h1').length,
          ctaHeight: document.querySelector('.cover-links .primary').getBoundingClientRect().height,
          ctaWidth: document.querySelector('.cover-links .primary').getBoundingClientRect().width,
          fonts: ['DM Sans','DM Mono','Jost'].every(name => [...document.fonts].some(f => f.family.replace(/["']/g,'') === name && f.status === 'loaded')),
        }));
        assert.ok(metrics.width <= metrics.viewport + 1, name + ' overflow a ' + width + ' px: ' + JSON.stringify(metrics));
        assert.ok(metrics.images && metrics.fonts, name + ' recursos');
        assert.equal(metrics.headingCount,1);
        assert.ok(metrics.logoWidth >= 140 && metrics.logoHeight >= 44 && metrics.ctaWidth >= 44 && metrics.ctaHeight >= 44, name + ' objetivos táctiles');
        if (width === 390 || width === 1440) {
          const output = process.env.ORZANDO_SCREENSHOTS;
          if(output) { await fs.mkdir(output,{recursive:true}); await page.screenshot({path:path.join(output, name.replace('.html','')+'-'+width+'.png'),fullPage:false}); }
        }
        console.log('OK ' + name + ' a ' + width + ' px');
      }
      await page.close();
    }
    const p = await browser.newPage({viewport:{width:390,height:844}});
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('**/*', route=>route.request().url().startsWith(origin)?route.continue():route.abort());
    await p.goto(origin+'/index.html');
    await p.locator('.cover-links .primary').click();
    assert.ok(p.url().endsWith('sim.html#reto'));
    assert.equal(await p.locator('#reto a.primary').getAttribute('href'),'https://sim.canoydamas.es/');
    await p.goto(origin+'/metodo.html#experiencia');
    await p.locator('[data-answer="east"]').click();
    assert.match(await p.locator('#diagnosis').textContent(),/Correcto/);
    assert.equal(await p.evaluate(()=>document.activeElement.id),'diagnosis');
    const contrast = await p.evaluate(() => {
      const c = e => getComputedStyle(e);
      const lum = rgb => rgb.match(/[\d.]+/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
      const a=lum(c(document.querySelector('#stage2 .small')).color),b=lum(c(document.querySelector('.demo')).backgroundColor);
      return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    });
    assert.ok(contrast >= 4.5,'contraste del aviso de Learn: '+contrast);
    await p.locator('#next').click();
    await p.locator('[data-transfer="west"]').click();
    assert.match(await p.locator('#result').textContent(),/resuelto/);
    await p.locator('#restart').click();
    await p.locator('[data-answer="north"]').click();
    assert.match(await p.locator('#diagnosis').textContent(),/dificultad/);
    await p.locator('#next').click();
    await p.locator('[data-transfer="east"]').click();
    assert.match(await p.locator('#result').textContent(),/oportunidad/);
    await p.locator('[data-mode="b"]').click();
    assert.equal(await p.locator('[data-mode="b"]').getAttribute('aria-pressed'),'true');
    assert.match(await p.locator('#carta-panel').textContent(),/Primero el ojo/);
    assert.deepEqual(errors,[]);
    console.log('OK reto SIM, demo Learn completa (acierto/error), foco, contraste y selector de carta');
    await p.close();
  } finally { if(browser) await browser.close(); await new Promise(r=>server.close(r)); }
})().catch(err=>{console.error(err);process.exitCode=1;});
