export type Project = {
  title: string;
  blurb: string;
  description: string;
  href: string;
  code?: string;
  preview: string;
  motion?: {type: 'video' | 'gif'; src: string};
  size: [number, number];
};

export const projects: Project[] = [
  {title: 'Relic', blurb: 'shared memory for teams and AI agents', description: "A shared memory for teams and AI agents. It connects to the tools a company already uses and answers agent queries over MCP, with a source behind every fact. I co-founded it.", href: 'https://tryrelic.io', preview: '/projects/relic-loop-poster.webp', size: [840, 487], motion: {type: 'video', src: '/projects/relic-loop.mp4'}},
  {title: 'Inkling', blurb: 'a 29 KB model that highlights any language', description: 'A learned syntax highlighter. A 29 KB model reads code in any language and labels each token, running in the browser on the GPU.', href: '/inkling/', code: 'https://github.com/zidankazi/inkling', preview: '/projects/inkling.webp', size: [560, 294]},
  {title: 'Roster', blurb: 'a terminal multiplexer for Claude Code agents', description: 'Terminal multiplexer for Claude Code agents. Run several in real panes and see which one is blocked, working, or done, plus the exact prompt each one is waiting on.', href: 'https://roster-dev.vercel.app', code: 'https://github.com/zidankazi/roster', preview: '/projects/roster-demo-poster.webp', size: [840, 487], motion: {type: 'video', src: '/projects/roster-demo.mp4'}},
  {title: 'Hide and seek', blurb: 'self-play agents that learn to use tools', description: "Multi-agent hide and seek trained with self-play PPO, reproducing the emergent tool use from OpenAI's 2019 paper.", href: 'https://github.com/zidankazi/hide-and-seek', preview: '/projects/hide-and-seek.webp', size: [465, 560], motion: {type: 'gif', src: '/projects/hide-and-seek.gif'}},
  {title: 'Sponge', blurb: 'coding interview practice, built in 24 hours', description: "Gamified, AI-assisted coding interview practice. Built in 24 hours at QuackHacks '26.", href: 'https://github.com/zidankazi/sponge', preview: '/projects/sponge.webp', size: [840, 416]},
  {title: 'Zilean', blurb: 'a focus tracker that keeps your data on your machine', description: 'Privacy-first productivity agent that tracks your digital context to measure focus without sending data to the cloud.', href: 'https://zilean.app', preview: '/projects/zilean.webp', size: [840, 473]},
  {title: 'Sage', blurb: 'Grok in your iMessage group chats', description: "iMessage with xAI's Grok, bringing live internet access to group chats.", href: 'https://github.com/zidankazi/sage', preview: '/projects/sage-thinking-poster.webp', size: [366, 800], motion: {type: 'video', src: '/projects/sage-thinking.mp4'}},
  {title: 'Orbital', blurb: 'a satellite tracker that draws Earth in ASCII', description: 'Real-time satellite tracker for the terminal. Renders Earth as a 3D ASCII globe and tracks satellites with live SGP4 orbits.', href: 'https://github.com/zidankazi/orbital', preview: '/projects/orbital.webp', size: [840, 486], motion: {type: 'gif', src: '/projects/orbital.gif'}},
];
