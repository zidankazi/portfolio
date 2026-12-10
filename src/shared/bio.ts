export const about="I'm a junior at Stevens Institute of Technology studying Computer Science and Math. I'm currently in Hoboken, NJ.";

export type Role={name:string;href?:string;note:string;role:string;detail?:string};
export const work:Role[]=[
  {name:'Mavri',note:'creative infrastructure for creative agencies and fine‑tuning image models',role:'Now'},
  {name:'Trenchant Analytics',note:'a pipeline turning drone footage into 3D terrain for tactical maps',role:'Intern'},
];

// the long version, for llms.txt and the text page
export const story=[
  about,
  "Right now I'm building Mavri, where creative agencies run their client work: projects, production, review rounds, and approvals, all under the agency's own brand. We also fine-tune image models for their campaigns.",
  'I also co-founded Relic, a shared memory for teams and AI agents. It connects to the tools a company already uses and makes its decisions, conversations, and context easy to find.',
  'Before that, I interned at Trenchant Analytics, on a defense pipeline that turns drone footage into 3D terrain for tactical maps.',
];

export const outside="I like trying new foods. I play League of Legends, and used to be Challenger (top 300 out of 3,000,000). I also collect CS2 skins; right now I have a FN Damascus Steel Karambit and MW Snow Leopards.";
