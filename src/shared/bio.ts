export const about="I'm a junior at Stevens Institute of Technology studying Computer Science and Math. I live in Hoboken, New Jersey.";

export type Role={name:string;href?:string;note:string;role:string;detail?:string};
export const work:Role[]=[
  {name:'Mavri',note:'diffusion models for brand campaigns',role:'Now',detail:'Four Seasons, Nespresso, Sephora, Tiffany & Co.'},
  {name:'Relic',href:'https://tryrelic.io',note:'shared memory for teams and AI agents',role:'Co-founder'},
  {name:'Trenchant Analytics',note:'drone software for HoloLens',role:'Intern'},
];

// the long version, for llms.txt and the text page
export const story=[
  about,
  "Right now I'm building Mavri. We use fine-tuned diffusion models to make campaign visuals for brands, with tools for production, feedback, and approvals. Some of our clients include Four Seasons, Nespresso, Sephora, and Tiffany & Co.",
  'I also co-founded Relic, a shared memory for teams and AI agents. It connects to the tools a company already uses and makes its decisions, conversations, and context easy to find.',
  'Before that, I interned at Trenchant Analytics, where I built military drone software that brought real-time computer vision, tactical maps, and augmented reality into HoloLens headsets.',
];

export const outside="I like trying new foods. I play League of Legends, and used to be Challenger (top 300 out of 3,000,000). I also collect CS2 skins; right now I have a FN Damascus Steel Karambit and MW Snow Leopards.";
