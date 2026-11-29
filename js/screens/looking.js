// "What I did" and "What the app remembers" (design/looking-back-w6.md). One screen, two views.
// It only reads what the student saved and lets them delete it. Student text goes on screen as text.
import { doingLines, weeklyLines, helpLine, shortDate, removeById, plural } from "../logic/looking-back.js";
import { removeCourse, courseLine, COURSE_HEADING } from "../logic/courses.js";
import { blockAnswerLine, removeBlockAnswerAt, BLOCK_ANSWERS_HEADING } from "../logic/block-length.js";
import { cardLines, removeIntakeAnswer, INTAKE_HEADING } from "../logic/focus-intake.js";
import { removeItem } from "../logic/work-extras.js";
import {
  REFLECT_HEADING, REFLECT_HELPED_QUESTION, REFLECT_TRY_QUESTION, REFLECT_HINT, REFLECT_DONE, REFLECT_FIXED_REPLY, REFLECT_NOTHING_LINE, REFLECT_HEADING_SAVED,
  MAX_REFLECTION_LENGTH, addReflections, removeReflection, reflectionLine,
} from "../logic/reflection.js";
import {
  loadMoments, saveMoments, loadHelps, saveHelps, loadParked, saveParked, loadRecall, saveRecall, loadCourses, saveCourses, loadBlockAnswers, saveBlockAnswers, loadReflections, saveReflections, deleteRemembered, loadIntake, saveIntake,
  loadLearner, saveLearner,
} from "../storage.js";
import { syncNotes, clearAllRatings } from "../learner.js";
import { deleteEntry, isNoteLine } from "../logic/learner-record.js";
import { ratingCounts } from "../logic/feedback.js";
import {
  REMEMBERED_INTRO, WROTE, CHOSE, NOTED, RECORD_GROUPS, RATINGS_HEADING, RATINGS_NOTE, CLEAR_RATINGS, CLEAR_RATINGS_ASK, CLEAR_RATINGS_YES, CLEAR_RATINGS_NO, ratingLine, recordLineWho,
} from "../logic/remembered.js";
import { profileNotes, deleteProfileNote } from "./profile.js";
import { el, button, announce } from "../ui/dom.js";
import { showScreen } from "../ui/screens.js";

const body = document.getElementById("looking-body");
const heading = document.getElementById("looking-heading");
const openButton = document.getElementById("open-looking");

let view = "overview"; // "overview" or "remembers"
let confirmAll = false;
let confirmRatings = false;
let statusText = "";
let reflectHelped = ""; // the two weekly answers being typed (memory only until Done)
let reflectTry = "";
let reflectReply = ""; // the line shown after Done
let dataChanged = null; // set by app.js: lets the home screen redraw its list of set-aside thoughts

function readAll() {
  return { moments: loadMoments(), helps: loadHelps(), parked: loadParked(), recall: loadRecall(), courses: loadCourses(), blocks: loadBlockAnswers(), reflections: loadReflections(), intake: loadIntake(), learner: loadLearner() };
}

function lineList(lines) {
  const list = el("ul", undefined, { class: "looking-list" });
  for (const line of lines) list.append(el("li", line));
  return list;
}

function renderOverview() {
  heading.textContent = "What I did";
  const data = readAll();
  const nowMs = Date.now();
  body.append(button("Back to home", leave, "quiet"));

  body.append(el("h3", "The last 30 days"));
  const lines = doingLines(data, nowMs, 30);
  if (lines.length === 0) {
    body.append(el("p", "Nothing yet. After you work on a step, you'll see it here.", { class: "hint" }));
  } else {
    body.append(lineList(lines));
  }

  body.append(el("h3", "Your week"));
  body.append(lineList(weeklyLines(data, nowMs)));
  body.append(el("p", "This is only what you did. It is not a grade, and days away are not counted.", { class: "hint" }));

  body.append(reflectionSection());
  body.append(button("What the app remembers", () => show("remembers")));
}

