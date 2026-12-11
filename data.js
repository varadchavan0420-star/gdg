// ALL website content lives here. Replace the samples, set sample:false on real items.
const SITE = {
  // Paste real links. An empty link shows as "soon".
  links: { WhatsApp:"https://chat.whatsapp.com/JAaFELYdvmQInaFJqO2IHr", LinkedIn:"https://www.linkedin.com/company/developer-student-club-rait", Instagram:"https://www.instagram.com/gdg.rait", "GDG India on YouTube":"https://youtube.com/@gdgindia" },

  // type: "Workshop", "Competition", "Speaker session" or "Event". Times are India time.
  // noTime:true shows only the date. Source: official GDG on Campus RAIT page.
  events: [
    {type:"Workshop", title:"Prompt. Build. Ship.", venue:"", start:"2026-09-12T10:00+05:30", end:"2026-09-12T17:00+05:30", noTime:true, about:"AI-powered web development workshop."},
    {type:"Speaker session", title:"Speaker Session with Mr. Gaurav Jagavkar", venue:"RAIT, Nerul", start:"2026-03-06T11:00+05:30", end:"2026-03-06T18:00+05:30", about:"An Architect Manager at Google on career growth, problem-solving and leadership."},
    {type:"Competition", title:"RAIT CTF", venue:"RAIT, Navi Mumbai", start:"2026-01-31T10:00+05:30", end:"2026-02-01T19:00+05:30", about:"National-level Capture The Flag, co-organised by GDG RAIT."},
    {type:"Event", title:"Tech Winter Break", venue:"", start:"2024-12-22T10:00+05:30", end:"2024-12-22T17:00+05:30", noTime:true, about:"GDG on Campus RAIT winter event."},
    {type:"Workshop", title:"Build With AI", venue:"Online", start:"2024-11-09T10:00+05:30", end:"2024-11-09T17:00+05:30", about:"Hands-on AI with Gemini 1.5."},
    {type:"Competition", title:"Hacktoberfest 2024", venue:"RAIT, Nerul", start:"2024-10-05T09:30+05:30", end:"2024-10-06T17:00+05:30", about:"Two days of open-source contribution and team coding challenges."},
    {type:"Workshop", title:"Cyber Security Workshop", venue:"RAIT, Nerul", start:"2024-09-29T10:00+05:30", end:"2024-09-29T17:00+05:30", about:"Hands-on web security and cybercrime basics."}
  ],

  // Shown in the top box when no real upcoming event is listed above.
  nextDate: "2027-01-08T16:00+05:30",

  // Numbers in the stats strip.
  stats: {upcoming:"0", hosted:"7+", workshops:"3+", team:"10+"},

  // tag examples: Web, App, AI & ML. link can stay empty.
  projects: [
    {title:"Project name", tag:"Web", about:"One or two lines on what it does and who built it.", link:"", sample:true},
    {title:"Project name", tag:"AI & ML", about:"One or two lines on what it does and who built it.", link:"", sample:true},
    {title:"Project name", tag:"App", about:"One or two lines on what it does and who built it.", link:"", sample:true}
  ],

  // group: "Leadership", "Joint Core", "Core team" or "Member". photo example: "photos/asha.jpg"
  team: [
    {name:"Kritika Negi", group:"Leadership", role:"On Campus Lead", photo:"", linkedin:""},
    {name:"Akshat Jalan", group:"Leadership", role:"Organizer", photo:"", linkedin:""},
    {name:"Pranav Kumar", group:"Leadership", role:"Organizer", photo:"", linkedin:""},
    {name:"Shreya Vojjala", group:"Leadership", role:"Organizer", photo:"", linkedin:""}
  ]
};
