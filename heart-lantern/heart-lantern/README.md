# Heart Lantern 心燈

A student mental wellbeing site built around paper lanterns. Student project, not a medical or crisis service.

## Features

* Daily check-in, sky journal and anonymous lantern wall
* Toolkit: PHQ-4 self-check, worry sorter, thought reframer, generated sounds, wind-down planner, printable support plan
* Exam week tools, breathing, quick guides, hotlines and campus counselling details
* Ze, an AI companion (demo replies, or your own OpenAI-compatible key)
* Campus pulse concept (sample data only)

## Hosting

* **GitHub Pages:** upload `index.html`, `css/` and `js/`. Everything works and data stays in the browser. Lanterns are not shared.
* **With the server:** `npm install`, then `npm start`. Lanterns are shared and students can opt in to sync. Set the `ADMIN_SECRET` environment variable to enable admin deletion.

## Files

`js/lantern.js` (3D lantern and animation), `js/app.js` (main pages), `js/tools.js` (toolkit), `js/data.js` (editable content).
