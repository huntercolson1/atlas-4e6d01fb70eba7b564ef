// Everything that is particular to Hunter's family: names, wording, and how this data file becomes the shared model.
// The rest of js/ is identical in both family sites.
import { dateText, lifeText, otherFields, sentence, shorten, was, words } from "./names.js";

export const SITE = {
  name: "Hunter",
  title: "Family Tree",
  poss: "his",
  rootSex: "M",
  asOf: "24 December 2026",
  startDepth: 4,
  // Filled in from the data when it loads.
  branches: [],
  display: {},
  // The order of the tabs under Records.
  records: [
    ["images", "Scans and photographs"],
    ["files", "Downloads"],
    ["sources", "Sources"],
    ["questions", "Questions"],
    ["log", "Research log"],
    ["coverage", "How much is known"],
  ],
  relativesTitle: "Relatives and associates",
  relativesNote:
    "Siblings, cousins, neighbors and other households named in the records.",
  imagesNote:
    "Open a page to read the handwriting, or follow its link to the original at the National Archives.",
};

const PERSON_FIELDS =
  "key ahn ahn_all full_name birth_name maiden_name alt_names sex generation living birth_date birth_year birth_qualifier birth_place birth_place_modern death_date death_year death_qualifier death_place death_place_modern burial_place occupations military_service immigration_info religion residences historical_notes story conflicts outstanding_questions earlier_notes sources events branch status supported path_fully_confirmed".split(" ");

const SOURCE_FIELDS =
  "id title repository collection source_type information_type evidence_type record_identifier url page_or_image event_year category summary transcription evidentiary_significance rights archive_file citation_ee branch".split(" ");
const IMAGE_FIELDS = "file title caption url year branch ids keys kind".split(" ");

const list = (x) => (Array.isArray(x) ? x : x ? [x] : []);

