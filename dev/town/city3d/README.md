# 3D city (Harley, 30 Dec 2026)
"We need to build a 3d version of this. Before taking it into the game we will work on it as a seperate artifact for quick iteration. When its finalised we will merge into the real project."
- Artifact: https://claude.ai/artifact/WV7hRzQPqQPwbYpwCtNVjk (slug eec5f953-185e-49b6-8302-a207ff4950f7) = the files of this folder (index.html, city.js, city.json, img/, models/). Also on GitHub Pages: /kingdom-strategy/dev/town/city3d/
- city.js = the city itself (three.js 0.170, no page parts); index.html = buttons and sliders for trying things. The game loads city.js at the merge; Unity can't run WebGL pages, so there it is a Unity scene from the same city.json + models.
- build_models.mjs: the 2K game models -> models/*.glb (colour 1024, normal + glow 512; tower and wall with fewer triangles). build_layout.py: city.json + ground pictures from compose.py's layout. Run the models first (their sizes go into city.json for the loading bar).
- check.js: headless pictures (not a phone).
- "Copy for Claude" in Settings gives his slider values and moved buildings as text: put them into CFG (city.js) / LAYOUT.
- Glows to list in dev/GLOWS.md at the merge: lamp light and light pools (evening, night), window glow; real shadows from the sun, drawn once.