// Two optional questions about the week. The reply is a fixed line; no AI reads the answers.
function reflectionSection() {
  const wrap = el("div", undefined, { class: "reflection" });
  wrap.append(el("h3", REFLECT_HEADING), el("p", REFLECT_HINT, { class: "hint" }));
  const reply = el("p", undefined, { class: "gentle", role: "status", id: "reflect-reply", tabindex: "-1" });
  const boxes = [
    ["reflect-helped", REFLECT_HELPED_QUESTION, () => reflectHelped, (v) => { reflectHelped = v; }],
    ["reflect-try", REFLECT_TRY_QUESTION, () => reflectTry, (v) => { reflectTry = v; }],
  ];
  for (const [id, label, get, set] of boxes) {
    wrap.append(el("label", label, { for: id }));
    const box = el("textarea", undefined, { id, rows: "2", maxlength: String(MAX_REFLECTION_LENGTH) });
    box.value = get();
    box.addEventListener("input", () => set(box.value));
    wrap.append(box);
  }
  wrap.append(button(REFLECT_DONE, () => {
    const before = loadReflections();
    const next = addReflections(before, { helped: reflectHelped, tryNext: reflectTry }, new Date().toISOString());
    if (next === before) {
      reflectReply = REFLECT_NOTHING_LINE;
    } else if (saveReflections(next)) {
      reflectHelped = "";
      reflectTry = "";
      reflectReply = REFLECT_FIXED_REPLY;
      dataChanged?.();
    } else {
      reflectReply = "That could not be saved here. Your words are still in the boxes.";
    }
    render();
    document.getElementById("reflect-reply")?.focus();
  }, "primary"));
  wrap.append(reply);
  reply.textContent = reflectReply;
  return wrap;
}

// A group of saved lines. Each line has its own Delete.
function group(title, items, makeText, onDelete, who = "") {
  if (items.length === 0) {
    return;
  }
  body.append(el("h4", title));
  const list = el("ul", undefined, { class: "looking-list" });
  for (const item of items) {
    const li = el("li");
    li.append(el("span", makeText(item)), " ");
    const text = makeText(item);
    const label = typeof who === "function" ? who(item) : who;
    if (label !== "") li.append(el("span", label, { class: "who hint" }), " ");
    const remove = button("Delete", () => onDelete(item), "small");
    remove.setAttribute("aria-label", `Delete: ${text.length > 40 ? `${text.slice(0, 40)}...` : text}`);
    li.append(remove);
    list.append(li);
  }
  body.append(list);
}

function withDate(text, iso) {
  const day = shortDate(iso);
  return day ? `${text} (${day})` : text;
}

// Saves a smaller list and redraws. If the browser did not confirm, the line stays and says so.
function afterDelete(saved) {
  statusText = saved ? "Deleted." : "That didn't delete. Try again.";
  dataChanged?.();
  renderRemembers();
  focusIntro();
}

