"use strict";
// Shared helpers: how the family data is read, and the small pieces every page uses.
// The data itself lives in data/ and is never changed here.
const $ = (q, el = document) => el.querySelector(q),
  $$ = (q, el = document) => [...el.querySelectorAll(q)];

const P = Object.create(null),
  S = Object.fromEntries(DATA.sources.map((s) => [s.id, s])),
  byKey = Object.create(null);
const sentence = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/^./, (x) => x.toUpperCase());
for (const a of DATA.people) {
  for (const id of a.ahn_all) {
    const pos = DATA.positions[id],
      name = a.full_name,
      short = name
        .replace(/ ["“‘][^"”’]+["”’]/g, "")
        .replace(/\s*\([^)]*\)/g, "")
        .trim();
    P[id] = {
      ...a,
      ...pos,
      id,
      name,
      short:
        short.length > 26
          ? short
              .split(" ")
              .filter((_, i, l) => !i || i === l.length - 1)
              .join(" ")
          : short,
      years: a.living
        ? ""
        : a.birth_year || a.death_year
          ? [a.birth_year || "?", a.death_year || "?"].join("–")
          : "",
      side: id.toString(2)[1] === "0" ? "p" : "m",
      status: sentence(pos.status),
      maiden: a.maiden_name,
      extra: a.birth_name,
    };
  }
  byKey[a.key] = P[a.ahn];
}
const everyone = Object.values(byKey).sort((a, b) => a.id - b.id),
  ancestors = everyone.slice(1),
  maxDepth = Math.max(...ancestors.map((a) => a.generation));
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const norm = (s) =>
  String(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const smooth = () => (calm.matches ? "auto" : "smooth");

// People are numbered so that n's father is 2n and mother is 2n+1. Hunter is 1.
const genOf = (id) => Math.floor(Math.log2(id));
const parentsOf = (id) => [id * 2, id * 2 + 1].filter((k) => P[k]);
const lineTo = (id) => {
  const out = [];
  for (let k = id; k; k >>= 1) out.push(k);
  return out;
};
const counted = (a) => a.id === 1 || a.supported;
const male = (id) => id === 1 || id % 2 === 0;
const his = (id) => (male(id) ? "his" : "her");

const tidy = (s) =>
  String(s || "")
    .replace(/ · (?=The |A |An |Both )/g, ". ")
    .replace(/ · /g, ", ");
const placeOf = (a) => (a.place || "").replace(/ · likely$/, " (likely)").replace(/ · /g, " and ");
const bare = (a) => a.name.replace(/\?$/, "");
const first = (a) => bare(a).split(" ")[0];
const own = (s) => s + (/s$/.test(s) ? "’" : "’s");
const cap = (s) => (/^c\. /.test(s) ? s : s[0].toUpperCase() + s.slice(1));
const NUM = ["no", "one", "two", "three", "four", "five", "six", "seven"];

function relation(id) {
  const g = genOf(id),
    f = male(id);
  if (!g) return "Starting person";
  if (g === 1) return f ? "Father" : "Mother";
  const base = f ? "grandfather" : "grandmother";
  return cap(
    g === 2 ? base : g === 3 ? "great-" + base : g === 4 ? "great-great-" + base : `${g - 2}× great-${base}`,
  );
}
const sideOf = (a) => (a.side === "p" ? "father’s side" : "mother’s side");
const fullRelation = (a) =>
  a.id > 1 && !counted(a)
    ? "Possible " + relation(a.id).toLowerCase() + " on his " + sideOf(a)
    : genOf(a.id) > 1
      ? `${relation(a.id)} on his ${sideOf(a)}`
      : a.id === 1
        ? relation(1)
        : `Hunter’s ${relation(a.id).toLowerCase()}`;
const GENS = [
  "Hunter",
  "Parents",
  "Grandparents",
  "Great-grandparents",
  "Great-great-grandparents",
  "3× great-grandparents",
  "4× great-grandparents",
  "5× great-grandparents",
  ...Array.from({ length: 12 }, (_, i) => i + 6 + "× great-grandparents"),
];

// Certainty describes one link: from a person to their child in the tree.
const LEVELS = {
  Confirmed: { line: "solid", says: (c) => `The records state or directly support the link to ${c}.` },
  "Highly probable": { line: "long", says: (c) => `Several consistent records support the link to ${c}.` },
  Probable: { line: "short", says: (c) => `The evidence for the link to ${c} is persuasive but incomplete.` },
  Conditional: {
    line: "short",
    says: (c) => `Named in the records as ${c}’s parent, but not yet part of the count.`,
  },
  Speculative: { line: "dots", says: (c) => `Nothing yet proves the link to ${c}.` },
  Unresolved: { line: "dots", says: (c) => `Evidence is insufficient or disproven for the link to ${c}.` },
};
const level = (a) => LEVELS[a.status] || LEVELS.Speculative;
function certaintyText(a) {
  let t = level(a).says(first(P[a.id >> 1]));
  if (!a.supported && ["Confirmed", "Highly probable"].includes(a.status)) {
    const weak = lineTo(a.id)
      .slice(1)
      .find((k) => !["Confirmed", "Highly probable", "Root"].includes(P[k].status));
    if (weak)
      t += ` The path still depends on ${bare(P[weak])}, who isn’t proven, so ${first(a)} isn’t proven yet.`;
  }
  return t;
}
// The same mark is used in the chart key, the lists and the profiles: a line for how sure the link is, then a square, filled when proven back to Hunter.
const linkMark = (filled, line, side = "m") =>
  `<svg class="mark ${side} ${filled ? "filled" : "open"}" viewBox="0 0 34 14" width="34" height="14" aria-hidden="true"><path d="M0 7H22" stroke-dasharray="${{ solid: "", long: "9 4", short: "4 3", dots: "2 3" }[line]}"/><rect x="23" y="2" width="10" height="10"/></svg>`;
const markOf = (a) => linkMark(counted(a), level(a).line, a.side);
const unproven = (a) =>
  a.status === "Confirmed" || a.status === "Highly probable" ? "path unproven" : "unproven";
const statusOf = (a) =>
  a.supported && !a.path_fully_confirmed && a.status === "Confirmed"
    ? `<span class="status">${markOf(a)}<span>Confirmed link, highly probable path</span></span>`
    : `<span class="status">${markOf(a)}<span>${a.status}${counted(a) ? "" : `<span class="notyet">, ${unproven(a)}</span>`}</span></span>`;

const personLink = (id, note = "") =>
  `<a class="who${counted(P[id]) ? "" : " unproven"}" href="#person/${id}">${esc(P[id].name)}${note ? `<small>${esc(note)}</small>` : ""}</a>`;
const people = (ids) => `<ul class="whos">${ids.map((i) => `<li>${personLink(i)}</li>`).join("")}</ul>`;

const source = (k) =>
  `<li><a href="#records/source/${k}">${esc(S[k].title)}</a><span>${esc(S[k].repository)}</span></li>`;
const uniq = (keys) => [...new Set(keys)].filter((k) => S[k]);
const sources = (keys) => `<ul class="sources">${uniq(keys).map(source).join("")}</ul>`;
const sourceFold = (keys) => {
  const n = uniq(keys).length;
  return n
    ? `<details class="fold"><summary>${n === 1 ? "Source" : n + " sources"}</summary>${sources(keys)}</details>`
    : "";
};

// Record images, and the source each one belongs to.

const scanFile = (i) => DATA.archive[i].file,
  scanTitle = (i) => DATA.archive[i].title;
const scan = (i) =>
  `<figure class="scan"><button data-scan="${i}" aria-label="Enlarge ${esc(scanTitle(i))}"><img loading="lazy" src="${scanFile(i)}" alt="${esc(scanTitle(i))}" style="--ar:1.5;--at:0"></button><figcaption>${esc(DATA.archive[i].caption)}</figcaption></figure>`;
const choice = (id, label, options, value = "") =>
  `<label class="pick"><span>${label}</span><select id="${id}" class="choice">${options.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(value) ? " selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`;
