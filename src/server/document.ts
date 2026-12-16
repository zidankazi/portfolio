import {projects} from '../shared/projects.js';
import {about,outside,story,work} from '../shared/bio.js';
import {longDate,postPath,type Post} from '../shared/writing.js';
import writing from '../../dist/writing.json' with {type:'json'};

export const siteUrl='https://www.zidankazi.com/';
export const posts=writing as Post[];
const blurb='Zidan Kazi studies Computer Science and Math at Stevens. Writing, projects, and links.';

export function llmsText():string {
  return `# Zidan Kazi

> ${about}

## Portfolio

- [Profile and projects](${siteUrl}profile.md): Biography, work, project descriptions, and project links in Markdown. Generated from the same content as the website.
${posts.length ? `- [Writing](${siteUrl}writing): Posts, newest first. Feed at ${siteUrl}writing/feed.xml.\n` : ''}
## Optional

- [Website](${siteUrl}): The portfolio.
- [GitHub](https://github.com/zidankazi): Public repositories.
`;
}

const absolute=(href:string)=>href.startsWith('/') ? siteUrl+href.slice(1) : href;

export function profileMarkdown():string {
  const list=projects.map(project=>{
    const links=[`[Open](${absolute(project.href)})`,...(project.code ? [`[Code](${project.code})`] : [])];
    return `### ${project.title}\n\n${project.description}\n\n${links.join(' / ')}`;
  }).join('\n\n');
  const essays=posts.length ? `\n\n## Writing\n\n${posts.map(post=>`- [${post.title}](${absolute(postPath(post))}) (${post.date})`).join('\n')}` : '';
  return `# Zidan Kazi\n\n${story.join('\n\n')}\n\n${outside}\n\n## Projects\n\n${list}${essays}\n\n## Contact\n\n[Email](mailto:hi@zidankazi.com) / [GitHub](https://github.com/zidankazi)\n`;
}

function readerLinks():string {
  return `<link rel="describedby" type="text/plain" href="${siteUrl}llms.txt"><link rel="alternate" type="text/markdown" href="${siteUrl}profile.md" title="Portfolio in Markdown"><link rel="alternate" type="application/rss+xml" href="${siteUrl}writing/feed.xml" title="Zidan Kazi">`;
}

function structuredData():string {
  const profile={
    '@context':'https://schema.org',
    '@type':'ProfilePage',
    '@id':siteUrl+'#profile',
    url:siteUrl,
    name:'Zidan Kazi',
    mainEntity:{
      '@type':'Person',
      '@id':siteUrl+'#person',
      name:'Zidan Kazi',
      url:siteUrl,
      description:story.join('\n\n'),
      sameAs:['https://github.com/zidankazi'],
    },
    hasPart:projects.map((project,index)=>({
      '@type':'CreativeWork',
      '@id':siteUrl+'#project-'+(index+1),
      name:project.title,
      description:project.description,
      url:absolute(project.href),
    })),
  };
  return `<script type="application/ld+json">${JSON.stringify(profile).replace(/</g,'\\u003c')}</script>`;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[char]!));
}

