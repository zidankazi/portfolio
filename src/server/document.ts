import {projects} from '../shared/projects.js';
import {about,outside,story,work} from '../shared/bio.js';

export const siteUrl='https://www.zidankazi.com/';
const description='Zidan Kazi studies Computer Science and Math at Stevens. Projects, work, and links.';

export function llmsText():string {
  return `# Zidan Kazi

> ${about}

## Portfolio

- [Profile and projects](${siteUrl}profile.md): Biography, work, project descriptions, and project links in Markdown. Generated from the same content as the website.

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
  return `# Zidan Kazi\n\n${story.join('\n\n')}\n\n${outside}\n\n## Projects\n\n${list}\n\n## Contact\n\n[Email](mailto:hi@zidankazi.com) / [GitHub](https://github.com/zidankazi)\n`;
}

function readerLinks():string {
  return `<link rel="describedby" type="text/plain" href="${siteUrl}llms.txt"><link rel="alternate" type="text/markdown" href="${siteUrl}profile.md" title="Portfolio in Markdown">`;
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

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[char]!));
}

// typographer's apostrophes and quotes, done once here so the data stays plain
const curly=(value:string)=>value.replace(/(\w)'(\w)/g,'$1’$2').replace(/ '(\d)/g,' ’$1').replace(/'/g,'’');
const text=(value:string)=>escapeHtml(curly(value)).replace(/ KB/g,'&nbsp;KB').replace(/ &amp; /g,'&nbsp;&amp;&nbsp;');

const link=(href:string,label:string,className='')=>{
  const outside=/^https?:/.test(href);
  return `<a${className ? ` class="${className}"` : ''} href="${escapeHtml(href)}"${outside ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`;
};

function section(index:number,label:string,body:string,id=label.toLowerCase()):string {
  return `<section class="row" id="${id}" style="--i:${index}" aria-labelledby="${id}-label"><h2 id="${id}-label">${label}</h2><div class="cell">${body}</div></section>`;
}

function home():string {
  const roles=work.map(role=>`<li class="item"><span class="name">${role.href ? link(role.href,text(role.name)) : text(role.name)}<span class="note">, ${text(role.note)}</span></span><span class="end">${role.role}</span>${role.detail ? `<span class="detail" aria-label="Clients">${text(role.detail)}</span>` : ''}</li>`).join('');
  const list=projects.map((project,index)=>`<li class="item" data-project="${index}"><span class="name">${link(project.href,text(project.title))}<span class="note">, ${text(project.blurb)}</span></span>${project.code ? link(project.code,'code','end') : `<span class="end" aria-hidden="true"></span>`}</li>`).join('');
  return `<header class="top" style="--i:0"><h1>Zidan Kazi</h1><p class="clock" aria-label="Local time in Hoboken"><span>Hoboken</span> <time id="clock" datetime="">--:--</time></p></header>
${section(1,'About',`<p>${text(about)}</p>`)}
${section(2,'Work',`<ul class="list">${roles}</ul>`)}
${section(3,'Projects',`<ul class="list projects">${list}</ul>`)}
${section(4,'Outside',`<p class="soft">${text(outside)}</p>`)}
${section(5,'Activity',`<div id="github-activity" aria-label="GitHub contributions" aria-busy="true">${calendarSkeleton()}</div>`)}
${section(6,'Listening',`<p id="now-playing" class="listening" aria-live="polite"><span class="soft">Checking Spotify…</span></p>`)}
${section(7,'Elsewhere',`<ul class="list"><li class="item"><span class="name">${link('https://github.com/zidankazi','GitHub')}<span class="note">, @zidankazi</span></span></li><li class="item"><span class="name">${link('https://monkeytype.com/profile/zidankazi','Monkeytype')}<span class="note">, zidankazi</span></span></li><li class="item"><span class="name"><a href="mailto:hi@zidankazi.com">Email</a><span class="note">, <button type="button" class="copy" data-copy="hi@zidankazi.com" aria-label="Copy email address"><span class="copy-text">hi@zidankazi.com</span><span class="copy-done" aria-hidden="true">Copied</span></button></span></span></li></ul>`)}`;
}

function calendarSkeleton():string {
  return `<div class="calendar-scroll"><div class="calendar-grid calendar-skeleton" aria-hidden="true">${'<span></span>'.repeat(371)}</div></div><p class="calendar-caption soft">&nbsp;</p>`;
}

const fonts='https://fonts.googleapis.com/css2?family=Fragment+Mono&family=Schibsted+Grotesk:ital,wght@0,400..600;1,400&display=swap';

export function document(script: string, stylesheet: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#ffffff"><title>Zidan Kazi</title><meta name="description" content="${description}"><link rel="canonical" href="${siteUrl}"><link rel="alternate" type="text/html" href="${siteUrl}profile" title="Text portfolio">${readerLinks()}${structuredData()}<meta property="og:title" content="Zidan Kazi"><meta property="og:description" content="${description}"><meta property="og:type" content="website"><meta property="og:url" content="${siteUrl}"><link rel="icon" href="/favicon.ico"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/manifest.webmanifest"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="${fonts}"><link rel="stylesheet" href="${stylesheet}"><script>if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('motion')</script><script type="module" src="${script}"></script></head><body><main>${home()}</main></body></html>`;
}

// plain html for readers that skip scripts and styles; canonical stays on the main page
export function profileDocument():string {
  const body=story.map(paragraph=>`<p>${escapeHtml(paragraph)}</p>`).join('\n');
  const list=projects.map(project=>`<li><a href="${escapeHtml(project.href)}">${escapeHtml(project.title)}</a>: ${escapeHtml(project.description)}</li>`).join('\n');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Zidan Kazi · text portfolio</title><meta name="description" content="${description}"><link rel="canonical" href="${siteUrl}">${readerLinks()}${structuredData()}</head><body><main><h1>Zidan Kazi</h1>${body}<p>${escapeHtml(outside)}</p><h2>Projects</h2><ul>${list}</ul><p><a href="mailto:hi@zidankazi.com">Email</a> / <a href="https://github.com/zidankazi">GitHub</a> / <a href="/">Main site</a></p></main></body></html>`;
}

export const manifest = {
  name: 'Zidan Kazi', short_name: 'Zidan Kazi', start_url: '/', display: 'standalone',
  background_color: '#ffffff', theme_color: '#ffffff',
  icons: [{src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png'}, {src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png'}],
};
