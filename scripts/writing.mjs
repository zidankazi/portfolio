import {Marked} from 'marked';
import {readdir,readFile} from 'node:fs/promises';

const slug=text=>text.toLowerCase().replace(/<[^>]+>/g,'').replace(/&[^;]+;/g,'').replace(/[^\w\s-]/g,'').trim().replace(/\s+/g,'-');
// straight quotes to curly ones, whether or not marked already escaped them
const curly=text=>text
  .replace(/(\w)(?:'|&#39;)(\w)/g,'$1’$2')
  .replace(/(^|[\s([—])(?:'|&#39;)/g,'$1‘').replace(/'|&#39;/g,'’')
  .replace(/(^|[\s([—])(?:"|&quot;)/g,'$1“').replace(/"|&quot;/g,'”')
  .replace(/ -- /g,' — ').replace(/\.\.\./g,'…');

const marked=new Marked({
  gfm:true,
  walkTokens(token) {
    if (token.type==='text' && !token.tokens) token.text=curly(token.text);
  },
  renderer:{
    heading({tokens,depth}) {
      const text=this.parser.parseInline(tokens), id=slug(text);
      return `<h${depth} id="${id}">${text}<a class="anchor" href="#${id}" aria-label="Link to this section">#</a></h${depth}>\n`;
    },
    link({href,title,tokens}) {
      const text=this.parser.parseInline(tokens);
      const away=/^https?:/.test(href) && !href.startsWith('https://www.zidankazi.com');
      return `<a href="${href}"${title ? ` title="${title}"` : ''}${away ? ' target="_blank" rel="noopener noreferrer"' : ''}>${text}</a>`;
    },
    image({href,title,text}) {
      return `<figure><img src="${href}" alt="${text}" loading="lazy">${title ? `<figcaption>${title}</figcaption>` : ''}</figure>`;
    },
  },
});

function split(source) {
  const match=/^---\n([\s\S]*?)\n---\n?/.exec(source);
  if (!match) return {meta:{},body:source};
  const meta=Object.fromEntries(match[1].split('\n').filter(Boolean).map(line=>{
    const at=line.indexOf(':');
    return [line.slice(0,at).trim(),line.slice(at+1).trim().replace(/^["']|["']$/g,'')];
  }));
  return {meta,body:source.slice(match[0].length)};
}

// every .md in content/writing becomes a post; drafts only show up in dev
export async function posts(drafts=false) {
  const dir='content/writing';
  const files=(await readdir(dir)).filter(file=>file.endsWith('.md'));
  const list=await Promise.all(files.map(async file=>{
    const {meta,body}=split(await readFile(`${dir}/${file}`,'utf8'));
    if (!meta.title || !/^\d{4}-\d{2}-\d{2}$/.test(meta.date ?? '')) throw new Error(`${file} needs a title and a yyyy-mm-dd date`);
    const words=body.split(/\s+/).filter(Boolean).length;
    return {slug:file.replace(/\.md$/,''),title:curly(meta.title),date:meta.date,description:meta.description ? curly(meta.description) : '',draft:meta.draft==='true',minutes:Math.max(1,Math.round(words/230)),html:marked.parse(body),...(meta.href ? {href:meta.href} : {})};
  }));
  return list.filter(post=>drafts || !post.draft).sort((a,b)=>b.date.localeCompare(a.date));
}
