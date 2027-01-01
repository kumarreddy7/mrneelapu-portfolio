package sim

import "math"

// Input is what a player asks for in one tick. The server decides what happens.
type Input struct {
	Seq          uint32
	MoveX, MoveZ int8    // -127 to 127
	Aim          float64 // Radians. 0 points along +X
	Fire         bool
	ViewTick     float64 // The moment of the game the player was looking at
}

type Player struct {
	ID       uint8
	Bot      bool
	X, Z     float64
	Aim      float64
	Health   int
	Score    int
	LastSeq  uint32
	reload   int
	respawn  int
	shield   int
	history  [historyLength]place
	recorded int
}

type place struct {
	x, z  float64
	alive bool
}

// Shot is a beam that was fired. Hit is 0 when it hit no one.
type Shot struct {
	Shooter, Hit           uint8
	Killed                 bool
	FromX, FromZ, ToX, ToZ float64
}

type World struct {
	Tick    uint32
	Players []*Player
	Shots   []Shot // Fired since the last call to TakeShots
	random  uint32
}

func NewWorld(seed uint32) *World {
	if seed == 0 {
		seed = 1
	}
	return &World{random: seed}
}

func (w *World) next() uint32 {
	w.random ^= w.random << 13
	w.random ^= w.random >> 17
	w.random ^= w.random << 5
	return w.random
}

// Chance returns a number from 0 up to 1.
func (w *World) Chance() float64 { return float64(w.next()) / (1 << 32) }

func (w *World) Find(id uint8) *Player {
	for _, p := range w.Players {
		if p.ID == id {
			return p
		}
	}
	return nil
}

func (w *World) Add(id uint8, bot bool) *Player {
	p := &Player{ID: id, Bot: bot}
	w.Players = append(w.Players, p)
	w.place(p)
	return p
}

func (w *World) Remove(id uint8) {
	for i, p := range w.Players {
		if p.ID == id {
			w.Players = append(w.Players[:i], w.Players[i+1:]...)
			return
		}
	}
}

func (p *Player) Alive() bool    { return p.Health > 0 }
func (p *Player) Shielded() bool { return p.shield > 0 }

// place puts a player at the spawn point farthest from everyone else.
func (w *World) place(p *Player) {
	best, bestDistance := 0, -1.0
	offset := int(w.next() % uint32(len(spawns)))
	for k := range spawns {
		i := (k + offset) % len(spawns)
		nearest := math.Inf(1)
		for _, other := range w.Players {
			if other != p && other.Alive() {
				nearest = math.Min(nearest, math.Hypot(other.X-spawns[i][0], other.Z-spawns[i][1]))
			}
		}
		if nearest > bestDistance {
			best, bestDistance = i, nearest
		}
	}
	p.X, p.Z = spawns[best][0], spawns[best][1]
	p.Health = MaxHealth
	p.shield = ShieldTicks
	p.recorded = 0 // A shot must not rewind to before the respawn.
}

// Move applies one tick of movement. It must match move() in src/aura/rules.js.
func Move(x, z float64, moveX, moveZ int8) (float64, float64) {
	dx, dz := float64(moveX)/127, float64(moveZ)/127
	if length := math.Sqrt(dx*dx + dz*dz); length > 1 {
		dx /= length
		dz /= length
	}
	x += dx * Speed * TickSeconds
	z += dz * Speed * TickSeconds
	for _, wall := range Walls {
		x, z = pushOut(x, z, wall)
	}
	x = math.Max(-HalfWidth+Radius, math.Min(HalfWidth-Radius, x))
	z = math.Max(-HalfDepth+Radius, math.Min(HalfDepth-Radius, z))
	return x, z
}

// pushOut moves a circle out of a wall, so players slide along it.
func pushOut(x, z float64, wall Box) (float64, float64) {
	nearX := math.Max(wall.X-wall.HalfX, math.Min(wall.X+wall.HalfX, x))
	nearZ := math.Max(wall.Z-wall.HalfZ, math.Min(wall.Z+wall.HalfZ, z))
	dx, dz := x-nearX, z-nearZ
	squared := dx*dx + dz*dz
	if squared >= Radius*Radius {
		return x, z
	}
	if squared > 0 {
		distance := math.Sqrt(squared)
		return nearX + dx/distance*Radius, nearZ + dz/distance*Radius
	}
	// The centre is inside the wall: leave by the closest side.
	left, right := x-(wall.X-wall.HalfX), wall.X+wall.HalfX-x
	back, front := z-(wall.Z-wall.HalfZ), wall.Z+wall.HalfZ-z
	switch math.Min(math.Min(left, right), math.Min(back, front)) {
	case left:
		return wall.X - wall.HalfX - Radius, z
	case right:
		return wall.X + wall.HalfX + Radius, z
	case back:
		return x, wall.Z - wall.HalfZ - Radius
	default:
		return x, wall.Z + wall.HalfZ + Radius
	}
}

