# Heart Lantern 心燈

A student mental wellbeing site built around paper lanterns. Student project, not a medical or crisis service.

## Features

* Daily check-in, sky journal and anonymous lantern wall
* Toolkit: PHQ-4 self-check, worry sorter, thought reframer, generated sounds, wind-down planner, printable support plan
* Exam week tools, breathing, quick guides, hotlines and campus counselling details
* Ze, an AI companion (demo replies, or your own OpenAI-compatible key)
* Campus pulse concept (sample data only)

## Hosting

* **GitHub Pages:** upload `index.html`, `css/` and `js/`. Data stays in the browser. Lanterns are not shared.
* **With the server:** `npm install`, then `npm start`. Lanterns are shared and students can opt in to sync. Set the `ADMIN_SECRET` environment variable to enable admin deletion.

## Files

`js/lantern.js` (3D lantern and animation), `js/app.js` (main pages), `js/tools.js` (toolkit), `js/data.js` (editable content).

## Cross-device sync on GitHub Pages (Firebase)

1. At https://console.firebase.google.com create a project.
2. Add a Firestore database (Standard edition, production mode, database ID `(default)`).
3. In Firestore, open Rules, paste the contents of `firestore.rules` and publish.
4. In Project settings, add a Web app. Copy `projectId` and `apiKey` into `js/config.js`.
5. Upload `js/config.js`.

A Firebase web API key is meant to be public; the rules are what limit access. Anyone who knows a code can read, change or delete that code's data.
