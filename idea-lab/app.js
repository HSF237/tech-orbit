import { steps, answerText } from "./questions.js";
import { configured, connectGoogle, saveIdea } from "./backend.js";

const byId = id => document.getElementById(id);
const key = "tech-orbit-idea-draft-v1";
const form = byId("idea-form"), next = byId("next"), error = byId("error");
const reviewIndex = steps.length;
let answers = {}, current = 0, reached = 0, requestId, sending = false, complete = false;

try {
  const saved = JSON.parse(localStorage.getItem(key) || "null");
  if (saved?.answers && Number.isInteger(saved.current) && Number.isInteger(saved.reached)
      && saved.current >= 0 && saved.reached >= saved.current && saved.reached <= reviewIndex) {
    ({ answers, current, reached, requestId } = saved);
  }
} catch {}

function node(tag, className, text) {
  const result = document.createElement(tag);
  if (className) result.className = className;
  if (text !== undefined) result.textContent = text;
  return result;
}

function draft() {
  const badge = byId("draft-status");
  try {
    if (Object.keys(answers).length) {
      localStorage.setItem(key, JSON.stringify({ answers, current, reached, requestId }));
      badge.textContent = "Draft saved on this device";
    } else {
      localStorage.removeItem(key);
      badge.textContent = "Your draft stays on this device";
    }
  } catch {
    badge.textContent = "Draft available in this tab";
  }
}

function update(id, value) {
  requestId = undefined;
  if (value?.length) answers[id] = value;
  else delete answers[id];
  draft();
}

function renderProgress() {
  const number = Math.min(current + 1, reviewIndex);
  byId("step-count").textContent = complete ? "Done" : number + " / " + reviewIndex;
  byId("progress").setAttribute("aria-valuenow", String(number));
  [...byId("progress").children].forEach((segment, i) => segment.classList.toggle("active", i < number));
  byId("step-list").replaceChildren(...steps.map((step, index) => {
    const li = node("li");
    const button = node("button");
    button.type = "button";
    button.disabled = complete || index > reached;
    if (index === current) button.setAttribute("aria-current", "step");
    const numeral = node("span", "step-index", current > index ? "✓" : String(index + 1));
    numeral.setAttribute("aria-hidden", "true");
    button.append(numeral, node("span", "", step.name));
    button.addEventListener("click", () => {
      if (index !== current && (index < current || form.reportValidity())) goto(index);
    });
    li.append(button);
    return li;
  }));
}

function renderField(question) {
  const choice = Boolean(question.options);
  const field = node(choice ? "fieldset" : "div", "field");
  const label = node(choice ? "legend" : "label", "field-label", question.label);
  label.append(" ", node("span", "field-meta", question.required ? "Required" : "Optional"));
  field.append(label);
  if (!choice) {
    const input = node(question.kind === "line" ? "input" : "textarea");
    input.id = question.id;
    input.name = question.id;
    label.htmlFor = input.id;
    if (input.tagName === "INPUT") {
      input.type = "text";
      input.autocomplete = question.id === "name" ? "nickname" : "off";
    } else input.rows = 3;
    input.placeholder = question.example;
    input.required = Boolean(question.required);
    input.maxLength = question.max;
    input.value = answerText(answers[question.id]);
    const count = node("span", "limit", input.value.length + " / " + question.max);
    count.id = question.id + "-count";
    input.setAttribute("aria-describedby", count.id);
    function check() {
      input.setCustomValidity(question.required && input.value && !input.value.trim() ? "Enter a few words to continue." : "");
    }
    input.addEventListener("input", () => {
      check();
      update(question.id, input.value);
      count.textContent = input.value.length + " / " + question.max;
    });
    check();
    field.append(input, count);
    return field;
  }
  const multiple = question.kind === "multiple";
  const list = node("div", "choice-set"), hint = node("p", "choice-hint"), clear = node("button", "text-button", "Clear selection");
  hint.textContent = multiple ? "Choose up to " + question.limit + "." : "";
  hint.setAttribute("aria-live", "polite");
  clear.hidden = multiple || !answers[question.id];
  clear.type = "button";
  clear.addEventListener("click", () => {
    update(question.id);
    for (const input of list.querySelectorAll("input")) input.checked = false;
    clear.hidden = true;
    list.querySelector("input").focus();
  });
  const existing = multiple ? (answers[question.id] ?? []) : [answers[question.id]];
  for (const option of question.options) {
    const tag = node("label", "choice"), input = node("input");
    input.type = multiple ? "checkbox" : "radio";
    input.name = question.id;
    input.value = option;
    input.checked = existing.includes(option);
    input.addEventListener("change", () => {
      if (!multiple) {
        update(question.id, option);
        clear.hidden = false;
        return;
      }
      const checked = [...list.querySelectorAll("input:checked")].map(selected => selected.value);
      if (checked.length > question.limit) {
        input.checked = false;
        hint.textContent = "You’ve selected the maximum of " + question.limit + ".";
      } else {
        update(question.id, checked);
        hint.textContent = "Choose up to " + question.limit + ".";
      }
    });
    tag.append(input, node("span", "", option));
    list.append(tag);
  }
  field.append(list, hint, clear);
  return field;
}

