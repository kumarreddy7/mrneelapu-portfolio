package room

import (
	"math"
	"testing"

	"github.com/kumarreddy7/mrneelapu-portfolio/projects/aura-protocol/protocol"
	"github.com/kumarreddy7/mrneelapu-portfolio/projects/aura-protocol/sim"
)

type inbox struct{ messages [][]byte }

func (i *inbox) Send(data []byte) { i.messages = append(i.messages, data) }

func send(t *testing.T, r *Room, id uint8, seq uint32, moveX int8) {
	t.Helper()
	if err := r.Receive(id, protocol.EncodeInput(sim.Input{Seq: seq, MoveX: moveX})); err != nil {
		t.Fatal(err)
	}
}

// open places a fighter where it can run right for a while, safe from bots.
func open(r *Room, id uint8) *sim.Player {
	p := r.World.Find(id)
	p.X, p.Z, p.Health = -11, -1.5, 1000
	return p
}

func TestBotsFillAndMakeRoom(t *testing.T) {
	r := New(1)
	if len(r.World.Players) != FillTo {
		t.Fatalf("%d fighters in an empty room", len(r.World.Players))
	}
	for range MaxHumans {
		r.Join(&inbox{}, "x")
	}
	if len(r.World.Players) != MaxHumans || len(r.bots) != 0 || !r.Full() {
		t.Fatalf("%d fighters and %d bots in a full room", len(r.World.Players), len(r.bots))
	}
}

func TestSendingFasterDoesNotMoveFaster(t *testing.T) {
	distance := func(perTick int) float64 {
		r := New(1)
		id := r.Join(&inbox{}, "x")
		p := open(r, id)
		seq := uint32(0)
		for range 60 {
			for range perTick {
				seq++
				send(t, r, id, seq, 127)
			}
			r.Tick()
		}
		return p.X + 11
	}
	honest, cheat := distance(1), distance(6)
	// The allowance for stalls is the most anyone can gain, and only once.
	if limit := honest + maxCredit*sim.Speed*sim.TickSeconds; cheat > limit+1e-9 {
		t.Fatalf("honest %v, cheat %v", honest, cheat)
	}
}

func TestCatchesUpAfterAStall(t *testing.T) {
	r := New(1)
	id := r.Join(&inbox{}, "x")
	p := open(r, id)
	for range 6 {
		r.Tick()
	}
	for seq := range uint32(6) {
		send(t, r, id, seq+1, 127)
	}
	for range 5 {
		r.Tick()
	}
	if p.LastSeq != 6 {
		t.Fatalf("used %d of 6 late inputs", p.LastSeq)
	}
}

func TestOldInputsAreIgnored(t *testing.T) {
	r := New(1)
	id := r.Join(&inbox{}, "x")
	open(r, id)
	send(t, r, id, 5, 127)
	send(t, r, id, 5, 127)
	send(t, r, id, 2, 127)
	if got := len(r.members[id].queue); got != 1 {
		t.Fatalf("%d inputs queued", got)
	}
}

func TestBadMessages(t *testing.T) {
	r := New(1)
	id := r.Join(&inbox{}, "x")
	good := protocol.EncodeInput(sim.Input{Seq: 1})
	nan := append([]byte(nil), good...)
	copy(nan[10:], []byte{0, 0, 0xc0, 0x7f})
	for _, data := range [][]byte{nil, {}, {99}, good[:5], append(good, 0), {protocol.KindPing}, nan} {
		if r.Receive(id, data) == nil {
			t.Fatalf("accepted %v", data)
		}
	}
}

func TestComeBackKeepsScore(t *testing.T) {
	r := New(1)
	first := &inbox{}
	id := r.Join(first, "secret")
	r.World.Find(id).Score = 7
	r.Disconnect(id, first)
	r.Tick()
	if _, ok := r.Resume(&inbox{}, "wrong"); ok {
		t.Fatal("a wrong token worked")
	}
	again, ok := r.Resume(&inbox{}, "secret")
	if !ok || again != id || r.World.Find(id).Score != 7 {
		t.Fatalf("id %d ok %v", again, ok)
	}
	if _, ok := r.Resume(&inbox{}, "secret"); ok {
		t.Fatal("a token took over a connected player")
	}
	r.Disconnect(id, first) // The old connection closing late must change nothing
	if r.away(id) {
		t.Fatal("the old connection removed the new one")
	}
}

func TestAwayPlayersLeaveInTheEnd(t *testing.T) {
	r := New(1)
	conn := &inbox{}
	id := r.Join(conn, "x")
	r.Disconnect(id, conn)
	for range AwayTicks + 1 {
		r.Tick()
	}
	if r.Humans() != 0 || r.World.Find(id) != nil || len(r.World.Players) != FillTo {
		t.Fatal("the player is still there")
	}
}

func TestSnapshotRateAndSize(t *testing.T) {
	r := New(1)
	conn := &inbox{}
	r.Join(conn, "x")
	for range sim.TickRate {
		r.Tick()
	}
	if got := len(conn.messages) - 1; got != sim.TickRate/SnapshotEvery {
		t.Fatalf("%d snapshots in a second", got)
	}
	if size := len(conn.messages[1]); size > 120 {
		t.Fatalf("a snapshot of %d fighters is %d bytes", FillTo, size)
	}
}

func TestInputSurvivesEncoding(t *testing.T) {
	in := sim.Input{Seq: 70000, MoveX: -127, MoveZ: 64, Aim: -3.1, Fire: true, ViewTick: 123.5}
	out, err := protocol.DecodeInput(protocol.EncodeInput(in))
	if err != nil || out.Seq != in.Seq || out.MoveX != in.MoveX || out.MoveZ != in.MoveZ || !out.Fire || out.ViewTick != in.ViewTick || math.Abs(out.Aim-in.Aim) > 1e-4 {
		t.Fatalf("%+v, %v", out, err)
	}
}

func FuzzReceive(f *testing.F) {
	f.Add(protocol.EncodeInput(sim.Input{Seq: 1, Fire: true}))
	f.Add([]byte{protocol.KindPing, 0, 0, 0, 0, 0, 0, 0, 0})
	f.Fuzz(func(_ *testing.T, data []byte) {
		r := New(1)
		id := r.Join(&inbox{}, "x")
		_ = r.Receive(id, data)
		r.Tick()
		r.Tick()
	})
}