// typographer's apostrophes, done here so the data stays plain
const curly=(value:string)=>value.replace(/(\w)'(\w)/g,'$1’$2').replace(/ '(\d)/g,' ’$1').replace(/'/g,'’');
const text=(value:string)=>escapeHtml(curly(value)).replace(/ KB/g,'&nbsp;KB').replace(/ &amp; /g,'&nbsp;&amp;&nbsp;');

const link=(href:string,label:string,className='')=>{
  const away=/^https?:/.test(href);
  return `<a${className ? ` class="${className}"` : ''} href="${escapeHtml(href)}"${away ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`;
};

function section(index:number,label:string,body:string,id=label.toLowerCase()):string {
  return `<section class="row" id="${id}" style="--i:${index}" aria-labelledby="${id}-label"><h2 id="${id}-label">${label}</h2><div class="cell">${body}</div></section>`;
}

// each letter floats on its own beat; screen readers get the plain name
function wave(name:string):string {
  let n=0;
  return `<span aria-hidden="true">${name.split(' ').map(word=>`<span class="word">${[...word].map(char=>`<span class="ch" style="--c:${n++}"><span>${char}</span></span>`).join('')}</span>`).join(' ')}</span>`;
}

// a word with a small card that opens on hover or focus
const peek=(kind:string,label:string,href?:string)=>href
  ? `<a class="peek" data-peek="${kind}" href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`
  : `<span class="peek" data-peek="${kind}" tabindex="0">${label}</span>`;

const templates=`<template id="peek-map"><div class="map"><img class="tiles" src="/peek/hoboken-map.webp" alt="" width="1000" height="500"><span class="pin"><img class="me" src="/peek/me.webp" alt="" width="44" height="44"></span></div></template>`;

// the game logos sit right in the sentence, next to their names
const logo=(src:string,label:string,kind:string,tile=false)=>`<span class="logo-word ${kind}"><img class="logo${tile ? ' tile' : ''}" src="${src}" alt="" width="16" height="16">${label}</span>`;

// the newest post and project; when they're the same thing it only shows once
function latest():string {
  const post=posts[0], project=projects[0];
  const items=[
    ...(post ? [{href:postPath(post),title:escapeHtml(post.title),end:`<time class="end" datetime="${post.date}">${longDate(post.date)}</time>`}] : []),
    {href:project.href,title:text(project.title),end:''},
  ].filter((item,index,all)=>all.findIndex(other=>other.href===item.href)===index);
  return `<ul class="list posts">${items.map(item=>`<li class="item"><span class="name">${link(item.href,item.title)}</span>${item.end}</li>`).join('')}</ul>`;
}

function home():string {
  const roles=work.map(role=>`<li class="item"><span class="name"><img class="work-logo" src="${role.logo.src}" alt="" width="${role.logo.width}" height="${role.logo.height}" style="height:${role.logo.shown}px">${text(role.name)}<span class="note">, ${text(role.note)}</span></span></li>`).join('');
  return `<h1 tabindex="-1" class="title signature" style="--i:0" aria-label="Zidan Kazi">${wave('Zidan Kazi')}</h1>
<div class="intro rise" style="--i:1"><p>I’m a junior at ${link('https://www.stevens.edu/','Stevens Institute of Technology')} studying Computer Science and Math. I’m currently in ${peek('map','Hoboken,&nbsp;NJ','https://maps.apple.com/?q=Hoboken,%20NJ')}.</p></div>
${section(2,'Work',`<ul class="list roles">${roles}</ul>`)}
${section(3,'Latest',latest())}
${section(4,'Outside',`<p class="soft">I like trying new foods. I play ${logo('/logos/league.png','League of Legends','league')}, and used to be <span class="sheen gold">Challenger</span> (top 300 out of 3,000,000). I also collect ${logo('/logos/cs2.jpg','CS2 skins','cs',true)}; right now I have a FN <span class="sheen steel">Damascus Steel Karambit</span> and MW Snow Leopards.</p>`)}
${section(5,'Listening',`<div id="now-playing" class="listening" aria-live="polite"><p class="soft">I listen to a lot of music.</p></div>`)}
${section(6,'Elsewhere',`<ul class="list"><li class="item"><span class="name">${link('https://github.com/zidankazi','GitHub')}<span class="note">, ${link('https://github.com/zidankazi','@zidankazi','handle')}</span></span></li><li class="item"><span class="name">${link('https://monkeytype.com/profile/zidankazi','Monkeytype')}<span class="note">, ${link('https://monkeytype.com/profile/zidankazi','zidankazi','handle')}</span></span></li><li class="item"><span class="name"><a href="mailto:hi@zidankazi.com">Email</a><span class="note">, <button type="button" class="copy" data-copy="hi@zidankazi.com" aria-label="Copy email address"><span class="copy-text">hi@zidankazi.com</span><span class="copy-done" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5l3.2 3L13 4.5"/></svg>Copied</span></button></span></span></li></ul>`)}
${templates}`;
}

function projectsPage():string {
  const list=projects.map((project,index)=>`<li class="item" data-project="${index}"><span class="name">${link(project.href,text(project.title))}<span class="note">, ${text(project.blurb)}</span></span>${project.code ? link(project.code,'code','end') : link(project.href,'site','end')}</li>`).join('');
  return `<h1 tabindex="-1" class="title" style="--i:0">Projects</h1>
<div class="rise" style="--i:1"><ul class="list projects">${list}</ul></div>
${section(2,'Activity',`<div id="github-activity" aria-label="GitHub contributions" aria-busy="true"><div class="calendar-scroll"><div class="calendar-grid calendar-skeleton" aria-hidden="true">${'<span></span>'.repeat(371)}</div></div><p class="calendar-caption soft">&nbsp;</p></div>`)}`;
}

function writingPage():string {
  const list=posts.map(post=>`<li class="item"><span class="name">${link(postPath(post),escapeHtml(post.title))}${post.draft ? '<span class="draft">draft</span>' : ''}</span><time class="end" datetime="${post.date}">${longDate(post.date)}</time></li>`).join('');
  return `<h1 tabindex="-1" class="title" style="--i:0">Writing</h1>
<div class="rise" style="--i:1">${posts.length ? `<ul class="list posts">${list}</ul>` : '<p class="soft">Nothing here yet.</p>'}</div>`;
}

function postPage(post:Post):string {
  const index=posts.indexOf(post), newer=posts[index-1], older=posts[index+1];
  const pager=newer || older ? `<nav class="pager rise" style="--i:2" aria-label="More writing">${older ? `<a href="${postPath(older)}" rel="prev"><span class="soft">Older</span>${escapeHtml(older.title)}</a>` : '<span></span>'}${newer ? `<a href="${postPath(newer)}" rel="next"><span class="soft">Newer</span>${escapeHtml(newer.title)}</a>` : ''}</nav>` : '';
  return `<article><header class="post-head rise" style="--i:0"><h1 tabindex="-1" class="title">${escapeHtml(post.title)}</h1><p class="meta"><time datetime="${post.date}">${longDate(post.date)}</time><span aria-hidden="true">·</span>${post.minutes} min read${post.draft ? '<span class="draft">draft</span>' : ''}</p></header><div class="prose rise" style="--i:1">${post.html}</div></article>${pager}`;
}

const pages=[['/','About'],['/writing','Writing'],['/projects','Projects']] as const;
const fonts='https://fonts.googleapis.com/css2?family=Fragment+Mono&family=Newsreader:ital,opsz,wght@1,6..72,200..800&family=Schibsted+Grotesk:ital,wght@0,400..600;1,400&display=swap';

// the intro animation plays once per visit; moving between pages crossfades instead
const boot=`<script>(()=>{const h=document.documentElement;if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;h.classList.add('motion');try{if(!sessionStorage.getItem('seen')){h.classList.add('enter');sessionStorage.setItem('seen','1')}}catch{h.classList.add('enter')}})()</script>`;

function shell(path:string,title:string,description:string,body:string,script:string,stylesheet:string):string {
  const canonical=siteUrl+path.slice(1);
  const nav=pages.map(([href,label])=>{
    const here=href==='/' ? path==='/' : path===href || path.startsWith(href+'/');
    return `<a href="${href}"${here ? ` aria-current="${path===href ? 'page' : 'true'}"` : ''}>${here ? '<span class="nav-dot" aria-hidden="true"></span>' : ''}${label}</a>`;
  }).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#ffffff"><title>${title}</title><meta name="description" content="${escapeHtml(description)}"><link rel="canonical" href="${canonical}">${path==='/' ? `<link rel="alternate" type="text/html" href="${siteUrl}profile" title="Text portfolio">${structuredData()}` : ''}${readerLinks()}<meta property="og:title" content="${title}"><meta property="og:description" content="${escapeHtml(description)}"><meta property="og:type" content="${path.startsWith('/writing/') ? 'article' : 'website'}"><meta property="og:url" content="${canonical}"><link rel="icon" href="/favicon.ico"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/manifest.webmanifest"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="${fonts}"><link rel="stylesheet" href="${stylesheet}">${boot}<script src="/shared/nav.js"></script><script type="module" src="${script}"></script></head><body><div class="shell"><nav class="nav" aria-label="Pages"><div class="links">${nav}</div><p class="clock"><time id="clock">&nbsp;</time></p></nav><main>${body}</main></div></body></html>`;
}

export function page(path:string,script:string,stylesheet:string):string | null {
  if (path==='/') return shell(path,'Zidan Kazi',blurb,home(),script,stylesheet);
  if (path==='/projects') return shell(path,'Projects · Zidan Kazi','Things Zidan Kazi has built.',projectsPage(),script,stylesheet);
  if (path==='/writing') return shell(path,'Writing · Zidan Kazi','Writing by Zidan Kazi.',writingPage(),script,stylesheet);
  const post=posts.find(post=>!post.href && '/writing/'+post.slug===path);
  if (post) return shell(path,`${escapeHtml(post.title)} · Zidan Kazi`,post.description || post.title,postPage(post),script,stylesheet);
  return null;
}

export function feed():string {
  const items=posts.filter(post=>!post.draft).map(post=>`<item><title>${escapeHtml(post.title)}</title><link>${absolute(postPath(post))}</link><guid>${absolute(postPath(post))}</guid><pubDate>${new Date(post.date+'T12:00:00Z').toUTCString()}</pubDate>${post.description ? `<description>${escapeHtml(post.description)}</description>` : ''}</item>`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Zidan Kazi</title><link>${siteUrl}writing</link><description>Writing by Zidan Kazi.</description>${items}</channel></rss>\n`;
}

// plain html for readers that skip scripts and styles; canonical stays on the main page
export function profileDocument():string {
  const body=story.map(paragraph=>`<p>${escapeHtml(paragraph)}</p>`).join('\n');
  const list=projects.map(project=>`<li><a href="${escapeHtml(project.href)}">${escapeHtml(project.title)}</a>: ${escapeHtml(project.description)}</li>`).join('\n');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Zidan Kazi · text portfolio</title><meta name="description" content="${blurb}"><link rel="canonical" href="${siteUrl}">${readerLinks()}${structuredData()}</head><body><main><h1>Zidan Kazi</h1>${body}<p>${escapeHtml(outside)}</p><h2>Projects</h2><ul>${list}</ul><p><a href="mailto:hi@zidankazi.com">Email</a> / <a href="https://github.com/zidankazi">GitHub</a> / <a href="/">Main site</a></p></main></body></html>`;
}

export const manifest = {
  name: 'Zidan Kazi', short_name: 'Zidan Kazi', start_url: '/', display: 'standalone',
  background_color: '#ffffff', theme_color: '#ffffff',
  icons: [{src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png'}, {src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png'}],
};