// People, links and places: enough to draw the tree and the map.
export function readFamily(raw) {
  const ahn = Object.fromEntries(raw.people.map((p) => [p.key, p.ahn]));
  // Living people come with a name only.
  const people = raw.people.map((row) => {
    const p = { events: [], sources: [], occupations: [], residences: [], ...row };
    const date = (kind) => ({
      year: p[kind + "_year"] || 0,
      date: dateText(p[kind + "_date"] || p[kind + "_year"], p[kind + "_qualifier"]),
      place: p[kind + "_place"] || "",
    });
    return {
      id: p.ahn,
      ids: p.ahn_all,
      key: p.key,
      name: p.full_name,
      short: shorten(p.full_name, p.maiden_name || ""),
      sex: p.sex,
      branch: p.branch,
      living: p.living,
      years: p.living ? "" : lifeText(p.birth_year, p.birth_qualifier, p.death_year, p.death_qualifier),
      birth: date("birth"),
      death: date("death"),
      burial: p.burial_place,
      maiden: p.maiden_name,
      alt: words([...list(p.alt_names), p.birth_name]).filter((n) => n !== p.full_name),
      alternatives: [],
      family: "",
      facts: [
        ["Work", list(p.occupations)],
        ["Lived in", list(p.residences)],
        ["Military service", p.military_service],
        ["Migration", p.immigration_info],
        ["Religion", p.religion],
        ...otherFields(p, PERSON_FIELDS),
      ],
      story: p.story,
      notes: p.historical_notes,
      earlier: p.earlier_notes || "", // what the notes said before the last rounds of research
      // "Proposed in research notes. This relationship has not been verified." is no disagreement, and the page says it already.
      conflicts: /^Proposed in research notes\b[^.]*\.(?: This relationship has not been verified\.)?$/.test(p.conflicts || "") ? "" : p.conflicts,
      questions: p.outstanding_questions,
      events: p.events.map((e) => ({
        year: e.year || 0,
        date: dateText(e.date),
        type: sentence(e.type),
        place: e.place,
        text: e.description,
        sources: list(e.sources),
      })),
      sources: list(p.sources),
      images: [],
      notebooks: [],
    };
  });
  const positions = Object.fromEntries(
    Object.entries(raw.positions).map(([id, p]) => [
      id,
      { status: sentence(p.status), proven: p.supported, solid: p.path_fully_confirmed },
    ]),
  );
  const links = raw.links.map((l) => ({
    parent: ahn[l.parent],
    child: ahn[l.child],
    reasoning: l.reasoning,
    conflicts: l.conflicts,
    caution: l.caution || "",
    sources: list(l.sources),
  }));
  const unions = raw.marriages.map((m) => ({
    a: ahn[m.spouse1] || 0,
    b: ahn[m.spouse2] || 0,
    label: "Marriage",
    date: dateText(m.date || m.year),
    place: m.place,
    note: m.notes,
    status: sentence(m.confidence),
    sources: list(m.sources),
  }));
  const relatives = raw.collateral.map((c, i) => ({
    n: i,
    url: `#people/relative/${i}`,
    name: c.name,
    relation: c.relation,
    life: c.birth_death,
    notes: c.notes,
    living: c.living,
    branch: c.branch,
    sources: list(c.sources),
    people: [...String(c.relation).matchAll(/#(\d+)/g)].map((m) => +m[1]),
  }));
  const stories = raw.stories.map((s, i) => ({
    n: i + 1,
    title: raw.display.titles?.[was(s.title)] || s.title,
    when: s.date_span,
    branch: s.branch,
    text: [s.paragraph1, s.paragraph2],
    people: s.people.map((k) => ahn[k]).filter(Boolean),
    sources: list(s.sources),
    caution:
      s.people.some((k) => !raw.people.find((p) => p.key === k)?.supported) || raw.display.cautiousStories.includes(was(s.title))
        ? "Parts of this story come from family accounts or from links we’re not sure about."
        : "",
    images: [raw.display.storyImages[was(s.title)]].filter(Boolean),
    background: [],
  }));
  const lead = raw.stories.findIndex((s) => was(s.title) === raw.display.firstStory);
  if (lead > 0) stories.unshift(...stories.splice(lead, 1));
  return { people, positions, links, unions, relatives, stories, stops: raw.stops, display: raw.display };
}

// How a search ended. The log has forty ways to say it: "MAJOR HIT", "NEGATIVE_OPEN", "PARTIAL / NEGATIVE FOR WHALEY".
function outcome(status) {
  if (/BLOCKED|TECHNICAL|ACCESS/.test(status)) return "Couldn’t be searched";
  const [yes, no] = [/POSITIVE|HIT|CONFIRMED|RESULT|located|PROBABLE/.test(status), /NEGATIVE|negative/.test(status)];
  if (/PARTIAL|MIXED|CONFLICT/.test(status) || (yes && no)) return "Partly found";
  if (/INCONCLUSIVE/.test(status)) return "Not clear yet";
  return no ? "Nothing found" : /lead/i.test(status) ? "A lead" : /summary/i.test(status) ? "Summary" : yes ? "Found" : sentence(status);
}

// Sources, scans and working notes: loaded after the first page is on screen.
export function readResearch(raw, family) {
  const ref = (key) =>
    family.people.find((p) => p.key === key)?.id || (/^ahn-\d+$/.test(key || "") ? +key.slice(4) : 0);
  const sources = raw.sources.map((s) => ({
    id: s.id,
    title: s.title,
    where: s.repository,
    url: s.url,
    branch: s.branch,
    year: s.event_year,
    kind: sentence(s.category || s.source_type),
    summary: s.summary,
    facts: [
      ["Repository", s.repository],
      ["Collection", s.collection],
      ["Record", s.record_identifier],
      ["Page or image", s.page_or_image],
      ["Source type", sentence(s.source_type)],
      ["Information", sentence(s.information_type)],
      ["Evidence", sentence(s.evidence_type)],
      ...otherFields(s, SOURCE_FIELDS),
    ],
    transcription: s.transcription,
    significance: s.evidentiary_significance,
    citation: s.citation_ee,
    rights: s.rights,
  }));
  const images = raw.archive.map((a) => ({
    id: a.file,
    file: a.file,
    title: a.title,
    caption: a.caption,
    year: a.year || "", // when the paper itself is from, if that isn't the year of its source
    url: a.url,
    group: sentence(a.branch),
    kind: a.kind || "Census page",
    people: a.ids,
    sources: a.keys,
    facts: otherFields(a, IMAGE_FIELDS),
  }));
  for (const image of images)
    for (const id of image.people) family.people.find((p) => p.ids.includes(id))?.images.push(image.id);
  return {
    sources,
    images,
    sizes: raw.images,
    bytes: raw.downloads || {},
    documents: [],
    archive: [],
    notebooks: [],
    questions: raw.hypotheses.map((h, i) => ({
      n: i,
      url: `#records/question/${i}`,
      title: h.title,
      status: sentence(h.status),
      branch: h.branch,
      text: h.description,
      result: h.resolution_notes,
      next: h.next_steps,
      people: [ref(h.target_key)].filter(Boolean),
      sources: [...list(h.supporting_sources), ...list(h.contradicting_sources)],
      against: list(h.contradicting_sources),
    })),
    log: raw.logs.map((l) => ({
      date: dateText(l.date),
      title: l.target_person,
      branch: l.branch,
      where: l.repository,
      query: l.query,
      text: l.findings,
      result: outcome(String(l.result_status)),
      sources: String(l.source_id || "").split(/[,;\s]+/).filter(Boolean),
    })),
    files: [
      ...raw.deliverables.map((d) => ({ ...d, links: [[d.file.split(".").pop().toUpperCase(), d.file]] })),
      {
        title: "Family research data",
        description:
          "All profiles, relationships, events, source references, research notes and image index.",
        group: "Research data",
        links: [["JSON", "family.json"]],
      },
    ],
    gallery: [],
    surnames: [],
    essays: [],
    timeline: [],
    lists: [],
  };
}
