// The crawl and scoring strip on the jobs page (jobradar ADR 0017): one call to
// /api/v1/sync/status; it polls every 10 s while something is in flight, else every 5 min.
import { getSyncStatus, el } from "./api.js";

const box = document.getElementById("sync");
const FAST = 10_000;
const SLOW = 5 * 60_000;

function summary(s) {
  const c = s.crawl;
  const parts = [`${c.ok} ok`];
  if (c.running) parts.push(`${c.running} running`);
  if (c.queued) parts.push(`${c.queued} queued`);
  if (c.empty) parts.push(`${c.empty} empty (${names(s, (x) => isEmpty(x))})`);
  if (c.failed) parts.push(`${c.failed} failed`);
  if (c.partial) parts.push(`${c.partial} partial`);
  if (c.stale) parts.push(`${c.stale} stale`);
  if (c.never_synced) parts.push(`${c.never_synced} never synced`);
  // Counted per profile revision: a job waiting for two profiles is two scores.
  const missing = s.scoring.profiles.reduce((n, p) => n + p.missing, 0);
  const rejected = s.scoring.profiles.reduce((n, p) => n + p.rejected, 0);
  const skipped = rejected ? `, ${rejected} rejected by the matcher` : "";
  const scoring = s.scoring.state === "off" ? "matching off"
    : s.scoring.state === "no_champion" ? "no model promoted yet"
    : missing ? `${missing} scores pending${skipped}` : `nothing left to score${skipped}`;
  // Stale rows alone: no worker owns them, so nothing is in progress; a restart fails them.
  const crawl = c.settled ? "settled" : c.queued + c.running === 0 && c.stale ? "stalled" : "in progress";
  return `crawl ${crawl}: ${parts.join(", ")} · scoring: ${scoring}`;
}

// Unnamed boards are told apart by their token ("greenhouse: acme").
const label = (x) => x.display_name || `${x.kind}: ${x.board_token}`;

const isEmpty = (x) => x.enabled && !x.activity && x.last_run?.status === "succeeded" && x.last_run.fetched === 0;

function names(s, pick) {
  const n = s.sources.filter(pick).map(label);
  return n.length > 3 ? `${n.slice(0, 3).join(", ")} +${n.length - 3}` : n.join(", ");
}

function state(x) {
  if (x.activity) return x.activity;
  if (!x.enabled) return x.last_run ? `disabled · ${x.last_run.status}` : "disabled"; // a manual run's outcome
  if (!x.last_run) return "never synced";
  return isEmpty(x) ? "empty" : x.last_run.status;
}

function row(x) {
  const r = x.last_run;
  const st = state(x);
  return el("tr", { class: `st-${st.split(" ")[0]}` },
    el("td", {}, label(x)),
    el("td", {}, el("span", { class: "tag" }, st)),
    el("td", { class: "num" }, r ? r.fetched : ""),
    el("td", { class: "num" }, r ? r.created : ""),
    el("td", { class: "num" }, r ? r.closed : ""),
    el("td", {}, r?.finished_at ? stamp(r.finished_at) : ""),
    el("td", {}, x.eligible_at ? (eligibleNow(x) ? "now" : stamp(x.eligible_at)) : ""),
    el("td", { class: "warn" }, x.warning ?? ""));
}

// Local date and time: stays true between polls, unlike "in 1m" or "today".
const eligibleNow = (x) => new Date(x.eligible_at) <= new Date();
const stamp = (s) => new Date(s).toLocaleString([], { dateStyle: "short", timeStyle: "short" });

// The <details> and its <summary> stay mounted, so an open table stays open across polls.
const details = el("details", {});
const head = el("summary", {});
const live = el("span", { "aria-live": "polite" }); // only the summary line is announced
const wrap = el("div", { class: "sync-scroll", tabindex: "0", role: "region", "aria-label": "sync status per source" });
head.append(live);
details.append(head, wrap);
box.append(details);

function render(s) {
  const busy = !s.crawl.settled || !s.scoring.done;
  const bad = s.crawl.failed + s.crawl.partial + s.crawl.stale + s.crawl.empty > 0;
  head.className = busy ? "busy" : bad ? "bad" : "";
  const text = summary(s);
  lastText = text;
  if (live.textContent !== text) live.textContent = text;
  // Keyed on what is shown: "now" appears on the first poll after it is reached, and a
  // due source's changing timestamp does not rebuild the table.
  const shown = JSON.stringify(s.sources.map((x) => ({ ...x, eligible_at: x.eligible_at && (eligibleNow(x) ? "now" : x.eligible_at) })));
  rendered = true;
  box.hidden = false;
  if (shown === lastShown) return busy; // unchanged: keep the table (and any text selection)
  lastShown = shown;
  wrap.replaceChildren(
    el("table", { class: "sync-table" },
      el("thead", {}, el("tr", {},
        ...["source", "status", "last run: postings", "new postings", "closed postings", "finished", "next eligible", "last run note"]
          .map((h) => el("th", {}, h)))),
      el("tbody", {}, ...s.sources.map(row))));
  box.hidden = false;
  return busy;
}

let busy = true; // until a first answer says otherwise
let rendered = false; // a table from a successful poll is on screen
let lastShown = "";
let lastText = ""; // the last good summary, kept on screen when a refresh fails
async function poll() {
  try {
    busy = render(await getSyncStatus());
  } catch (err) {
    // Keep the last answer and its cadence, but say it is out of date (a 10 s retry while busy).
    head.className = "bad";
    const why = `sync status unavailable (${err.message})`;
    const text = rendered ? `${why}; last known: ${lastText}` : why;
    if (live.textContent !== text) live.textContent = text; // announced once, not every retry
    box.hidden = false;
  }
  setTimeout(poll, busy ? FAST : SLOW);
}

poll();
