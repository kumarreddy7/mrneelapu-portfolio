# Project Roadmap

Five projects, built one at a time. Together they cover AI, customer-facing engineering, system design, web, games and XR.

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

Steps:

1. Fixed-tick simulation in Go with tests and no networking.
2. WebSocket protocol and one playable room.
3. Client prediction, correction, and smoothing of other players. Add a lag and packet delay switch to the demo.
4. Several rooms, matchmaking, reconnect, Redis.
5. Metrics, then load tests with bots.

Done when: two browsers play smoothly through added lag, and the load test report states hardware, method and limits.

Be able to explain: why the server decides, tick rate against bandwidth, what happens when a server dies, WebSockets against UDP.

Needs: a host that allows long-lived connections. Vercel does not suit the game server.

## 3. Visionary XR

Hand-tracked workspace in the headset browser.

Steps:

1. Three.js scene with mouse controls.
2. WebXR session, controllers, then hands, behind one input layer.
3. Panels, buttons, grab and throw.
4. Passthrough and placement in the room.
5. Frame time profiling on the headset.

Done when: holds the display refresh rate on a Meta Quest, and works on a laptop from the same link.

Be able to explain: coordinate spaces, pinch detection, comfort rules, where frame time goes.

Needs: a Meta Quest for real testing. An emulator covers early steps only.

## 4. Repair Guide MR

Unity mixed reality client for Field Assist.

Steps: OpenXR project and passthrough, anchored repair steps, voice questions to the Field Assist API, offline steps, recorded full repair.

Done when: one complete repair is done in the headset and recorded in one take.

Needs: projects 1 and 3 finished, Unity, a Meta Quest.

## 5. Neon Nexus

WebGL2 engine with an Entity Component System.

Steps: typed-array ECS with tests, instanced renderer, simulation worker, culling, benchmark page with a Three.js comparison.

Done when: anyone can run the benchmark in a browser and see both results.

Be able to explain: memory layout, draw calls, and when Three.js is the better choice.

## Alongside the projects

- System design: one written design each week, starting with the project in progress.
- Coding interviews: regular practice in one language.
- C++ and graphics basics, if applying to engine roles.
