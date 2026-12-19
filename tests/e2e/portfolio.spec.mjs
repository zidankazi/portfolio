import {test,expect} from '@playwright/test';
const calendar={contributions:Array.from({length:365},(_,index)=>({date:new Date(Date.UTC(2025,9,14+index)).toISOString().slice(0,10),count:index%5,level:index%5}))};
const cover='https://i.scdn.co/image/portfolio-test-cover';
const track={title:'Test track',artist:'Test artist',url:'https://open.spotify.com/track/test',albumArt:cover,isPlaying:true};

test.beforeEach(async({page})=>{
  await page.route('**/github-contributions-api.jogruber.de/**',route=>route.fulfill({json:calendar}));
  await page.route('**/api/spotify/now-playing',route=>route.fulfill({json:track}));
  await page.route(cover,route=>route.fulfill({path:'public/android-chrome-192x192.png',contentType:'image/png'}));
});

test('the home page lists work and links, and external links open in a new tab',async({page})=>{
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading',{level:1})).toHaveAccessibleName('Zidan Kazi');
  for(const label of ['Work','Outside','Listening','Elsewhere']) await expect(page.getByRole('heading',{level:2,name:label})).toBeVisible();
  await expect(page.locator('#work .item')).toHaveCount(2);
  await expect(page.locator('#work')).not.toContainText('Relic');
  await expect(page.getByRole('link',{name:'@zidankazi'})).toHaveAttribute('href','https://github.com/zidankazi');
  for(const link of await page.locator('a[href^="http"]').all()) {
    await expect(link).toHaveAttribute('target','_blank');
    await expect(link).toHaveAttribute('rel','noopener noreferrer');
  }
  await expect(page.locator('#clock')).toHaveText(/^\d{1,2}:\d{2}:\d{2} [AP]M$/);
  await expect(page.locator('.nav [aria-current="page"]')).toHaveText('About');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('thorns cover a wide screen and go faint under the words',async({page},info)=>{
  await page.goto('/');
  const ink=()=>page.evaluate(()=>{
    const canvas=document.querySelector('canvas.thorns');
    if(!canvas.width) return null;
    const scale=canvas.width/canvas.clientWidth,column=document.querySelector('main').getBoundingClientRect();
    const count=(x,width,from)=>canvas.getContext('2d').getImageData(Math.round(x*scale),0,Math.round(width*scale),canvas.height).data.filter((value,index)=>index%4===3 && value>from).length;
    return {margins:count(0,column.left,200)+count(column.right,innerWidth-column.right,200),column:count(column.left,column.width,0),dark:count(column.left,column.width,140)};
  });
  if(info.project.name!=='desktop') {expect(await ink()).toBeNull();return;}
  await expect.poll(async()=>(await ink()).margins,{timeout:5000}).toBeGreaterThan(2000);
  await expect.poll(async()=>(await ink()).column,{timeout:5000}).toBeGreaterThan(500);
  expect((await ink()).dark).toBe(0);
  await page.locator('.nav').getByRole('link',{name:'Writing'}).click();
  await expect(page.getByRole('heading',{level:1})).toHaveText('Writing');
  expect((await ink()).margins).toBeGreaterThan(2000);
});

test('one flower is printed in red clear of the words, and the shadows move with the clock',async({page},info)=>{
  test.skip(info.project.name!=='desktop','the drawing is only on wide screens');
  await page.emulateMedia({reducedMotion:'reduce'});
  const read=async time=>{
    await page.clock.setFixedTime(new Date(time));
    await page.goto('/');
    await expect.poll(()=>page.evaluate(()=>document.querySelector('canvas.thorns')?.width ?? 0)).toBeGreaterThan(0);
    return page.evaluate(()=>{
      const canvas=document.querySelector('canvas.thorns'),scale=canvas.width/canvas.clientWidth,column=document.querySelector('main').getBoundingClientRect();
      const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
      let red=0,over=0,grey=0;
      for(let i=0;i<data.length;i+=4) {
        if(!data[i+3]) continue;
        const x=(i/4)%canvas.width/scale;
        if(data[i]-data[i+1]>60) {red++;if(x<column.right) over++;}
        else grey=(grey+i)%1000003;
      }
      return {red,over,grey};
    });
  };
  const morning=await read('2026-06-01T07:00:00-04:00'),evening=await read('2026-06-01T17:00:00-04:00');
  expect(morning.red).toBeGreaterThan(300);
  expect(morning.over).toBe(0);
  expect(evening.red).toBe(morning.red);
  expect(evening.grey).not.toBe(morning.grey);
});

test('the dot picks up where the last page left it after a full page load',async({page})=>{
  await page.addInitScript(()=>{window.dots=[];const tick=()=>{const dot=document.querySelector('.nav-dot');if(dot && getComputedStyle(dot).visibility!=='hidden') {const box=dot.getBoundingClientRect();window.dots.push([box.left,box.top]);}requestAnimationFrame(tick);};requestAnimationFrame(tick);});
  await page.goto('/projects');
  const from=await page.locator('.nav-dot').boundingBox();
  await page.goto('/');
  await page.waitForTimeout(800);
  const to=await page.locator('.nav-dot').boundingBox();
  const dots=await page.evaluate(()=>window.dots);
  expect(Math.hypot(dots[0][0]-from.x,dots[0][1]-from.y)).toBeLessThan(8);
  expect(Math.hypot(dots.at(-1)[0]-to.x,dots.at(-1)[1]-to.y)).toBeLessThan(1);
  expect(new Set(dots.map(dot=>dot.join())).size).toBeGreaterThan(5);
});

test('the nav moves between about, writing and projects without reloading, and the dot travels',async({page})=>{
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/');
  await page.evaluate(()=>{window.stayed=true;window.dots=new Set();const tick=()=>{const dot=document.querySelector('.nav-dot');if(dot) {const box=dot.getBoundingClientRect();window.dots.add(Math.round(box.left)+','+Math.round(box.top));};requestAnimationFrame(tick);};tick();});
  await page.locator('.nav').getByRole('link',{name:'Projects'}).click();
  await expect(page).toHaveURL(/\/projects$/);
  expect(await page.evaluate(()=>window.stayed)).toBe(true);
  await page.waitForTimeout(700);
  expect(await page.evaluate(()=>window.dots.size)).toBeGreaterThan(5);
  await expect(page).toHaveTitle('Projects · Zidan Kazi');
  await expect(page.locator('.calendar-day')).toHaveCount(365);
  await page.goBack();
  await expect(page.getByRole('heading',{level:1})).toHaveAccessibleName('Zidan Kazi');
  await expect(page.locator('.nav [aria-current="page"]')).toHaveText('About');
  expect(await page.evaluate(()=>window.stayed)).toBe(true);
  expect(errors).toEqual([]);
  await page.locator('.nav').getByRole('link',{name:'Projects'}).click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.getByRole('heading',{level:1})).toHaveText('Projects');
  await expect(page.locator('.nav [aria-current="page"]')).toHaveText('Projects');
  await expect(page.locator('.projects .item')).toHaveCount(5);
  await expect(page.getByRole('link',{name:'Relic',exact:true})).toHaveAttribute('href','https://tryrelic.io');
  await expect(page.getByRole('link',{name:'Inkling',exact:true})).toHaveAttribute('href','/inkling/');
  await page.locator('.nav').getByRole('link',{name:'Writing'}).click();
  await expect(page.getByRole('heading',{level:1})).toHaveText('Writing');
  await expect(page.locator('.nav [aria-current="page"]')).toHaveText('Writing');
});

test('Spotify shows the song with playback bars, then the last played state',async({page})=>{
  await page.goto('/');
  const slot=page.locator('#now-playing');
  await expect(slot.locator('a.track')).toHaveAttribute('href',track.url);
  await expect(slot).toContainText('Test track');
  await expect(slot).toContainText('Test artist');
  await expect(slot).toContainText('right now I’m listening to');
  await expect(slot.locator('.bars')).toBeVisible();
  await page.unroute('**/api/spotify/now-playing');
  await page.route('**/api/spotify/now-playing',route=>route.fulfill({json:{...track,isPlaying:false}}));
  await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  await expect(slot).toContainText('I last listened to');
  await expect(slot.locator('.bars')).toHaveCount(0);
});

test('the email address copies in place',async({page,context},info)=>{
  test.skip(info.project.name!=='desktop','clipboard permissions are desktop only');
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.goto('/');
  const copy=page.locator('.copy');
  await expect(copy).toHaveAccessibleName('Copy email address, hi@zidankazi.com');
  await copy.click();
  await expect(copy).toHaveClass(/copied/);
  await expect(copy).toHaveAccessibleName('Copied');
  expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe('hi@zidankazi.com');
  await expect(copy).not.toHaveClass(/copied/,{timeout:3000});
});

test('hovering a project shows its preview beside the list',async({page},info)=>{
  test.skip(info.project.name!=='desktop','previews need a mouse');
  await page.goto('/projects');
  await page.locator('.projects .item').nth(2).hover();
  const preview=page.locator('.preview');
  await expect(preview).toHaveClass(/on/);
  await expect(preview.locator('img').first()).toHaveAttribute('src','/projects/roster-demo-poster.webp');
  const list=await page.locator('.projects').boundingBox(),card=await preview.boundingBox();
  expect(card.x).toBeGreaterThan(list.x+list.width);
  await page.mouse.move(5,5);
  await expect(preview).not.toHaveClass(/on/);
});

test('the contribution graph renders, shows tooltips and moves with arrow keys',async({page})=>{
  await page.goto('/projects');
  const days=page.locator('.calendar-day');
  await expect(days).toHaveCount(365);
  await expect(page.locator('.calendar-caption')).toHaveText(/contributions in the last year/);
  await days.last().focus();
  await expect(page.getByRole('tooltip')).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await expect(days.nth(364-7)).toBeFocused();
});

test('writing lists the inkling write-up, and posts render from markdown with curly quotes',async({page,request})=>{
  await page.goto('/writing');
  await expect(page.locator('.posts a[href="/inkling/"]')).toHaveCount(1);
  const feed=await request.get('/writing/feed.xml');
  expect(feed.status()).toBe(200);
  expect(feed.headers()['content-type']).toContain('application/rss+xml');
  expect(await feed.text()).toContain('<link>https://www.zidankazi.com/inkling/</link>');
  const local=page.locator('.posts a[href^="/writing/"]');
  if(!await local.count()) return;
  await local.first().click();
  await expect(page).toHaveURL(/\/writing\/[\w-]+$/);
  await expect(page.locator('.post-head time')).toBeVisible();
  await expect(page.locator('.prose')).not.toContainText("'");
});

test('crawler discovery and structured profile are available in the first response',async({request})=>{
  const response=await request.get('/');
  expect(response.status()).toBe(200);
  const html=await response.text();
  expect(html).not.toMatch(/<meta[^>]+(?:noindex|nofollow)/i);
  expect(html).toContain('<link rel="alternate" type="text/html" href="https://www.zidankazi.com/profile"');
  expect(html).toContain('<link rel="describedby" type="text/plain" href="https://www.zidankazi.com/llms.txt"');
  expect(html).toContain('<link rel="alternate" type="text/markdown" href="https://www.zidankazi.com/profile.md"');
  const profile=JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
  expect(profile['@type']).toBe('ProfilePage');
  expect(profile.mainEntity.name).toBe('Zidan Kazi');
  for(const text of ['Stevens Institute of Technology','Mavri','Relic','Trenchant Analytics']) {
    expect(profile.mainEntity.description).toContain(text);
    expect(html).toContain(text);
  }
  expect(profile.hasPart).toHaveLength(5);
  const robots=await request.get('/robots.txt');
  expect(robots.status()).toBe(200);
  expect(robots.headers()['content-type']).toContain('text/plain');
  expect(await robots.text()).toBe('User-agent: *\nAllow: /\n\nSitemap: https://www.zidankazi.com/sitemap.xml\n');
  const sitemap=await request.get('/sitemap.xml');
  expect(sitemap.status()).toBe(200);
  expect(sitemap.headers()['content-type']).toContain('application/xml');
  expect(await sitemap.text()).toContain('<loc>https://www.zidankazi.com/</loc>');
  const llms=await request.get('/llms.txt');
  expect(llms.status()).toBe(200);
  expect(llms.headers()['content-type']).toContain('text/plain');
  expect(await llms.text()).toMatch(/^# Zidan Kazi\n\n> /);
  expect(await llms.text()).toContain('[Profile and projects](https://www.zidankazi.com/profile.md)');
  const markdown=await request.get('/profile.md');
  expect(markdown.status()).toBe(200);
  expect(markdown.headers()['content-type']).toContain('text/markdown');
  const text=await markdown.text();
  expect(text).not.toContain('<script');
  for(const paragraph of profile.mainEntity.description.split('\n\n')) expect(text).toContain(paragraph);
  for(const project of profile.hasPart) {
    expect(text).toContain('### '+project.name);
    expect(text).toContain(project.description);
    expect(text).toContain(project.url);
  }
  for(const path of ['/robots.txt','/sitemap.xml','/profile','/llms.txt','/profile.md']) {
    const head=await request.head(path);
    expect(head.status()).toBe(200);
    expect(await head.body()).toHaveLength(0);
  }
});

test('unknown pages redirect home while missing resources stay errors',async({page,request,baseURL})=>{
  for(const path of ['/missing-page','/old/path','/old-page.html','/missing-page?from=application']) {
    const response=await request.get(path,{maxRedirects:0});
    expect(response.status()).toBe(302);
    expect(response.headers().location).toBe('/');
    expect(response.headers()['cache-control']).toBe('no-store');
  }
  await page.goto('/missing-page');
  await expect(page).toHaveURL(new URL('/',baseURL).href);
  await expect(page.getByRole('heading',{level:1})).toHaveAccessibleName('Zidan Kazi');
  for(const path of ['/missing.js','/assets/missing','/missing.png','/missing.txt','/api/missing']) {
    const response=await request.get(path,{maxRedirects:0});
    expect(response.status()).toBe(404);
    expect(response.headers().location).toBeUndefined();
    expect(await response.text()).toBe('Not found.\n');
  }
  const head=await request.head('/missing-page',{maxRedirects:0});
  expect(head.status()).toBe(302);
  expect(head.headers().location).toBe('/');
  expect(await head.body()).toHaveLength(0);
});

test('the page and text profile work without JavaScript',async({browser,request,baseURL})=>{
  const context=await browser.newContext({javaScriptEnabled:false});const page=await context.newPage();
  await page.goto(baseURL+'/');
  await expect(page.getByRole('heading',{level:1})).toHaveAccessibleName('Zidan Kazi');
  await expect(page.getByRole('link',{name:'Email, hi@zidankazi.com',exact:true})).toHaveAttribute('href','mailto:hi@zidankazi.com');
  await page.goto(baseURL+'/projects');
  await expect(page.getByRole('link',{name:'Relic',exact:true})).toHaveAttribute('href','https://tryrelic.io');
  expect((await request.get('/projects/',{maxRedirects:0})).headers().location).toBe('/projects');
  // locally /inkling goes to the live page, unless INKLING_ORIGIN points at a running copy
  const inkling=await request.get('/inkling/',{maxRedirects:0});
  if(inkling.status()!==200) expect(inkling.headers().location).toBe('https://www.zidankazi.com/inkling/');
  expect((await (await request.get('/manifest.webmanifest')).json()).name).toBe('Zidan Kazi');
  const video=await request.get('/projects/roster-demo.mp4',{headers:{Range:'bytes=0-100'}});expect(video.status()).toBe(206);
  await page.goto(baseURL+'/profile');
  await expect(page.getByRole('heading',{level:1})).toBeVisible();
  await expect(page.getByText(/I'm a junior at Stevens/)).toBeVisible();
  await expect(page.getByText(/Before that, I interned at/)).toBeVisible();
  await expect(page.locator('li')).toHaveCount(5);
  await expect(page.locator('canvas,script[src],link[rel="stylesheet"]')).toHaveCount(0);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href','https://www.zidankazi.com/');
  await context.close();
});

test('when the site arrives fresh the words are printed in piece by piece, then the page is left as it was sent',async({page,context})=>{
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  // intercepting requests turns the browser's cache off, and the cache is what this is about
  await page.unrouteAll();
  await page.goto('/');
  await expect(page.locator('html')).toHaveClass(/split/);
  expect(await page.locator('.say .g').count()).toBeGreaterThan(200);
  expect(await page.locator('h1 .g').first().evaluate(letter=>getComputedStyle(letter).animationName)).toBe('ink, plate');
  expect(await page.locator('.say > .g').first().evaluate(letter=>getComputedStyle(letter).animationName)).toBe('print');
  await expect(page.getByRole('heading',{level:1})).toHaveAccessibleName('Zidan Kazi');
  await expect(page.locator('html')).toHaveClass(/landed/);
  await expect(page.locator('.g')).toHaveCount(0);
  expect(await page.locator('.say').evaluate(say=>getComputedStyle(say).opacity)).toBe('1');
  // the name stays where it landed instead of coming in a second time
  expect(await page.locator('h1 .ch > span').first().evaluate(letter=>getComputedStyle(letter).animationName)).toBe('none');
  const printed=await page.locator('main').evaluate(main=>[main.innerText,main.querySelectorAll('*').length]);
  // moving to another page and back does not play it again, and neither does a reload or a new tab
  await page.getByRole('link',{name:'Projects',exact:true}).click();
  await expect(page.getByRole('heading',{level:1,name:'Projects'})).toBeVisible();
  await page.getByRole('link',{name:'About',exact:true}).click();
  await expect(page.locator('.say')).toBeVisible();
  await expect(page.locator('.g')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('#clock')).toHaveText(/\d/);
  await expect(page.locator('html')).not.toHaveClass(/enter|split/);
  await expect(page.locator('.g')).toHaveCount(0);
  expect(await page.locator('main').evaluate(main=>[main.innerText,main.querySelectorAll('*').length])).toEqual(printed);
  const tab=await context.newPage();
  await tab.goto('/');
  await expect(tab.locator('#clock')).toHaveText(/\d/);
  await expect(tab.locator('html')).not.toHaveClass(/enter|split/);
  await tab.close();
  // a hard reload fetches everything again, and plays it again
  const session=await context.newCDPSession(page);
  await session.send('Page.reload',{ignoreCache:true});
  await expect(page.locator('html')).toHaveClass(/enter/);
  await expect(page.locator('html')).toHaveClass(/landed/);
  expect(errors).toEqual([]);
});

test('the intro stays off for reduced motion',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  await expect(page.locator('#clock')).toHaveText(/\d/);
  await expect(page.locator('html')).not.toHaveClass(/enter|split/);
  await expect(page.locator('.g')).toHaveCount(0);
  expect(await page.locator('.say').evaluate(say=>getComputedStyle(say).opacity)).toBe('1');
});

test('the words still show up if the script that splits them never loads',async({page})=>{
  await page.route('**/assets/site-*.js',route=>route.abort());
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveClass(/split/);
  await expect.poll(()=>page.locator('.say').evaluate(say=>getComputedStyle(say).opacity),{timeout:4000}).toBe('1');
  await expect(page.locator('.fine')).toBeVisible();
});

test('scrolling scrambles the serif names in place, as fast as the scroll, and they come back',async({page})=>{
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('html')).toHaveClass(/landed/);
  const boxes=()=>page.evaluate(()=>[...document.querySelectorAll('.say, .say h1, .say a, .say .nm')].map(node=>{const box=node.getBoundingClientRect();return [box.left,box.top,box.width,box.height].map(value=>Math.round(value*10)/10);}));
  // how many times the first letter of the name changes while the wheel turns at a steady rate
  const changes=(delta)=>page.evaluate(async by=>{
    const letter=document.querySelector('.say h1 .ch > span');
    let count=0;
    const watch=new MutationObserver(list=>{count+=list.length;});
    watch.observe(letter,{childList:true,characterData:true,subtree:true});
    for(let i=0;i<40;i++) {dispatchEvent(new WheelEvent('wheel',{deltaY:by}));await new Promise(resolve=>requestAnimationFrame(resolve));}
    watch.disconnect();
    return count;
  },delta);
  const still=await boxes(), words=await page.locator('.say').innerText();
  const slow=await changes(3);
  await expect(page.locator('.say .slot').first()).toBeAttached();
  expect(await page.locator('.say .sym').first().textContent()).toMatch(/[_!X$0\-+*#]/);
  // nothing around the names moves, and readers still get the real words
  expect(await boxes()).toEqual(still);
  await expect(page.getByRole('heading',{level:1})).toHaveAccessibleName('Zidan Kazi');
  await expect(page.getByRole('link',{name:'Stevens Institute of Technology'})).toBeVisible();
  await expect(page.locator('.slot')).toHaveCount(0);
  const fast=await changes(40);
  expect(slow).toBeGreaterThan(0);
  expect(fast).toBeGreaterThan(slow*2);
  await expect(page.locator('.slot')).toHaveCount(0);
  expect(await page.locator('.say').innerText()).toBe(words);
  expect(await boxes()).toEqual(still);
  expect(errors).toEqual([]);
});

test('the names stay still on scroll for reduced motion',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  await expect(page.locator('#clock')).toHaveText(/\d/);
  for(let i=0;i<8;i++) {await page.evaluate(()=>dispatchEvent(new WheelEvent('wheel',{deltaY:140})));await page.waitForTimeout(16);}
  await expect(page.locator('.slot')).toHaveCount(0);
});

test('each elsewhere row is one target across its full width, and says what it does',async({page},info)=>{
  await page.goto('/');
  const rows=page.locator('#elsewhere .item');
  await expect(rows).toHaveCount(3);
  for(const row of await rows.all()) {
    await expect(row.locator('a, button')).toHaveCount(1);
    const [item,target]=await Promise.all([row.boundingBox(),row.locator('.go').boundingBox()]);
    expect(Math.round(target.width)).toBe(Math.round(item.width));
  }
  await expect(page.getByRole('link',{name:'GitHub, @zidankazi (opens in a new tab)'})).toHaveAttribute('href','https://github.com/zidankazi');
  await expect(page.getByRole('link',{name:'Monkeytype, zidankazi (opens in a new tab)'})).toHaveAttribute('href','https://monkeytype.com/profile/zidankazi');
  await expect(page.getByRole('button',{name:'Copy email address, hi@zidankazi.com'})).toBeVisible();
  await expect(page.locator('#elsewhere .copy-text svg')).toBeVisible();
  // nothing for the browser to show as a mail link in the corner of the window
  expect(await page.locator('#elsewhere .copy').getAttribute('href')).toBeNull();
  await expect(page.locator('#elsewhere .copy-mail')).toBeHidden();
  if(info.project.name==='desktop') {
    // pointing at the far end of a row, away from the words, still lights the whole row
    const github=rows.first();
    const box=await github.boundingBox();
    await page.mouse.move(box.x+box.width-4,box.y+box.height/2);
    await expect(github.locator('.end')).toHaveCSS('color','rgb(23, 23, 23)');
    await expect(github.locator('.note')).toHaveCSS('color','rgb(23, 23, 23)');
    await expect(rows.nth(1)).toHaveCSS('opacity','0.4');
  }
});
