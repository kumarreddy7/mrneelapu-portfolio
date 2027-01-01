package sim

import "math"

// Bot chooses inputs for one computer player. It sees only positions, the same
// as a person would, and sends ordinary inputs.
type Bot struct {
	goalX, goalZ float64
	until        uint32
	side         float64
	aimError     float64
}

func toMove(v float64) int8 { return int8(math.Round(math.Max(-1, math.Min(1, v)) * 127)) }

func (b *Bot) Think(w *World, me *Player) Input {
	in := Input{Seq: me.LastSeq + 1, Aim: me.Aim, ViewTick: float64(w.Tick)}
	if !me.Alive() {
		return in
	}
	var target *Player
	nearest := 9.0
	for _, p := range w.Players {
		if p == me || !p.Alive() {
			continue
		}
		if d := math.Hypot(p.X-me.X, p.Z-me.Z); d < nearest && Visible(me.X, me.Z, p.X, p.Z) {
			nearest, target = d, p
		}
	}
	if w.Tick >= b.until || math.Hypot(b.goalX-me.X, b.goalZ-me.Z) < 0.6 {
		b.goalX = (w.Chance()*2 - 1) * (HalfWidth - 1.5)
		b.goalZ = (w.Chance()*2 - 1) * (HalfDepth - 1.5)
		b.until = w.Tick + 40 + w.next()%60
		b.side = 1
		if w.Chance() < 0.5 {
			b.side = -1
		}
		b.aimError = (w.Chance()*2 - 1) * 0.22
	}

	goX, goZ := b.goalX-me.X, b.goalZ-me.Z
	if target != nil {
		dx, dz := (target.X-me.X)/nearest, (target.Z-me.Z)/nearest
		// Circle the target, and keep a middle distance.
		pull := (nearest - 5) * 0.3
		goX, goZ = -dz*b.side+dx*pull, dx*b.side+dz*pull
		in.Aim = math.Atan2(dz, dx) + b.aimError
		in.Fire = w.Chance() < 0.035
	} else if length := math.Hypot(goX, goZ); length > 0 {
		in.Aim = math.Atan2(goZ, goX)
	}
	if length := math.Hypot(goX, goZ); length > 0 {
		in.MoveX, in.MoveZ = toMove(goX/length*0.8), toMove(goZ/length*0.8)
	}
	return in
}
