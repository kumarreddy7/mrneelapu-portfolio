# Aura Protocol

A small multiplayer arena game with a server that decides everything. It was built to show how online games stay responsive and fair over a slow network.

Demo: <https://mrneelapu-portfolio.vercel.app/aura/>

The website is static, so the demo runs this same Go server inside the visitor's browser, compiled to WebAssembly. The opponents are computer players and the page adds the network delay itself. No public online server is hosted yet. The online server works and is tested, and the steps to run it are below.

## Layout

| Path | What it holds |
|---|---|
| `sim/` | Rules: movement, beams, rewinding, computer players. No clock and no network. |
| `room/` | One match: players, inputs, reconnecting, snapshots. |
| `protocol/` | The binary messages. |
| `cmd/server/` | WebSocket server, matchmaking, metrics. |
| `cmd/wasm/` | The same room for the browser demo. |
| `cmd/loadtest/` | Simulated players. |
| `/src/aura/` | The browser client, from the repository root. `netcode.js` and `timeline.js` hold the prediction and interpolation. |

The server runs 30 steps (ticks) a second and sends a snapshot every second tick. A client sends one input per tick: direction, aim, fire, and the moment of the game it was showing.

## Design and trade-offs

**The server has authority.** Clients send what they want to do, never where they are or what they hit. This stops position and hit cheating. It does not stop a program that aims for the player.

**Prediction.** The client moves its own player at once, using a JavaScript copy of the movement rules. Each snapshot says which input the server used last. The client starts from the server's position and repeats the later inputs. Two copies of the rules can drift apart, so Go writes recorded paths to `testdata/movement.json` and the client test must match them within 1e-9. Small corrections are smoothed over a few frames. Corrections above 1.5 m and respawns are shown at once.

**Interpolation.** Other players are drawn between two snapshots, slightly in the past. Nothing is guessed ahead, so they never jump back, but they are always a little late: about 100 ms on a steady connection, more with jitter.

**Lag compensation.** When a player fires, the server checks the hit against where the others were at the moment the shooter was seeing. Without this, players would have to aim ahead by their own delay. The cost is that a target can be hit just after reaching cover on their own screen. The server goes back 10 ticks (a third of a second) at most, which limits that. Above about 200 ms of round trip, the limit is reached and the shooter has to aim ahead of moving targets.

**WebSocket, not UDP.** WebSocket works in every browser and through most firewalls. It runs on TCP, so one lost packet delays everything behind it. Old positions are useless in a game, so an unreliable channel would suit it better. WebTransport or WebRTC would be the next step, at the cost of more complex hosting.

**One goroutine per room.** Only that goroutine touches the match, so game code needs no locks. A room cannot use more than one core, which is far more than it needs. Sending never blocks the room: a client that falls two seconds behind is dropped and can reconnect.

**Credit against speed cheating.** The server uses one input per tick, or two when catching up after a stall. Each player earns one credit per tick, can save eight, and every input costs one. Sending inputs faster than real time therefore does not make anyone faster.

**Reconnecting.** The welcome message holds a random token. A dropped player has 15 seconds to return with it and keep their fighter and score.

## Results

Load test, from `loadtest.json`:

| Measure | Result |
|---|---|
| Simulated players | 400, in 50 rooms, for 20 seconds |
| Failed or dropped connections | 0 |
| Server processor use | 0.4 cores |
| Average time for one tick of a room | 0.027 ms |
| Ticks over 1 ms | 0.5% |
| Time between snapshots (goal 66.7 ms) | 66.67 ms median, 72.75 ms 99th percentile |
| Round trip inside the machine | 0.18 ms median, 5.75 ms 99th percentile |
| Data per player | 1.66 kB/s down, 0.43 kB/s up |

Method: server and load generator on the same 4-core virtual machine (Intel Xeon, 2.1 GHz), started 1 January 2027. Each simulated player sends 30 inputs a second, changes direction at random and fires twice a second. Data counts message contents only, without WebSocket, TCP or TLS overhead. No real network was involved, so this measures the server and not the internet. 400 was the number tested, not a limit that was found.

Browser check, with 200 ms of added round trip in Chromium: the player's own movement was drawn within 40 ms of a key press with prediction on, and after about 300 ms with it off. These timings used a plain 2D picture, because the test machine has no graphics card.

## Limits

- One process, one machine. Rooms are in memory, so a restart ends every match.
- There are no accounts, and matchmaking only fills rooms. It ignores skill and location.
- If a connection dies without closing, the server needs up to 10 seconds to notice. A player who returns before that gets a new fighter instead of their old one.
- Snapshots always hold every player. That is fine for 8, but large matches would need to send only changes and nearby players.
- Players are not hidden behind walls, so a modified client could show everyone.

## Run it

Go 1.27 or later. From this folder:

```bash
go test ./...
ALLOWED_ORIGINS='localhost:*' PORT=8080 go run ./cmd/server
```

From the repository root, in a second terminal:

```bash
npm ci
npm run dev
```

Open `/aura/?server=ws://localhost:8080` in two windows to play against yourself. Without `?server=`, the page uses the version in the browser.

Other commands:

```bash
node --test "src/aura/*.test.js"      # Client tests, from the repository root
./build-wasm.sh                       # Rebuild the browser server after changing Go code
go run ./cmd/loadtest -url ws://localhost:8080 -players 400 -for 20s -out loadtest.json
```

## Host it

Any host that runs containers and allows long WebSocket connections will do. Rooms live in one process, so run exactly one instance and do not let it scale to zero during play.

```bash
docker build -t aura-protocol .
docker run -p 8080:8080 -e ALLOWED_ORIGINS=your-site.example aura-protocol
```

1. Deploy the image. The host must provide HTTPS, because a secure page can only open `wss://` connections.
2. Set `ALLOWED_ORIGINS` to the website's host name. Use commas for more than one.
3. Use `/healthz` as the health check. `/metrics` is in Prometheus format and has no login, so block it from the public.
4. Build the website with `VITE_AURA_SERVER=wss://your-server.example`. If that server cannot be reached, the page says so and starts the version in the browser.

`MAX_ROOMS` (default 200) limits how many matches run at once.