function renderRemembers() {
  body.replaceChildren();
  heading.textContent = "What the app remembers";
  syncNotes(); // the record's note lines follow the saved notes before they are listed
  const data = readAll();
  const ratings = ratingCounts(data.learner);
  // Lines of the record that the groups below do not already show as notes.
  const recordLines = data.learner.entries.filter((line) => line.kind !== "feedback" && !isNoteLine(line));
  const notes = profileNotes();
  body.append(button("Back to What I did", () => show("overview")));
  const intro = el("p", REMEMBERED_INTRO, { class: "hint", id: "remembers-intro", tabindex: "-1" });
  body.append(intro);
  const status = el("p", undefined, { class: "message", role: "status", id: "looking-status" });
  body.append(status);
  announce(status, statusText);

  const empty = data.parked.length + data.recall.length + data.helps.length + data.moments.length + data.courses.length + data.blocks.length + data.reflections.length + (data.intake ? 1 : 0) + notes.length + recordLines.length + ratings.length === 0;
  if (empty) {
    body.append(el("p", "Nothing yet. As you use the app, the things you save will show up here.", { class: "hint" }));
  }

  group("Thoughts I parked", data.parked, (p) => withDate(p.text, p.date), (p) => afterDelete(saveParked(removeItem(data.parked, p.id))), WROTE);
  group("What I wrote after reading or studying", data.recall, (r) => withDate(r.answer, r.date), (r) => afterDelete(saveRecall(removeItem(data.recall, r.id))), WROTE);
  group("Did that help?", data.helps, (h) => withDate(helpLine(h), h.date), (h) => afterDelete(saveHelps(removeById(data.helps, h.id))), NOTED);
  group(COURSE_HEADING, data.courses, (c) => withDate(courseLine(c), c.on), (c) => afterDelete(saveCourses(removeCourse(data.courses, c.label))), NOTED);
  // Each answer is deleted by its place in the list, because two answers can read the same.
  const blockRows = data.blocks.map((answer, index) => ({ ...answer, index }));
  group(BLOCK_ANSWERS_HEADING, blockRows, (b) => withDate(blockAnswerLine(b), b.on), (b) => afterDelete(saveBlockAnswers(removeBlockAnswerAt(data.blocks, b.index))), NOTED);
  group(INTAKE_HEADING, data.intake ? cardLines(data.intake) : [], (l) => `${l.label}: ${l.value}`, (l) => afterDelete(saveIntake(removeIntakeAnswer(data.intake, l.id))), CHOSE);
  group(REFLECT_HEADING_SAVED, data.reflections, (r) => withDate(reflectionLine(r), r.date), (r) => afterDelete(saveReflections(removeReflection(data.reflections, r.id))), WROTE);
  group("Notes from My profile", notes, (n) => n.text, (n) => afterDelete(deleteProfileNote(n.id)), WROTE);
  // Any other line the record holds, so nothing the app keeps is out of view. Deleting remembers the id.
  for (const [kind, title] of RECORD_GROUPS) {
    const lines = recordLines.filter((line) => line.kind === kind).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
    group(title, lines, (line) => withDate(line.text, line.date), (line) => afterDelete(saveLearner(deleteEntry(loadLearner(), line.id))), (line) => recordLineWho(line));
  }
  if (ratings.length > 0) {
    body.append(el("h4", RATINGS_HEADING));
    const list = el("ul", undefined, { class: "looking-list" });
    for (const count of ratings) list.append(el("li", ratingLine(count)));
    body.append(list);
    body.append(el("p", RATINGS_NOTE, { class: "hint" }));
    if (confirmRatings) {
      body.append(el("p", CLEAR_RATINGS_ASK));
      body.append(button(CLEAR_RATINGS_YES, () => { confirmRatings = false; afterDelete(clearAllRatings()); }));
      body.append(button(CLEAR_RATINGS_NO, () => { confirmRatings = false; renderRemembers(); focusIntro(); }));
    } else {
      body.append(button(CLEAR_RATINGS, () => { confirmRatings = true; statusText = ""; renderRemembers(); }));
    }
  }

  if (data.moments.length > 0) {
    body.append(el("h4", "Steps I finished"));
    const li = el("li");
    const text = `${plural(data.moments.length, "finished step", "finished steps")} kept as a count`;
    li.append(el("span", text), " ");
    const remove = button("Delete", () => afterDelete(saveMoments([])), "small");
    remove.setAttribute("aria-label", "Delete: the count of steps I finished");
    li.append(remove);
    const list = el("ul", undefined, { class: "looking-list" });
    list.append(li);
    body.append(list);
  }

  if (!empty) {
    body.append(el("p", "My goals are kept in My profile, where you can change or clear them.", { class: "hint" }));
    if (confirmAll) {
      body.append(el("p", "Delete all of this? It can't be undone."));
      body.append(button("Yes, delete it all", deleteEverything));
      body.append(button("No, keep it", () => { confirmAll = false; renderRemembers(); focusIntro(); }));
    } else {
      body.append(button("Delete all of this", () => { confirmAll = true; statusText = ""; renderRemembers(); }));
    }
  }
  body.append(button("Back to What I did", () => show("overview")));
}

function focusIntro() {
  document.getElementById("remembers-intro")?.focus();
}

function deleteEverything() {
  const savedLists = deleteRemembered();
  let savedNotes = true;
  for (const note of profileNotes()) {
    savedNotes = deleteProfileNote(note.id) && savedNotes;
  }
  confirmAll = false;
  statusText = savedLists && savedNotes ? "Everything is deleted." : "Some of it didn't delete. Try again.";
  dataChanged?.();
  renderRemembers();
  focusIntro();
}

function show(next) {
  view = next;
  confirmAll = false;
  confirmRatings = false;
  statusText = "";
  render();
  heading.focus();
}

function render() {
  body.replaceChildren();
  if (view === "remembers") {
    renderRemembers();
  } else {
    renderOverview();
  }
}

function leave() {
  showScreen("home");
  openButton.focus();
}

function openLooking() {
  reflectReply = "";
  view = "overview";
  confirmAll = false;
  confirmRatings = false;
  statusText = "";
  showScreen("looking");
  render();
  heading.focus();
}

// For the Me screen: opens straight onto What the app remembers.
export function openRemembers() {
  view = "remembers";
  confirmAll = false;
  confirmRatings = false;
  statusText = "";
  showScreen("looking");
  render();
  heading.focus();
}

export function initLooking({ onDataChanged } = {}) {
  dataChanged = onDataChanged ?? null;
  openButton.addEventListener("click", openLooking);
}
