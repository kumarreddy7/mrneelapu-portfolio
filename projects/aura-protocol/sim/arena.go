// Package sim holds the rules of the game. It has no networking, no clock and
// no goroutines, so the same inputs always give the same result.
package sim

// The browser client predicts movement with the same numbers. They are copied
// in src/aura/rules.js, and testdata/movement.json fails the client tests if
// the two ever differ.
const (
	TickRate    = 30
	TickSeconds = 1.0 / TickRate
	HalfWidth   = 12.0
	HalfDepth   = 8.0
	Radius      = 0.45
	Speed       = 5.5

	MaxHealth     = 3
	BeamRange     = 11.0
	BeamTicks     = TickRate / 2 // Time between shots
	RespawnTicks  = TickRate * 2
	ShieldTicks   = TickRate // No damage just after a respawn
	MaxRewind     = 10       // Ticks. About a third of a second
	historyLength = MaxRewind + 2
)

// Box is a wall, given by its centre and half sizes.
type Box struct{ X, Z, HalfX, HalfZ float64 }

// Walls are mirrored so no side of the arena has an advantage.
var Walls = []Box{
	{0, 0, 1.4, 1.4},
	{-6, -3.5, 1.8, 0.5},
	{6, 3.5, 1.8, 0.5},
	{-6, 3.5, 0.5, 1.5},
	{6, -3.5, 0.5, 1.5},
	{0, -5.6, 2.2, 0.4},
	{0, 5.6, 2.2, 0.4},
}

var spawns = [][2]float64{{-10.5, -6.5}, {10.5, 6.5}, {10.5, -6.5}, {-10.5, 6.5}, {-10.5, 0}, {10.5, 0}, {-3.5, 0}, {3.5, 0}}