// Apply runs one input for one player.
func (w *World) Apply(p *Player, in Input) {
	p.LastSeq = in.Seq
	if !p.Alive() {
		return
	}
	p.X, p.Z = Move(p.X, p.Z, in.MoveX, in.MoveZ)
	p.Aim = in.Aim
	if in.Fire && p.reload == 0 {
		p.reload = BeamTicks
		p.shield = 0
		w.shoot(p, in.ViewTick)
	}
}

// Advance ends the tick: timers run and positions are stored for rewinding.
func (w *World) Advance() {
	w.Tick++
	for _, p := range w.Players {
		if p.reload > 0 {
			p.reload--
		}
		if p.shield > 0 {
			p.shield--
		}
		if !p.Alive() {
			p.respawn--
			if p.respawn <= 0 {
				w.place(p)
			}
		}
		p.history[w.Tick%historyLength] = place{p.X, p.Z, p.Alive()}
		if p.recorded < historyLength {
			p.recorded++
		}
	}
}

// at returns where a player was at an earlier moment, between two ticks if needed.
func (w *World) at(p *Player, view float64) (float64, float64, bool) {
	oldest := float64(w.Tick) - math.Min(MaxRewind, float64(p.recorded-1))
	if p.recorded == 0 || view >= float64(w.Tick) || math.IsNaN(view) {
		return p.X, p.Z, p.Alive()
	}
	view = math.Max(view, oldest)
	before := uint32(math.Floor(view))
	a := p.history[before%historyLength]
	if before == w.Tick {
		return a.x, a.z, a.alive
	}
	b := p.history[(before+1)%historyLength]
	t := view - float64(before)
	return a.x + (b.x-a.x)*t, a.z + (b.z-a.z)*t, a.alive && b.alive
}

// shoot fires a beam. Other players are checked where the shooter saw them, so
// a player with lag can aim at what is on their screen. MaxRewind limits how
// far back that goes, so nobody is hit long after reaching cover.
func (w *World) shoot(shooter *Player, view float64) {
	dx, dz := math.Cos(shooter.Aim), math.Sin(shooter.Aim)
	reach := BeamRange
	for _, wall := range Walls {
		if d, ok := rayBox(shooter.X, shooter.Z, dx, dz, wall); ok && d < reach {
			reach = d
		}
	}
	var victim *Player
	for _, p := range w.Players {
		if p == shooter || !p.Alive() || p.Shielded() {
			continue
		}
		x, z, alive := w.at(p, view)
		if !alive {
			continue
		}
		if d, ok := rayCircle(shooter.X, shooter.Z, dx, dz, x, z); ok && d < reach {
			reach, victim = d, p
		}
	}
	shot := Shot{Shooter: shooter.ID, FromX: shooter.X, FromZ: shooter.Z, ToX: shooter.X + dx*reach, ToZ: shooter.Z + dz*reach}
	if victim != nil {
		shot.Hit = victim.ID
		victim.Health--
		if victim.Health == 0 {
			shot.Killed = true
			victim.respawn = RespawnTicks
			shooter.Score++
		}
	}
	w.Shots = append(w.Shots, shot)
}

// TakeShots returns the shots since the last call and clears them.
func (w *World) TakeShots() []Shot {
	shots := w.Shots
	w.Shots = nil
	return shots
}

func rayCircle(x, z, dx, dz, cx, cz float64) (float64, bool) {
	along := (cx-x)*dx + (cz-z)*dz
	if along < 0 {
		return 0, false
	}
	offX, offZ := x+dx*along-cx, z+dz*along-cz
	gap := Radius*Radius - offX*offX - offZ*offZ
	if gap < 0 {
		return 0, false
	}
	return math.Max(0, along-math.Sqrt(gap)), true
}

func rayBox(x, z, dx, dz float64, b Box) (float64, bool) {
	near, far := 0.0, math.Inf(1)
	for _, axis := range [2][4]float64{{x, dx, b.X, b.HalfX}, {z, dz, b.Z, b.HalfZ}} {
		from, direction, centre, half := axis[0], axis[1], axis[2], axis[3]
		if math.Abs(direction) < 1e-9 {
			if math.Abs(from-centre) > half {
				return 0, false
			}
			continue
		}
		t1, t2 := (centre-half-from)/direction, (centre+half-from)/direction
		near = math.Max(near, math.Min(t1, t2))
		far = math.Min(far, math.Max(t1, t2))
	}
	return near, near <= far
}

// Visible reports whether no wall stands between two points.
func Visible(x, z, toX, toZ float64) bool {
	distance := math.Hypot(toX-x, toZ-z)
	if distance == 0 {
		return true
	}
	for _, wall := range Walls {
		if d, ok := rayBox(x, z, (toX-x)/distance, (toZ-z)/distance, wall); ok && d < distance {
			return false
		}
	}
	return true
}
