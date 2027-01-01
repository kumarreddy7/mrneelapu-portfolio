// Package protocol turns game messages into bytes. Everything is little-endian.
// The client side is in src/aura/protocol.js.
package protocol

import (
	"encoding/binary"
	"errors"
	"math"

	"github.com/kumarreddy7/mrneelapu-portfolio/projects/aura-protocol/sim"
)

const (
	// Client to server
	KindInput = 1
	KindPing  = 2
	// Server to client
	KindWelcome  = 1
	KindSnapshot = 2
	KindPong     = 3

	InputSize    = 14
	PingSize     = 9
	PositionUnit = 500.0   // Positions are sent in steps of 2 mm
	AimUnit      = 10000.0 // Angles in steps of 0.0001 radians

	flagAlive  = 1
	flagBot    = 2
	flagShield = 4
	flagAway   = 8
	flagKilled = 1
)

var ErrBadMessage = errors.New("bad message")

// DecodeInput reads an input and rejects anything out of range.
func DecodeInput(data []byte) (sim.Input, error) {
	if len(data) != InputSize || data[0] != KindInput {
		return sim.Input{}, ErrBadMessage
	}
	view := float64(math.Float32frombits(binary.LittleEndian.Uint32(data[10:])))
	if math.IsNaN(view) || math.IsInf(view, 0) || data[9] > 1 {
		return sim.Input{}, ErrBadMessage
	}
	return sim.Input{
		Seq:      binary.LittleEndian.Uint32(data[1:]),
		MoveX:    int8(data[5]),
		MoveZ:    int8(data[6]),
		Aim:      float64(int16(binary.LittleEndian.Uint16(data[7:]))) / AimUnit,
		Fire:     data[9] == 1,
		ViewTick: view,
	}, nil
}

// EncodeInput is used by the load test.
func EncodeInput(in sim.Input) []byte {
	out := make([]byte, InputSize)
	out[0] = KindInput
	binary.LittleEndian.PutUint32(out[1:], in.Seq)
	out[5], out[6] = byte(in.MoveX), byte(in.MoveZ)
	binary.LittleEndian.PutUint16(out[7:], uint16(int16(math.Round(wrap(in.Aim)*AimUnit))))
	if in.Fire {
		out[9] = 1
	}
	binary.LittleEndian.PutUint32(out[10:], math.Float32bits(float32(in.ViewTick)))
	return out
}

func EncodeWelcome(id uint8, token string) []byte {
	return append([]byte{KindWelcome, id, sim.TickRate}, token...)
}

// EncodePong sends the client's own timestamp back unchanged.
func EncodePong(ping []byte) ([]byte, error) {
	if len(ping) != PingSize || ping[0] != KindPing {
		return nil, ErrBadMessage
	}
	out := append([]byte(nil), ping...)
	out[0] = KindPong
	return out, nil
}

// Snapshot is the part that is the same for every player in a room.
// Finish adds the part that differs.
func EncodeSnapshot(w *sim.World, shots []sim.Shot, away func(id uint8) bool) []byte {
	out := make([]byte, 0, 10+len(w.Players)*12+len(shots)*11)
	out = append(out, KindSnapshot)
	out = binary.LittleEndian.AppendUint32(out, w.Tick)
	out = binary.LittleEndian.AppendUint32(out, 0) // Last input seen, set by Finish
	out = append(out, byte(len(w.Players)))
	for _, p := range w.Players {
		var flags byte
		if p.Alive() {
			flags |= flagAlive
		}
		if p.Bot {
			flags |= flagBot
		}
		if p.Shielded() {
			flags |= flagShield
		}
		if away(p.ID) {
			flags |= flagAway
		}
		out = append(out, p.ID, flags, byte(p.Health))
		out = appendPosition(out, p.X)
		out = appendPosition(out, p.Z)
		out = binary.LittleEndian.AppendUint16(out, uint16(int16(math.Round(wrap(p.Aim)*AimUnit))))
		out = binary.LittleEndian.AppendUint16(out, uint16(p.Score))
	}
	out = append(out, byte(len(shots)))
	for _, s := range shots {
		var flags byte
		if s.Killed {
			flags |= flagKilled
		}
		out = append(out, s.Shooter, s.Hit, flags)
		for _, v := range [4]float64{s.FromX, s.FromZ, s.ToX, s.ToZ} {
			out = appendPosition(out, v)
		}
	}
	return out
}

// Finish copies a snapshot for one player and stamps the last input the server
// used, which the client needs to correct its prediction.
func Finish(snapshot []byte, lastSeq uint32) []byte {
	out := append([]byte(nil), snapshot...)
	binary.LittleEndian.PutUint32(out[5:], lastSeq)
	return out
}

func appendPosition(out []byte, v float64) []byte {
	return binary.LittleEndian.AppendUint16(out, uint16(int16(math.Round(v*PositionUnit))))
}

func wrap(angle float64) float64 { return math.Remainder(angle, 2*math.Pi) }
