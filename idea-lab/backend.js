const endpoint = "https://tech-orbit-idea-lab.gauzymound512.chatgpt.site/api/ideas";

export async function saveIdea(id, answers, website) {
  const response = await fetch(endpoint, {
    method: "POST",
    credentials: "omit",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, answers, website }),
  });
  const result = await response.json();
  if (!response.ok || !result.saved) {
    throw new Error("Your idea could not be saved. Your draft is still here.");
  }
}
