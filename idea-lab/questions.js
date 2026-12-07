const line = (id, label, example, max, required = false) => ({ id, label, example, max, required, kind: "line" });
const text = (id, label, example, max = 650, required = false) => ({ id, label, example, max, required, kind: "text" });
const choice = (id, label, options, limit = 1) => ({ id, label, options, limit, kind: limit > 1 ? "multiple" : "single" });

export const steps = [
  { name: "The spark", title: "Start with a spark.", hint: "A rough idea is perfect. Tell us what you wish existed.", art: "spark", motion: true, questions: [
    line("title", "What would you call your project?", "e.g. AfterSchool Radar", 90, true),
    text("problem", "What problem would it solve?", "What is frustrating, slow, confusing, or missing right now?"),
    line("audience", "Who would use it?", "e.g. Students who take the school bus", 150),
    choice("category", "What is your idea about?", ["School", "Community", "Everyday life", "Environment", "Games & fun", "Accessibility", "Something else"], 2),
  ] },
  { name: "The idea", title: "Show us the idea.", hint: "Imagine you’re explaining it to a friend for the first time.", art: "sketch", questions: [
    text("pitch", "How would your project work?", "Describe what it does and what someone could do with it.", 900, true),
    choice("format", "What would you want to make?", ["Website", "Mobile app", "Game", "Robot or gadget", "Something else", "Still deciding"]),
    text("features", "Which features should come first?", "List the two or three features that matter most."),
    text("difference", "What would make it different from what already exists?", "A new feature, a simpler experience, or a group that’s being overlooked."),
  ] },
  { name: "The build", title: "Make it buildable.", hint: "Think about what Tech Orbit could make and try out together.", art: "launch", motion: true, questions: [
    text("prototype", "What could we make for the first demo?", "Think of one screen, one game level, or one working feature."),
    text("resources", "What tools, skills, or materials might we need?", "e.g. Figma, JavaScript, a dataset, or an Arduino kit"),
    choice("timeline", "How long might the first demo take?", ["One session", "One week", "Two to four weeks", "More than a month", "Not sure"]),
    text("challenge", "What might be the hardest part?", "Think about time, cost, complexity, or getting people to try it."),
    text("success", "How would we know it’s working for people?", "e.g. Five students can find their bus time without asking anyone."),
  ] },
  { name: "Your part", title: "Find your role.", hint: "Tell us if you’d like to join the team or just share the idea.", art: "team", questions: [
    choice("roles", "How would you like to help?", ["Coding", "Design", "Research", "Testing", "Hardware", "Presenting", "Just sharing the idea"], 6),
    choice("availability", "How much time could you give each week?", ["Up to 1 hour", "1–2 hours", "3+ hours", "Depends on the project", "Just sharing the idea"]),
    text("extra", "Any other project ideas or suggestions?", "Another project, a twist on this one, or something Tech Orbit could do.", 900),
    line("name", "What name should we use for you?", "First name or nickname", 60),
  ] },
];

export const questions = steps.flatMap((step) => step.questions);
export const answerText = (value) => Array.isArray(value) ? value.join(", ") : (value ?? "");
