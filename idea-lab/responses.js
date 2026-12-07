import { questions, answerText } from "./questions.js";
import { configured, connectGoogle, loadIdeas } from "./backend.js";

const byId = id => document.getElementById(id);
let rows = [], current = 0;
const status = byId("access");
const output = byId("results");
const count = byId("result-count");
const displayDate = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

function node(tag, value) {
  const element = document.createElement(tag);
  if (value !== undefined) element.textContent = value;
  return element;
}

function renderResults() {
  const search = byId("search").value.trim().toLowerCase();
  const matched = rows.filter(row => !search || Object.values(row.answers).some(answer => answerText(answer).toLowerCase().includes(search)));
  count.textContent = matched.length + (matched.length === 1 ? " response" : " responses");
  output.replaceChildren(...matched.map(row => {
    const item = node("details"), list = node("dl");
    item.className = "response";
    const title = node("summary", answerText(row.answers.title));
    title.append(node("span", [answerText(row.answers.name) || "Anonymous", answerText(row.answers.format), displayDate.format(row.submittedAt)].filter(Boolean).join(" · ")));
    for (const question of questions) {
      const value = answerText(row.answers[question.id]);
      if (value && question.id !== "title" && question.id !== "name") list.append(node("dt", question.label), node("dd", value));
    }
    item.append(title, list);
    return item;
  }));
  if (!matched.length) output.append(node("p", search ? "No ideas match your search." : "Member submissions will appear here."));
}

function csvCell(value) {
  const cell = /^[\s]*[=+\-@]/.test(value) ? "'" + value : value;
  return '"' + cell.replaceAll('"', '""') + '"';
}
byId("search").addEventListener("input", renderResults);
byId("export").addEventListener("click", () => {
  const sheet = [["Submitted at (UTC)", ...questions.map(q => q.label)], ...rows.map(row =>
    [row.submittedAt.toISOString(), ...questions.map(q => answerText(row.answers[q.id]))])];
  const url = URL.createObjectURL(new Blob(["\uFEFF" + sheet.map(row => row.map(csvCell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
  const anchor = node("a");
  anchor.href = url;
  anchor.download = "tech-orbit-ideas.csv";
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

if (!configured) status.textContent = "The admin inbox is waiting for the response database and Google sign-in.";
connectGoogle(document.querySelector("[data-google]"), async user => {
  const attempt = ++current;
  byId("inbox").hidden = true;
  byId("export").hidden = true;
  rows = [];
  output.replaceChildren();
  if (!user || user.isAnonymous) {
    status.textContent = "Sign in with the Tech Orbit admin’s Google account.";
    return;
  }
  status.textContent = "Checking access…";
  try {
    const data = await loadIdeas();
    if (attempt !== current) return;
    rows = data;
    status.textContent = "Signed in as Tech Orbit admin";
    byId("inbox").hidden = false;
    byId("export").hidden = false;
    renderResults();
  } catch (error) {
    if (attempt !== current) return;
    status.textContent = error.code === "permission-denied" ? "This Google account is not authorised to read responses." : "Responses could not be loaded. Please try again.";
  }
}, message => { if (message) status.textContent = message; });
