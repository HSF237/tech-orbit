# Tech Orbit Idea Lab

The form is a standalone page at `/tech-orbit/idea-lab/` on the community’s existing GitHub Pages site. It has four steps, 17 questions, local draft recovery, and a separate response inbox.

## Connect Firebase before opening submissions

1. In a dedicated Firebase project, register a web app and paste its public SDK config into `firebase-config.js`.
2. Enable **Google** and **Anonymous** in Firebase Authentication. Add `hsf237.github.io` to Authentication’s authorised domains.
3. Create a Cloud Firestore database in production mode. From this directory, deploy the rules with `firebase deploy --only firestore:rules --project YOUR_IDEA_LAB_PROJECT`. Deploy these rules to the dedicated Idea Lab project.
4. Sign in on the questionnaire with the admin Google account. In Firebase Authentication, copy that user’s UID. In Firestore, create a document in `orbitIdeaAdmins` with that UID as its document ID. You can add a boolean field named `enabled` as a note. Document presence is the access grant.
5. Open `responses.html` in the browser. Verify the owner can read, another Google account is denied, and a signed-out member can submit a test idea. Delete the test through Firebase Console when finished.

Members can submit without creating a Google login. The app uses a Firebase anonymous session for the write, and the inbox displays the nickname typed into the form or “Anonymous.” Keep Firebase service-account keys out of this repository.
