package sim

import (
	"encoding/json"
	"flag"
	"math"
	"math/rand/v2"
	"os"
	"testing"
)

var update = flag.Bool("update", false, "rewrite testdata/movement.json")

// duel puts a shooter at the left and a target to the right of it, in the open.
func duel() (*World, *Player, *Player) {
	w := NewWorld(1)
	shooter, target := w.Add(1, false), w.Add(2, false)
	shooter.X, shooter.Z = -3, -3
	target.X, target.Z = 3, -3
	shooter.shield, target.shield = 0, 0
	return w, shooter, target
}

func TestPlayersNeverEnterWalls(t *testing.T) {
	random := rand.New(rand.NewPCG(1, 2))
	x, z := -10.0, 0.0
	for range 200_000 {
		x, z = Move(x, z, int8(random.IntN(256)-128), int8(random.IntN(256)-128))
		if math.Abs(x) > HalfWidth-Radius+1e-9 || math.Abs(z) > HalfDepth-Radius+1e-9 {
			t.Fatalf("left the arena at %v, %v", x, z)
		}
		for _, wall := range Walls {
			if math.Abs(x-wall.X) < wall.HalfX && math.Abs(z-wall.Z) < wall.HalfZ {
				t.Fatalf("inside a wall at %v, %v", x, z)
			}
		}
	}
}

func TestDiagonalIsNotFaster(t *testing.T) {
	x, z := Move(-9, -1, 127, 127)
	if distance := math.Hypot(x+9, z+1); distance > Speed*TickSeconds+1e-9 {
		t.Fatalf("moved %v in one tick", distance)
	}
}

func TestBeamHitsAndWallsBlock(t *testing.T) {
	w, shooter, target := duel()
	w.Advance()
	w.Apply(shooter, Input{Seq: 1, Aim: 0, Fire: true, ViewTick: float64(w.Tick)})
	if target.Health != MaxHealth-1 {
		t.Fatalf("health is %d after a hit", target.Health)
	}
	w, shooter, target = duel()
	shooter.Z, target.Z = 0, 0 // The middle block is between them
	w.Advance()
	w.Apply(shooter, Input{Seq: 1, Aim: 0, Fire: true, ViewTick: float64(w.Tick)})
	if target.Health != MaxHealth {
		t.Fatal("the beam went through a wall")
	}
}

func TestReloadLimitsShots(t *testing.T) {
	w, shooter, _ := duel()
	for seq := range uint32(TickRate) {
		w.Apply(shooter, Input{Seq: seq + 1, Aim: math.Pi, Fire: true})
		w.Advance()
	}
	if shots := len(w.TakeShots()); shots != 2 {
		t.Fatalf("%d shots in one second, want 2", shots)
	}
}

// A lagging player aims at where the target was on their screen.
func TestLagCompensation(t *testing.T) {
	w, shooter, target := duel()
	w.Advance()
	seen := w.Tick
	for range 6 {
		w.Apply(target, Input{Seq: target.LastSeq + 1, MoveZ: 127})
		w.Advance()
	}
	if target.Z < -2.2 {
		t.Fatal("the target should have moved out of the line of fire")
	}
	w.Apply(shooter, Input{Seq: 1, Aim: 0, Fire: true, ViewTick: float64(seen)})
	if target.Health != MaxHealth-1 {
		t.Fatal("missed a target that was under the cursor")
	}
}

func TestRewindHasALimit(t *testing.T) {
	w, shooter, target := duel()
	w.Advance()
	seen := w.Tick
	for range MaxRewind + 6 {
		w.Apply(target, Input{Seq: target.LastSeq + 1, MoveZ: 127})
		w.Advance()
	}
	w.Apply(shooter, Input{Seq: 1, Aim: 0, Fire: true, ViewTick: float64(seen)})
	if target.Health != MaxHealth {
		t.Fatal("hit a target using a view that is too old")
	}
}

func TestOddViewTimesAreSafe(t *testing.T) {
	for _, view := range []float64{-1e9, 0, 1e9, math.NaN()} {
		w, shooter, _ := duel()
		w.Advance()
		w.Apply(shooter, Input{Seq: 1, Fire: true, ViewTick: view})
	}
}

func TestDeathScoreAndRespawn(t *testing.T) {
	w, shooter, target := duel()
	target.Health = 1
	w.Advance()
	w.Apply(shooter, Input{Seq: 1, Aim: 0, Fire: true, ViewTick: float64(w.Tick)})
	if target.Alive() || shooter.Score != 1 {
		t.Fatalf("alive %v, score %d", target.Alive(), shooter.Score)
	}
	for range RespawnTicks + 1 {
		w.Advance()
	}
	if !target.Alive() || !target.Shielded() {
		t.Fatal("the target should be back, with a shield")
	}
}

type movementCase struct {
	X      float64      `json:"x"`
	Z      float64      `json:"z"`
	Moves  [][2]int8    `json:"moves"`
	Places [][2]float64 `json:"places"`
}

// The browser predicts movement in JavaScript. This file holds paths computed
// here, and the client tests must reproduce them.
func TestMovementFile(t *testing.T) {
	const path = "../testdata/movement.json"
	random := rand.New(rand.NewPCG(7, 7))
	cases := []movementCase{}
	for _, start := range spawns {
		c := movementCase{X: start[0], Z: start[1]}
		x, z := c.X, c.Z
		for range 12 {
			move := [2]int8{int8(random.IntN(255) - 127), int8(random.IntN(255) - 127)}
			for range 12 {
				x, z = Move(x, z, move[0], move[1])
				c.Moves = append(c.Moves, move)
				c.Places = append(c.Places, [2]float64{x, z})
			}
		}
		cases = append(cases, c)
	}
	got, err := json.Marshal(map[string]any{
		"tickRate": TickRate, "halfWidth": HalfWidth, "halfDepth": HalfDepth, "radius": Radius, "speed": Speed,
		"beamRange": BeamRange, "beamTicks": BeamTicks, "walls": Walls, "cases": cases,
	})
	if err != nil {
		t.Fatal(err)
	}
	if *update {
		if err := os.WriteFile(path, append(got, '\n'), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	want, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	if string(want) != string(got)+"\n" {
		t.Fatal("movement changed: run go test ./sim -update, then the client tests")
	}
}

func BenchmarkTick(b *testing.B) {
	w := NewWorld(3)
	bots := map[uint8]*Bot{}
	for id := uint8(1); id <= 8; id++ {
		w.Add(id, true)
		bots[id] = &Bot{}
	}
	for b.Loop() {
		for _, p := range w.Players {
			w.Apply(p, bots[p.ID].Think(w, p))
		}
		w.Advance()
		w.TakeShots()
	}
}
