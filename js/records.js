"use strict";
const documents = (s, i) =>
  `<article class="entry"><div>${ptag([branchLabel(s.branch), s.event_year], "soft")}<h3>${esc(sentence(s.category || s.source_type))}</h3></div><div><h2><a href="#records/source/${s.id}">${esc(s.title)}</a></h2>${ptag(s.summary)}</div>${ptag(s.repository, "soft")}</article>`;
function detail(s) {
  const scans = shots((x) => x.keys.includes(s.id)),
    members = everyone
      .filter((a) => a.sources.includes(s.id) || a.events.some((e) => arr(e.sources).includes(s.id)))
      .map((a) => a.id);
  return `<article class="detailpage"><p class="soft">${esc(branchLabel(s.branch))} · ${esc(s.id)}</p><h2>${esc(s.title)}</h2>${ptag(s.summary, "story")}${ext(s.url, "Open the source")}
 ${scans ? `<div class="gallery">${scans}</div>` : ""}
 ${facts({ Repository: s.repository, Collection: s.collection, Record: s.record_identifier, Location: s.page_or_image, "Source type": s.source_type, Information: s.information_type, Evidence: s.evidence_type })}
 ${section("Transcription", ptag(s.transcription))}${section("What it tells us", ptag(s.evidentiary_significance))}
 ${members.length ? section("People in the tree", people(members)) : ""}${section("Citation", ptag(s.citation_ee) + ptag(s.rights, "soft"))}</article>`;
}
function report() {
  const gens = GENS.slice(1, maxDepth + 1)
    .map((name, i) => {
      const list = Object.values(P).filter((a) => a.generation === i + 1);
      return `<tr><th>${name}</th><td>${list.filter(counted).length}</td><td>${list.length}</td><td>${2 ** (i + 1)}</td></tr>`;
    })
    .join("");
  return `<div class="detailpage"><h2>How far the records reach</h2><p class="story">Hunter’s account connects the four grandparents to the family. Of ${ancestors.length} distinct ancestors and candidates, ${ancestors.filter((a) => a.path_fully_confirmed).length} have an unbroken line of confirmed links, ${ancestors.filter((a) => a.supported && !a.path_fully_confirmed).length} more have highly probable paths and ${ancestors.filter((a) => !a.supported).length} remain leads.</p>
 <p class="prose">These ratings come from the family research as of December 24, 2026. Several branches rely on indexes, family histories and memorials. A hollow square means at least one step is unverified. Dashed lines show the strength of each individual link. A confirmed link to a child can still sit on an uncertain path to Hunter. The independent review was unfinished.</p>
 <div class="branchgrid">${[4, 5, 6, 7]
   .map((id) => {
     let a = P[id],
       list = ancestors.filter((p) => p.branch === a.branch),
       deep = list.filter(counted).sort((a, b) => b.generation - a.generation)[0];
     return `<article><h3><a href="#branch/${id}">${a.branch} →</a></h3><p>${esc(a.name)}</p><p>${list.filter(counted).length} supported · ${list.filter((a) => !a.supported).length} leads</p><p>One of the longest supported lines reaches ${personLink(deep.id)}.</p></article>`;
   })
   .join("")}</div>
 <h2>Generations</h2><p class="prose">The table counts positions. When two lines share an ancestor, that person occupies a position on each line and has one entry in People.</p><table><thead><tr><th>Generation</th><th>Supported</th><th>All found</th><th>Possible</th></tr></thead><tbody>${gens}</tbody></table></div>`;
}
const diary = (x) =>
  `<article class="entry"><div><h2>${esc(x.target_person)}</h2>${ptag([branchLabel(x.branch), x.date], "soft")}</div><div>${ptag(x.query, "soft")}${ptag(x.findings)}${sourceFold((x.source_id || "").split(/[,;\s]+/))}</div>${ptag([x.repository, sentence(x.result_status)], "soft")}</article>`;
function files() {
  const list = [
    ...deliverables,
    {
      file: "family.json",
      title: "Family research data",
      description:
        "All profiles, relationships, events, source references, research notes and image index in JSON.",
      group: "Research data",
    },
  ];
  return (
    `<div class="book"><img src="${scanFile(1)}" alt="1950 census page for the Colson family"><div><h2>The family collection</h2><p>Print a chart, read the family history or open the tree in genealogy software. The research files include proposed connections and details about living relatives. Keep them private.</p></div></div>` +
    [...new Set(list.map((x) => x.group))]
      .map(
        (g) =>
          `<section class="filegroup"><h2>${esc(g)}</h2><div>${list
            .filter((x) => x.group === g)
            .map(
              (x) =>
                `<article class="file"><div><h3>${esc(x.title)}</h3>${ptag(x.description)}</div><a href="downloads/${encodeURIComponent(x.file)}" download aria-label="Download ${esc(x.title)}"><svg aria-hidden="true" class="lucide lucide-download" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" > <path d="M12 15V3" /> <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /> <path d="m7 10 5 5 5-5" /> </svg>Download ${esc(x.file.split(".").pop().toUpperCase())}</a></article>`,
            )
            .join("")}</div></section>`,
      )
      .join("")
  );
}
PAGES.records = (view, [, tab, k]) => {
  const items = {
    archive: "Census pages",
    sources: "Sources",
    questions: "Research questions",
    log: "Research log",
    report: "Coverage",
    files: "Downloads",
  };
  const key =
    tab === "question"
      ? "questions"
      : tab === "source"
        ? "sources"
        : Object.hasOwn(items, tab)
          ? tab
          : "archive";
  const head = tabs("Records", "records", items, key);
  let content = "";
  if (tab === "source" && Object.hasOwn(S, k)) content = detail(S[k]);
  else if (tab === "question" && DATA.hypotheses[+k]) content = notes(DATA.hypotheses[+k], +k);
  else if (key === "sources")
    return browse(
      view,
      head,
      key,
      DATA.sources,
      documents,
      ptag(
        "Each entry preserves a citation from the research. Some refer to the same record. Select a title to see the evidence, links and related people.",
        "explain",
      ),
    );
  else if (key === "questions") return browse(view, head, key, DATA.hypotheses, notes);
  else if (key === "log")
    return browse(
      view,
      head,
      key,
      DATA.logs,
      diary,
      ptag(
        "The Dills entries were reconstructed from the surviving source register. The other entries come from the branch search logs.",
        "explain",
      ),
    );
  else if (key === "files") content = files();
  else if (key === "report") content = report();
  else
    content =
      `<p class="story">Sixteen pages from the 1950 census. Select a page to read the handwriting or open the original at the National Archives.</p>` +
      ["colson", "knight", "dills", "marksberry"]
        .map(
          (b) =>
            `<h2 class="groupTitle">${cap(b)}</h2><div class="gallery">${DATA.archive.map((a, i) => (a.branch === b ? `<article><h3>${esc(a.title)}</h3>${scan(i)}${sourceFold(a.keys)}${people(a.ids.filter((x) => P[x]))}</article>` : "")).join("")}</div>`,
        )
        .join("");
  view.innerHTML = `<div class="wrap page">${head}${content}</div>`;
};
