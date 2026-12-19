import {projects} from '../shared/projects.js';
import {about,outside,story,work,type Role} from '../shared/bio.js';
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

// each letter of the name is its own element, to land and then float on its own beat; screen readers get the plain name
function wave(name:string):string {
  let n=0;
  return `<span aria-hidden="true">${name.split(' ').map(word=>`<span class="word">${[...word].map(char=>`<span class="ch" style="--c:${n++}"><span>${char}</span></span>`).join('')}</span>`).join(' ')}</span>`;
}

// the game logos sit right in the sentence, next to their names
const logo=(src:string,label:string,kind:string,tile=false)=>`<span class="logo-word ${kind}"><img class="logo${tile ? ' tile' : ''}" src="${src}" alt="" width="16" height="16">${label}</span>`;

// a company's mark rides in front of its name; the mark and the first word never split across lines
function named(role:Role):string {
  const [first,...rest]=role.name.split(' ');
  const mark=`<img class="mark" src="${role.logo.src}" alt="" width="${role.logo.width}" height="${role.logo.height}" style="height:${(role.logo.shown*0.052).toFixed(3)}em">`;
  return `<span class="nm"><span class="nb">${mark}${text(first)}</span>${rest.length ? ' '+text(rest.join(' ')) : ''}</span>`;
}

// a place to find me: the whole row is one link, and the arrow at its right edge says it leaves the site
const glyph=(path:string)=>`<svg viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
const arrow=glyph('<path d="M2.5 7.5l5-5M3.5 2.5h4v4"/>');
const elsewhere=(href:string,label:string,handle:string)=>`<li class="item"><a class="go" href="${href}" target="_blank" rel="noopener noreferrer"><span class="name"><span class="u">${label}</span><span class="note">, ${handle}</span></span><span class="end arrow" aria-hidden="true">${arrow}</span><span class="sr"> (opens in a new tab)</span></a></li>`;

function home():string {
  const [now,before]=work;
  const roles=work.map(role=>`<li class="item"><span class="name">${text(role.name)}<span class="note">, ${text(role.title)}</span></span><span class="end">${text(role.when)}</span></li>`).join('');
  return `<div class="say">I’m <h1 tabindex="-1" aria-label="Zidan Kazi">${wave('Zidan Kazi')}</h1>, a junior at ${link('https://www.stevens.edu/','Stevens Institute of Technology')} studying Computer Science and Math. I’m building ${named(now)}, ${text(now.note)}. Before that I interned at ${named(before)}, working on ${text(before.note)}.</div>
<div class="fine">
${section(1,'Work',`<ul class="list roles">${roles}</ul>`)}
${section(2,'Elsewhere',`<ul class="list">${elsewhere('https://github.com/zidankazi','GitHub','@zidankazi')}${elsewhere('https://monkeytype.com/profile/zidankazi','Monkeytype','zidankazi')}<li class="item"><a class="go copy" href="mailto:hi@zidankazi.com" data-copy="hi@zidankazi.com"><span class="name"><span class="u">Email</span><span class="note">, hi@zidankazi.com</span></span><span class="end swap" aria-hidden="true"><span class="copy-mail arrow">${arrow}</span><span class="copy-text">${glyph('<rect x="3.5" y="3.5" width="5" height="5" rx="1.2"/><path d="M6.5 1.5H2.7a1.2 1.2 0 0 0-1.2 1.2v3.8"/>')}</span><span class="copy-done"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5l3.2 3L13 4.5"/></svg>copied</span></span></a></li></ul>`)}
${section(3,'Outside',`<p class="soft">I like trying new foods. I play ${logo('/logos/league.png','League of Legends','league')}, and used to be <span class="sheen gold">Challenger</span> (top 300 out of 3,000,000). I also collect ${logo('/logos/cs2.jpg','CS2 skins','cs',true)}; right now I have a FN <span class="sheen steel">Damascus Steel Karambit</span> and MW Snow Leopards.</p>`)}
${section(4,'Listening',`<div id="now-playing" class="listening" aria-live="polite"><p class="soft">I listen to a lot of music.</p></div>`)}
</div>`;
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

// the intro animation plays when the site arrives fresh: on a first visit, after a new version
// goes out, and on a hard reload. the sign of that is the stylesheet having come over the network
// instead of out of the browser's cache (this script waits for the stylesheet, so its timing is
// known by now). ordinary loads, reloads and new tabs skip it, and moving between pages crossfades.
// if the browser won't say where the stylesheet came from, it plays once per tab instead
const boot=`<script>(()=>{const h=document.documentElement;h.classList.add('js');if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;h.classList.add('motion');let f;try{const e=performance.getEntriesByType('resource').find(e=>/\\/assets\\/site-[^/]*\\.css$/.test(e.name));if(e)f=e.transferSize>e.encodedBodySize}catch{}if(f===undefined)try{f=!sessionStorage.getItem('seen');sessionStorage.setItem('seen','1')}catch{f=true}if(f)h.classList.add('enter')})()</script>`;

function shell(path:string,title:string,description:string,body:string,script:string,stylesheet:string):string {
  const canonical=siteUrl+path.slice(1);
  const nav=pages.map(([href,label])=>{
    const here=href==='/' ? path==='/' : path===href || path.startsWith(href+'/');
    return `<a href="${href}"${here ? ` aria-current="${path===href ? 'page' : 'true'}"` : ''}>${here ? '<span class="nav-dot" aria-hidden="true"></span>' : ''}${label}</a>`;
  }).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#ffffff"><title>${title}</title><meta name="description" content="${escapeHtml(description)}"><link rel="canonical" href="${canonical}">${path==='/' ? `<link rel="alternate" type="text/html" href="${siteUrl}profile" title="Text portfolio">${structuredData()}` : ''}${readerLinks()}<meta property="og:title" content="${title}"><meta property="og:description" content="${escapeHtml(description)}"><meta property="og:type" content="${path.startsWith('/writing/') ? 'article' : 'website'}"><meta property="og:url" content="${canonical}"><link rel="icon" href="/favicon.ico"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/manifest.webmanifest"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="${fonts}"><link rel="stylesheet" href="${stylesheet}">${boot}<script src="/shared/nav.js"></script><script src="/shared/thorns.js" defer></script><script type="module" src="${script}"></script></head><body><div class="shell"><nav class="nav" aria-label="Pages"><div class="links">${nav}</div><p class="clock"><time id="clock">&nbsp;</time></p></nav><main>${body}</main></div></body></html>`;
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
