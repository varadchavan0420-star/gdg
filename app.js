const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const safe = u => /^https:\/\//.test(u) ? esc(u) : "";
const put = (sel, html) => { const el = $(sel); if (el) el.innerHTML = html; };
const colour = i => ["bg-blue","bg-red","bg-yellow","bg-green"][i % 4];
const sample = x => x.sample ? '<span class="tag sample">Sample</span>' : "";
const fmt = d => new Date(d).toLocaleString("en-IN", {timeZone:"Asia/Kolkata", day:"numeric", month:"short", year:"numeric", hour:"numeric", minute:"2-digit"});
const when = e => e.noTime ? new Date(e.start).toLocaleDateString("en-IN",{timeZone:"Asia/Kolkata",day:"numeric",month:"short",year:"numeric"}) : fmt(e.start);
const status = e => Date.now() > new Date(e.end) ? "past" : Date.now() >= new Date(e.start) ? "live" : "upcoming";
const byStart = (a,b) => new Date(a.start) - new Date(b.start);

const page = document.body.dataset.page;
const NAV = [["index.html","Home","home"],["projects.html","Projects","projects"],["team.html","Team","team"],["competitions.html","Competitions","competitions"],["workshops.html","Workshops","workshops"]];
put("header", `<div class="wrap"><a class="brand" href="index.html" style="display:flex;gap:10px;align-items:center"><img src="logo.png" alt="" width="44" height="44" style="border-radius:10px"><span>GDG on Campus<small>Ramrao Adik Institute of Technology (RAIT)</small></span></a>
<nav>${NAV.map(([h,t,k]) => `<a href="${h}"${k===page?' aria-current="page"':""}>${t}</a>`).join("")}<a class="btn y" href="join.html">Join GDG</a></nav></div>`);

const socials = Object.entries(SITE.links).map(([n,u]) => safe(u) ? `<a class="btn" href="${safe(u)}" target="_blank" rel="noopener">${n}</a>` : `<span class="tag">${n}: soon</span>`).join("");
put("footer", `<div class="wrap"><h3>GDG on Campus RAIT</h3><p>A place for curious minds to connect, learn, and build together.</p><div class="row" style="margin-top:16px">${socials}</div></div>`);
put("#socials", socials);

function calendar(e){
  const d = t => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g,"");
  return "https://calendar.google.com/calendar/render?" + new URLSearchParams({action:"TEMPLATE", text:e.title, dates:d(e.start)+"/"+d(e.end), location:e.venue, details:e.about});
}
const eventCard = e => { const s = status(e); return `<article class="box card">
<div class="row"><span class="tag ${colour(e.type==="Workshop"?0:2)}">${esc(e.type)}</span>${s==="live"?'<span class="tag live">Live</span>':""}${sample(e)}</div>
<h3>${esc(e.title)}</h3><p><b>${when(e)}</b><br>${esc(e.venue)}</p><p>${esc(e.about)}</p>
${s==="past" ? '<span class="tag">Completed</span>' : `<a href="${esc(calendar(e))}" target="_blank" rel="noopener">Add to Google Calendar</a><button class="btn y" disabled>Registration opens soon</button>`}</article>`; };

function showEvents(sel, type){
  const list = SITE.events.filter(e => !type || e.type === type).sort(byStart);
  put(sel, [["live","Live now"],["upcoming","Upcoming"],["past","Past"]].map(([k,t]) => {
    const g = list.filter(e => status(e) === k);
    if (k === "past") g.reverse();
    if (!g.length) return k === "upcoming" ? `<h3 style="margin-top:28px">Upcoming</h3><p>New events will be announced soon.</p>` : "";
    return `<h3 style="margin-top:28px">${t}</h3><div class="grid">${g.map(eventCard).join("")}</div>`;
  }).join(""));
}

const initials = n => n.split(/\s+/).map(w => w[0]).slice(0,2).join("").toUpperCase();
const person = (m,i) => `<article class="box person"><div class="face ${colour(i)}">${m.photo?`<img src="${esc(m.photo)}" alt="${esc(m.name)}">`:esc(initials(m.name))}</div>
<h3>${esc(m.name)}</h3><p>${esc(m.role)}</p>${sample(m)}
<p>${[["LinkedIn",m.linkedin]].filter(l=>safe(l[1])).map(l=>`<a href="${safe(l[1])}" target="_blank" rel="noopener">${l[0]}</a>`).join(" · ")}</p></article>`;
const group = g => SITE.team.filter(m => m.group === g);
put("#leaders", group("Leadership").map(person).join(""));
put("#team", [["Joint Core","Joint Core (JC)"],["Core team","Core team"],["Member","Members"]].filter(([g])=>group(g).length)
  .map(([g,t]) => `<h2 style="margin-top:50px">${t}</h2><div class="grid people">${group(g).map(person).join("")}</div>`).join(""));

put("#projects", SITE.projects.map((p,i) => `<article class="box card"><div class="row"><span class="tag ${colour(i)}">${esc(p.tag)}</span>${sample(p)}</div>
<h3>${esc(p.title)}</h3><p>${esc(p.about)}</p>${safe(p.link)?`<a class="btn" href="${safe(p.link)}" target="_blank" rel="noopener">View project</a>`:""}</article>`).join(""));

if (page === "workshops") showEvents("#events","Workshop");
if (page === "competitions") showEvents("#events","Competition");
if (page === "home") {
  showEvents("#events");
  const t = SITE.stats;
  put("#stats", [[t.upcoming,"Upcoming events","bg-blue"],[t.hosted,"Events hosted","bg-green"],[t.workshops,"Workshops","bg-yellow"],[t.team,"Team members","bg-red"]]
    .map(([n,l,c]) => `<div class="${c}"><b>${esc(n)}</b>${l}</div>`).join(""));
  const tick = () => {
    const e = SITE.events.filter(e => status(e) !== "past").sort(byStart)[0];
    const target = new Date(e ? e.start : SITE.nextDate);
    const s = Math.floor((target - Date.now())/1000);
    const clock = s > 0 ? `${Math.floor(s/86400)}d ${Math.floor(s/3600)%24}h ${Math.floor(s/60)%60}m ${s%60}s` : e ? "Happening now" : "Date to be announced";
    put("#next", `<span class="tag">Upcoming event</span>
    ${e ? `<h3 style="margin:12px 0 4px">${esc(e.title)}</h3><p>${esc(e.venue)} · ${when(e)}</p>` : ""}
    <p style="font:800 2rem 'Bricolage Grotesque',sans-serif;margin-top:10px">${clock}</p>
    ${!e && s > 0 ? "<p>Tentative date</p>" : ""}`);
  };
  tick(); setInterval(tick, 1000);
}
const foot = $("footer .wrap");
if (foot) foot.insertAdjacentHTML("beforeend", '<p style="margin-top:16px"><a href="privacy.html">Privacy</a></p>');
document.head.insertAdjacentHTML("beforeend", '<link rel="icon" type="image/png" href="logo.png">');
