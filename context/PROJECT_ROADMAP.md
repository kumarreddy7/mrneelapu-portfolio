# Project Roadmap

The site shows seven projects and two planned ones. This file has the build plan for five of them, built one at a time. Together they cover AI, customer-facing engineering, system design, web, games and XR. The other four are under [Other projects on the site](#other-projects-on-the-site).

The text shown to visitors is in `src/data/content.js`. If the two disagree, `content.js` is right.

## Rules

1. One project at a time. The next starts when the current one meets its "done when" list.
2. Nothing is shown as built until there is a working demo and source code.
3. Every number on the site comes from a test that others can rerun.
4. Each project ends with a short write-up: the problem, the choices, what failed, what was measured.
5. The author can explain every part without notes. If not, the project is not done.

## Coverage

| Project | AI | FDE | System design | Web | Games | XR |
|---|---|---|---|---|---|---|
| 1. Field Assist | main | main | yes | yes | | |
| 2. Aura Protocol | | | main | yes | main | |
| 3. Visionary XR | | | | yes | | main |
| 4. Repair Guide MR | yes | yes | yes | | yes | main |
| 5. Neon Nexus | | | | yes | main | |

FDE is forward deployed engineering: taking a customer's problem from first meeting to working deployment.

## 1. Field Assist

Answers repair questions from equipment manuals, with page citations.

Status: version 1 is live. Keyword search, citations, the "not found" path, the question set and the web client are done. Vector search, the language model, login, per-customer data and the customer discovery document are not.

Steps:

1. Pick two or three public manuals whose licence allows this use. Write 50 test questions with known answers, including some the manuals cannot answer.
2. Load and split the documents. Build keyword search and vector search, and measure both on the test set.
3. Answer from retrieved text only, with citations and a "not found" path.
4. Web client with the source page beside the answer.
5. Login, separate data per customer, rate limits, logs, cost tracking.
6. Deploy. Write the setup guide and a one-page customer discovery document.

Done when: public demo, published accuracy, latency and cost per question, setup guide tested from a clean machine.

Be able to explain: why this chunk size, keyword against vector search, how wrong answers are caught, how customer data stays separate, what changes at 100 times the load.

Needs: a language model API key with a spending limit, and a small host with PostgreSQL.

## 2. Aura Protocol

Multiplayer server that owns the game state, with a browser arena game.

Status: version 1 is live at `/aura/`. The server, prediction, interpolation, lag compensation, reconnect, matchmaking, metrics and load test are done. A public online server is not hosted yet, so the demo runs the server inside the visitor's browser.

Left to do: host the server, then run the load test across a real network. Redis is only needed once there is more than one server.

Be able to explain: why the server decides, tick rate against bandwidth, what happens when a server dies, WebSockets against UDP, and why lag compensation has a limit.

## 3. Visionary XR

Workspace of floating windows, moved by hand, in the browser.

Status: version 1 is at `/visionary/`. Mouse, touch, webcam hands, headset hands, controllers and passthrough work behind one input layer. The headset part was tested with a simulated Quest 3 only.

Left to do:

1. Try it on a real Meta Quest: frame rate, comfort, size of text, pinch feel.
2. Save the windows for the next visit.
3. Place windows on real walls in passthrough.

Done when: holds the display refresh rate on a Meta Quest, and works on a laptop from the same link.

Be able to explain: coordinate spaces, pinch detection, the one euro filter, comfort rules, where frame time goes.

## 4. Repair Guide MR

Spark plug change on an aircraft cylinder, step by step, with quotes from the FAA handbook.

Status: version 1 is at `/repair-guide/`, with its own island. Built for the browser and not with Unity, because there is no headset to test a Unity build on and a link is easier to open. Mouse, touch, webcam hands, headset hands and controllers, and passthrough work. The headset part was tested with a simulated Quest 3 only.

Left to do:

1. Webcam check with real hands.
2. Record one full repair.
3. On a real headset: passthrough, size of text, reach.

Done when: one complete repair is done in the headset and recorded in one take.

Be able to explain: why rules and 3D view are apart, how quotes are tested, what happens without a network, pointing against direct touch.

## 5. Neon Nexus

WebGL2 engine with an Entity Component System.

Steps: typed-array ECS with tests, instanced renderer, simulation worker, culling, benchmark page with a Three.js comparison.

Done when: anyone can run the benchmark in a browser and see both results.

Be able to explain: memory layout, draw calls, and when Three.js is the better choice.

## Other projects on the site

These have no build plan here, and their source code is not in this repository.

| Project | What it is | Status | Where |
|---|---|---|---|
| HiringHat | Hiring platform that runs first-round interviews by voice with AI | Private code | <https://hiringhat.com/> |
| Stepwise | Learning platform for colleges that teaches programming by showing each step as it happens | Private, no link on the site | Walkthrough on request |
| Botuga | Third-person mobile shooter in an abandoned shipyard, made in Unity 6 | In development, single player. The browser version is playable | `/botuga/` |
| Quick Drop | Sends files, text or links to another device with a 4-digit code | Live | <https://qdrp.pages.dev/> |

HiringHat and Stepwise get a short text and the official link only, never code. Stepwise has no official link in `content.js` yet.

Open questions:

- Botuga: what is left to do, and when does it count as done?
- Quick Drop: is more work planned, or is it finished?

## Alongside the projects

- System design: one written design each week, starting with the project in progress.
- Coding interviews: regular practice in one language.
- C++ and graphics basics, if applying to engine roles.
