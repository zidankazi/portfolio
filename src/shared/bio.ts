export const about="I'm a junior at Stevens Institute of Technology studying Computer Science and Math. I'm currently in Hoboken, NJ.";

export type Role={name:string;href?:string;note:string;role:string;detail?:string};
export const work:Role[]=[
  {name:'Mavri',note:'campaign visuals for Sephora and Tiffany & Co.',role:'Now'},
  {name:'Trenchant Analytics',note:'live drone vision in a HoloLens',role:'Intern'},
];

// the long version, for llms.txt and the text page
export const story=[
  about,
  "Right now I'm building Mavri. We use fine-tuned diffusion models to make campaign visuals for brands, with tools for production, feedback, and approvals. Some of our clients include Four Seasons, Nespresso, Sephora, and Tiffany & Co.",
  'I also co-founded Relic, a shared memory for teams and AI agents. It connects to the tools a company already uses and makes its decisions, conversations, and context easy to find.',
  'Before that, I interned at Trenchant Analytics, where I built military drone software that brought real-time computer vision, tactical maps, and augmented reality into HoloLens headsets.',
];

export const outside="I like trying new foods. I play League of Legends, and used to be Challenger (top 300 out of 3,000,000). I also collect CS2 skins; right now I have a FN Damascus Steel Karambit and MW Snow Leopards.";
