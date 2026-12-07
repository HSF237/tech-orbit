import { firebaseConfig } from "./firebase-config.js";

export const configured = Boolean(firebaseConfig?.apiKey && firebaseConfig?.projectId && firebaseConfig?.appId && firebaseConfig?.authDomain);
const sdk = "https://www.gstatic.com/firebasejs/11.10.0/";
let client;

export function firebaseClient() {
  if (!configured) return Promise.reject(new Error("The response database is waiting for setup."));
  client ??= Promise.all([import(sdk + "firebase-app.js"), import(sdk + "firebase-auth.js")])
    .then(([app, authModule]) => {
      const application = app.initializeApp(firebaseConfig);
      return { application, authModule, auth: authModule.getAuth(application) };
    });
  return client;
}

export function connectGoogle(button, callback, report) {
  if (!configured) return;
  firebaseClient().then(({ auth, authModule }) => {
    const label = button.querySelector("[data-label]");
    function sync(user) {
      label.textContent = user && !user.isAnonymous ? "Sign out" : "Sign in with Google";
      button.disabled = false;
      callback(user);
    }
    authModule.onAuthStateChanged(auth, sync);
    button.addEventListener("click", async () => {
      button.disabled = true;
      report("");
      try {
        if (auth.currentUser && !auth.currentUser.isAnonymous) await authModule.signOut(auth);
        else {
          const provider = new authModule.GoogleAuthProvider();
          provider.setCustomParameters({ prompt: "select_account" });
          await authModule.signInWithPopup(auth, provider);
        }
      } catch (error) {
        if (error.code === "auth/popup-blocked") report("Allow pop-ups for this site to sign in with Google.");
        else if (error.code !== "auth/popup-closed-by-user") report("Google sign-in is unavailable. Please try again.");
      } finally {
        button.disabled = false;
      }
    });
  }).catch(() => report("Google sign-in could not be loaded."));
}

function valueFor(value) {
  if (Array.isArray(value)) return { arrayValue: { values: value.map(item => ({ stringValue: item })) } };
  return { stringValue: value };
}

export async function saveIdea(id, answers) {
  const { auth, authModule } = await firebaseClient();
  await auth.authStateReady();
  const user = auth.currentUser ?? (await authModule.signInAnonymously(auth)).user;
  const token = await user.getIdToken();
  const project = encodeURIComponent(firebaseConfig.projectId);
  const url = new URL("https://firestore.googleapis.com/v1/projects/" + project + "/databases/(default)/documents/orbitIdeaSubmissions");
  url.searchParams.set("documentId", id);
  const values = Object.fromEntries(Object.entries(answers).map(([key, value]) => [key, valueFor(value)]));
  const result = await fetch(url, {
    method: "POST",
    headers: { authorization: "Bearer " + token, "content-type": "application/json" },
    body: JSON.stringify({ fields: {
      submittedAt: { timestampValue: new Date().toISOString() },
      authorUid: { stringValue: user.uid },
      answers: { mapValue: { fields: values } },
    } }),
  });
  if (result.ok) return;
  const body = await result.json().catch(() => null);
  if (result.status === 409 && body?.error?.status === "ALREADY_EXISTS") return;
  throw new Error("Your idea could not be saved. Your draft is still here.");
}

export async function loadIdeas() {
  const { application } = await firebaseClient();
  const fs = await import(sdk + "firebase-firestore.js");
  const db = fs.getFirestore(application);
  const collection = fs.collection(db, "orbitIdeaSubmissions");
  const snapshot = await fs.getDocs(fs.query(collection, fs.orderBy("submittedAt", "desc")));
  return snapshot.docs.map(doc => {
    const row = doc.data();
    return { id: doc.id, submittedAt: row.submittedAt.toDate(), answers: row.answers };
  });
}
