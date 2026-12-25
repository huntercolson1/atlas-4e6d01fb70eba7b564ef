"use strict";
const arr = (x) => (Array.isArray(x) ? x : x ? [x] : []);
const txt = (x) =>
  arr(x)
    .map((z) => (z && typeof z === "object" ? Object.values(z).join(", ") : z))
    .filter(Boolean)
    .join(" · ");
const ptag = (s, c = "prose") => (txt(s) ? `<p class="${c}">${esc(txt(s))}</p>` : "");
const facts = (d) =>
  `<dl class="facts">${Object.entries(d)
    .filter(([, v]) => txt(v))
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(txt(v))}</dd></div>`)
    .join("")}</dl>`;
const section = (title, body) => (body ? `<section class="block"><h2>${title}</h2>${body}</section>` : "");
const ext = (url, s) =>
  /^https?:\/\/[^\s]+$/i.test(url)
    ? `<a class="text" target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(s)} ↗</a>`
    : "";
const shots = (fn) => DATA.archive.map((x, i) => (fn(x) ? scan(i) : "")).join("");
const ref = (k) => byKey[k]?.id || (/^ahn-\d+$/.test(k) ? +k.slice(4) : 0);
const linkedPeople = (keys) =>
  people([
    ...new Set(
      arr(keys)
        .map(ref)
        .filter((i) => P[i]),
    ),
  ]);
const inBranch = ["Family", "Colson", "Knight", "Dills", "Marksberry", "Additional"].filter((b) =>
  [...DATA.people, ...DATA.sources, ...DATA.hypotheses, ...DATA.logs].some((x) => x.branch === b),
);
const branchLabel = (x) => (x === "Additional" ? "Follow-up" : x);
const notes = (h, i) =>
  `<article class="entry"><div><h2><a href="#records/question/${i}">${esc(h.title)}</a></h2>${ptag([branchLabel(h.branch), sentence(h.status)], "soft")}</div><div>${ptag(h.description)}${ptag(h.resolution_notes)}${h.next_steps ? "<h3>What to look for</h3>" + ptag(h.next_steps) : ""}${sourceFold([...arr(h.supporting_sources), ...arr(h.contradicting_sources)])}</div>${linkedPeople(h.target_key)}</article>`;
const otherMatches = (q) =>
  q
    ? DATA.collateral.flatMap((a, i) =>
        norm(a.name).includes(norm(q))
          ? [{ code: "c" + i, url: "#people/relative/" + i, name: a.name, label: esc(a.relation) }]
          : [],
      )
    : [];
function alsoNamed(q) {
  const words = norm(q).split(/\s+/).filter(Boolean);
  if (!words.length || q.length < 3) return [];
  const has = (s) => {
    const t = norm(s);
    return words.every((w) => t.includes(w));
  };
  const found = [];
  function suggest(code, url, title, label) {
    found.push({ code, url, name: title, label: esc(label) });
  }
  DATA.hypotheses.forEach((h, i) => {
    if (has([h.title, h.description, h.resolution_notes]))
      suggest("q" + i, "#records/question/" + i, h.title, "Research question · " + sentence(h.status));
  });
  DATA.collateral.forEach((c, i) => {
    if (!norm(c.name).includes(norm(q)) && has([c.name, c.notes, c.relation]))
      suggest("r" + i, "#people/relative/" + i, c.name, "Mentioned in family notes");
  });
  DATA.sources.forEach((s, i) => {
    if (has([s.title, s.summary, s.transcription]))
      suggest("s" + i, "#records/source/" + s.id, s.title, "Source · " + branchLabel(s.branch));
  });
  DATA.stories.forEach((s, i) => {
    if (has([s.title, s.paragraph1, s.paragraph2])) suggest("t" + i, "#stories/" + (i + 1), s.title, "Story");
  });
  return found;
}
const relative = (a, i) =>
  `<article class="entry"><div><h2><a href="#people/relative/${i}">${esc(a.name)}</a></h2>${ptag(a.birth_death, "soft")}</div><div>${ptag(a.relation)}${ptag(a.notes)}${sourceFold(arr(a.sources))}</div>${ptag(branchLabel(a.branch), "soft")}</article>`;
const storyLinks = (a) =>
  DATA.stories
    .map((s, i) =>
      s.people.includes(a.key) ? `<li><a href="#stories/${i + 1}">${esc(s.title)}</a></li>` : "",
    )
    .join("");
PAGES.person = (view, [, n]) => {
  const id = +n,
    a = P[id],
    child = P[id >> 1],
    color = id > 1 ? a.side : "m",
    l = DATA.links.find((x) => x.parent === a.key && x.child === child?.key);
  const marriages = DATA.marriages.filter((x) => [x.spouse1, x.spouse2].includes(a.key));
  const dates = (k) => [a[k + "_date"] || a[k + "_year"], a[k + "_place"]].filter(Boolean).join(", ");
  const pics = shots((s) => s.ids.some((i) => a.ahn_all.includes(i)));
  const qs = DATA.hypotheses
    .map((h, i) =>
      a.ahn_all.includes(ref(h.target_key))
        ? `<li><a href="#records/question/${i}">${esc(h.title)}</a></li>`
        : "",
    )
    .join("");
  const path = lineTo(id),
    weak = path.find((i) => !["Confirmed", "Highly probable"].includes(P[i].status));
  view.innerHTML = `<div class="split ${color}"><aside class="panel id ${color}"><h1 tabindex="-1">${esc(a.name)}</h1><p class="rel">${esc(fullRelation(a))}</p>${ptag(a.years, "vitals")}
 ${id > 1 ? `<div class="sure">${statusOf(a)}${weak ? ptag("The connection through " + P[weak].name + " remains uncertain.") : ""}</div>` : ""}
 <a class="seat" href="#family/${id}">${Chart.mini(id)}<span><svg aria-hidden="true" class="lucide lucide-network" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" > <rect x="16" y="16" width="6" height="6" rx="1" /> <rect x="2" y="16" width="6" height="6" rx="1" /> <rect x="9" y="2" width="6" height="6" rx="1" /> <path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3" /> <path d="M12 12V8" /> </svg>Show in tree</span></a>
 ${parentsOf(id).length && id > 1 ? `<a class="text" href="#branch/${id}">Explore this branch</a>` : ""}
 ${
   a.ahn_all.length > 1
     ? `<p>Appears twice in the tree. ${a.ahn_all
         .filter((k) => k !== id)
         .map((k) => `<a href="#person/${k}">See the other path</a>`)
         .join(" ")}</p>`
     : ""
 }</aside>
 <article class="main">${!a.supported ? ptag("Research lead. This account describes a possible ancestor.", "warning") : ""}${ptag(a.story, "story")}
 ${facts({ Born: dates("birth"), Died: dates("death"), Buried: a.burial_place, "Also known as": [...new Set([...arr(a.alt_names), a.birth_name, a.maiden_name].filter((x) => x && x !== a.name))], Work: a.occupations, Places: a.residences, Religion: a.religion, "Military service": a.military_service, Migration: a.immigration_info })}
 <div class="cols"><div>${section(
   "Family",
   (parentsOf(id).length
     ? "<h3>" +
       (parentsOf(id).every((i) => !P[i].supported)
         ? "Possible parents"
         : parentsOf(id).some((i) => !P[i].supported)
           ? "Parents and possible parents"
           : "Parents") +
       "</h3>" +
       people(parentsOf(id))
     : "") +
     marriages
       .map((m) => {
         const partner = ref(m.spouse1 === a.key ? m.spouse2 : m.spouse1);
         return `<h3>Marriage · ${esc(sentence(m.confidence))}</h3>${partner ? personLink(partner) : ""}${ptag([m.date || m.year, m.place])}${ptag(m.notes)}${sourceFold(m.sources)}`;
       })
       .join("") +
     (id === 1
       ? DATA.collateral
           .map((c, i) =>
             c.branch === "Family"
               ? `<p><a href="#people/relative/${i}">${esc(c.name)}</a> · ${esc(c.relation)}</p>`
               : "",
           )
           .join("")
       : ""),
 )}
 ${l ? section("Link to " + esc(first(child)), ptag(l.caution, "warning") + ptag(l.reasoning === a.story ? "" : l.reasoning) + ptag(l.conflicts === a.conflicts ? "" : l.conflicts) + sourceFold(l.sources)) : ""}
 ${section("In the records", ptag(a.historical_notes))}
 ${a.events.length ? section("Life events", `<ul class="events">${a.events.map((e) => `<li><b>${esc(e.year || "")}</b><div>${ptag([e.date || "", e.place], "soft")}${ptag(e.description || e.type)}${sourceFold(arr(e.sources))}</div></li>`).join("")}</ul>`) : ""}
 ${section("Questions and conflicts", ptag(a.conflicts) + ptag(a.outstanding_questions) + (qs ? `<ul class="links">${qs}</ul>` : ""))}
 </div><div>${section(a.supported ? "Family line" : "Proposed line", people(path))}${storyLinks(a) ? section("Stories", `<ul class="links">${storyLinks(a)}</ul>`) : ""}</div></div>
 ${pics ? section("Census pages", `<div class="gallery">${pics}</div>`) : ""}${section("Sources", sources(a.sources))}</article></div>`;
};
PAGES.stories = (view, [, number]) => {
  const all = DATA.stories,
    idx = all[+number - 1] ? +number - 1 : 0,
    t = all[idx],
    order = [3, ...all.map((_, i) => i).filter((i) => i !== 3)];
  const active = number ? idx : order[0],
    s = all[active],
    next = order[(order.indexOf(active) + 1) % order.length];
  const caution = s.people.some((k) => !byKey[k]?.supported) || [1, 2, 6].includes(active);
  const images = { 3: 1, 9: 13, 10: 10 };
  view.innerHTML = `<div class="split ${number ? "" : "index"}"><aside class="panel list"><h1>Stories</h1><ol class="tales">${order.map((i) => `<li><a href="#stories/${i + 1}" ${i === active ? 'aria-current="page"' : ""}><span class="date">${esc(branchLabel(all[i].branch))} · ${esc(all[i].date_span)}</span><span class="title">${esc(all[i].title)}</span></a></li>`).join("")}</ol></aside>
 <article class="main tale"><h1 tabindex="-1">${esc(s.title)}</h1>${ptag(s.date_span, "date")}${caution ? ptag("This story includes family accounts or proposed connections. The sources and open questions are listed in Records.", "warning") : ""}
 ${ptag(s.paragraph1, "story")}${images[active] != null ? scan(images[active]) : ""}${ptag(s.paragraph2, "story")}<div class="cols">${section("People", linkedPeople(s.people))}${section("Sources", sources(s.sources))}</div><div class="nextStory"><a href="#stories">All stories</a><a href="#stories/${next + 1}">Next story →</a></div></article></div>`;
  if (number && innerWidth > 699) {
    let el = $(".list"),
      a = $(".tales [aria-current]");
    el.scrollTop = Math.max(0, a.offsetTop - el.clientHeight / 3);
  }
};
const tabs = (heading, route, items, now) =>
  `<header class="sectionhead"><h1 tabindex="-1">${heading}</h1><nav aria-label="${heading}">${Object.entries(
    items,
  )
    .map(([k, v]) => `<a href="#${route}/${k}" ${now === k ? 'aria-current="page"' : ""}>${esc(v)}</a>`)
    .join("")}</nav></header>`;
const filters = {};
function browse(view, head, key, list, row, extra = "") {
  const state = (filters[key] ??= { q: "", branch: "", mode: "" });
  view.innerHTML = `<div class="wrap page">${head}<div class="searchline"><label>Search<input type="search" id="query" placeholder="Search this list" value="${esc(state.q)}"></label>${choice("filter", "Branch", [["", "All"], ...inBranch.filter((b) => list.some((a) => a.branch === b)).map((b) => [b, branchLabel(b)])], state.branch)}
 ${
   key === "tree"
     ? choice(
         "mode",
         "Evidence",
         [
           ["", "Everyone"],
           ["yes", "Supported"],
           ["no", "Leads"],
         ],
         state.mode,
       )
     : ""
 }<output></output></div>${extra}<div id="results"></div></div>`;
  const update = () => {
    const terms = norm(state.q).trim().split(/\s+/);
    let count = 0,
      gen = -1;
    let html = list
      .map((a, i) => {
        if (
          (state.branch && a.branch !== state.branch) ||
          (state.mode && a.supported !== (state.mode === "yes"))
        )
          return "";
        const text = norm(
          key === "tree"
            ? [
                a.name,
                a.short,
                a.birth_name,
                a.maiden_name,
                a.alt_names,
                a.birth_place,
                a.death_place,
                a.years,
                a.branch,
                a.residences,
                relation(a.id),
              ].join(" ")
            : JSON.stringify(Object.values(a)),
        );
        if (!terms.every((w) => text.includes(w))) return "";
        count++;
        let label = "";
        if (key === "tree" && gen !== a.generation) {
          gen = a.generation;
          label = `<h2 class="groupTitle">${GENS[gen]}</h2>`;
        }
        return label + row(a, i);
      })
      .join("");
    $("output", view).textContent = `${count} of ${list.length}`;
    $("#results", view).innerHTML = html || '<p class="none">No results. Try a different name or branch.</p>';
  };
  $(".searchline").oninput = () => {
    state.q = $("#query").value;
    state.branch = $("#filter").value;
    state.mode = $("#mode")?.value || "";
    update();
  };
  update();
}
PAGES.people = (view, [, tab, i]) => {
  const tree = !["relative", "kin"].includes(tab),
    head = tabs(
      "People",
      "people",
      { tree: "Family tree", kin: "Other relatives and associates" },
      tree ? "tree" : "kin",
    );
  if (tab === "relative" && DATA.collateral[+i])
    return (view.innerHTML = `<div class="wrap page">${head}${relative(DATA.collateral[+i], +i)}</div>`);
  if (!tree) return browse(view, head, "kin", DATA.collateral, relative);
  browse(
    view,
    head,
    "tree",
    everyone,
    (a) =>
      `<a href="#person/${a.id}" class="listing ${a.supported ? "" : "unproven"}"><b>${esc(a.name)}</b><span>${esc(a.years)}</span><span>${esc(a.branch)}</span>${a.id === 1 ? "<span>Starting person</span>" : statusOf(a)}</a>`,
  );
};
