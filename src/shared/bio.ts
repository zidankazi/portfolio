export const about="I'm a junior at Stevens Institute of Technology studying Computer Science and Math.";

// logos are drawn at the given height; a thin mark needs more of it than a dense one to look the same size
export type Role={name:string;title:string;when:string;note:string;logo:{src:string;width:number;height:number;shown:number}};
export const work:Role[]=[
  {name:'Mavri',title:'founding engineer',when:'2026 – now',note:'infrastructure for creative agencies, and fine‑tuning image models for their campaigns',logo:{src:'/logos/mavri.svg',width:56,height:44,shown:17}},
  {name:'Trenchant Analytics',title:'intern',when:'2025',note:'real‑time computer vision and augmented reality for military drones',logo:{src:'/logos/tac.svg',width:247,height:55,shown:9}},
];

// the long version, for llms.txt and the text page
export const story=[
  about,
  "Right now I'm building Mavri, where creative agencies run their client work: projects, production, review rounds, and approvals, all under the agency's own brand. We also fine-tune image models for their campaigns.",
  'I also co-founded Relic, a shared memory for teams and AI agents. It connects to the tools a company already uses and makes its decisions, conversations, and context easy to find.',
  'Before that, I interned at Trenchant Analytics, building drone software with real-time computer vision and augmented reality.',
];

export const outside="I like trying new foods. I play League of Legends, and used to be Challenger (top 300 out of 3,000,000). I also collect CS2 skins; right now I have a FN Damascus Steel Karambit and MW Snow Leopards.";