function renderReview() {
  return steps.map((step, i) => {
    const section = node("section", "review"), header = node("div", "review-head"), details = node("dl");
    const edit = node("button", "text-button", "Edit");
    edit.type = "button";
    edit.setAttribute("aria-label", "Edit " + step.name);
    edit.addEventListener("click", () => goto(i));
    header.append(node("h3", "", step.name), edit);
    for (const question of step.questions) {
      const value = answerText(answers[question.id]).trim();
      if (value) details.append(node("dt", "", question.label), node("dd", "", value));
    }
    section.append(header, details.childElementCount ? details : node("p", "", "No answers in this section."));
    return section;
  });
}

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const art = byId("stage-art");
let motionIndex = 0;
function renderArt(step) {
  const image = step?.art ?? "tools";
  const play = byId("play-art");
  art.src = "./art/" + image + ".gif";
  play.hidden = !step?.motion || reducedMotion.matches;
  play.onclick = () => {
    if (reducedMotion.matches) return;
    art.src = "./art/" + image + "-motion.gif?play=" + (++motionIndex);
  };
}

function render(focus = false) {
  const step = steps[current];
  byId("form-eyebrow").textContent = step ? "STEP " + (current + 1) + " OF " + reviewIndex : "FINAL REVIEW";
  byId("step-title").textContent = step ? step.title : "Check your idea.";
  byId("step-detail").textContent = step ? step.hint : "Responses can only be read by the Tech Orbit admin.";
  byId("fields").replaceChildren(...(step ? step.questions.map(renderField) : renderReview()));
  next.textContent = step ? current === reviewIndex - 1 ? "Review answers" : "Continue" : "Submit idea";
  next.disabled = !step && !configured;
  byId("back").hidden = current === 0;
  error.hidden = true;
  if (!step && !configured) {
    error.textContent = "The form is in preview. Your draft will stay on this device until submissions open.";
    error.hidden = false;
  }
  renderProgress();
  renderArt(step);
  if (focus) {
    byId("step-title").focus({ preventScroll: true });
    byId("card").scrollIntoView({ block: "start" });
  }
}

function goto(index) {
  if (sending) return;
  current = index;
  reached = Math.max(reached, index);
  render(true);
  draft();
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  if (sending) return;
  if (current < reviewIndex) return goto(current + 1);
  if (!configured) return;
  const missing = steps.findIndex(step => step.questions.some(q => q.required && !answerText(answers[q.id]).trim()));
  if (missing >= 0) {
    goto(missing);
    form.reportValidity();
    return;
  }
  const clean = Object.fromEntries(Object.entries(answers).map(([id, value]) => [id, typeof value === "string" ? value.trim() : value]).filter(([, value]) => value.length));
  const load = next.textContent;
  sending = true;
  next.disabled = true;
  next.textContent = "Sending…";
  error.hidden = true;
  try {
    requestId ??= crypto.randomUUID();
    draft();
    await saveIdea(requestId, clean);
    complete = true;
    answers = {};
    requestId = undefined;
    draft();
    form.hidden = true;
    byId("success").hidden = false;
    if (!reducedMotion.matches) byId("success-art").src = "./art/celebrate-motion.gif";
    byId("success-title").focus();
    renderProgress();
  } catch {
    error.textContent = "Your idea could not be saved. Your draft is still here. Please try again.";
    error.hidden = false;
  } finally {
    sending = false;
    next.disabled = false;
    next.textContent = load;
  }
});
byId("back").addEventListener("click", () => goto(current - 1));
byId("again").addEventListener("click", () => {
  complete = false;
  reached = 0;
  byId("success").hidden = true;
  form.hidden = false;
  goto(0);
});
const prompts = [
  "What does your class keep asking in the group chat? Could a small app answer it?",
  "Picture your school or neighbourhood five years from now. What would you add to it?",
  "What could turn something boring into a five-minute game?",
  "Could a tiny robot help with a chore, save water, or remind someone to do something?",
  "Think of a big app you use. Which feature would you rebuild for your friends?",
];
let promptIndex = 0, shareTimer;
byId("prompt-button").addEventListener("click", () => { byId("prompt").textContent = prompts[promptIndex++ % prompts.length]; });
byId("share").addEventListener("click", async () => {
  const url = new URL("./", location.href).href;
  const status = byId("share-feedback");
  try { await navigator.clipboard.writeText(url); status.textContent = "Link copied"; }
  catch { status.textContent = url; }
  clearTimeout(shareTimer);
  shareTimer = setTimeout(() => { status.textContent = ""; }, 6500);
});
reducedMotion.addEventListener("change", () => {
  renderArt(steps[current]);
  if (reducedMotion.matches) byId("success-art").src = "./art/celebrate.gif";
});
const signInStatus = byId("sign-in-status");
const reportAuth = message => {
  signInStatus.textContent = message;
  signInStatus.hidden = !message;
};
connectGoogle(document.querySelector("[data-google]"), user => {
  reportAuth(user && !user.isAnonymous ? "Signed in with Google. You can still leave your name blank on your idea." : "");
}, reportAuth);
if (!configured) {
  const notice = byId("connection-notice");
  notice.textContent = "Preview. Shared submissions and Google sign-in are awaiting setup.";
  notice.hidden = false;
}
render();
draft();
