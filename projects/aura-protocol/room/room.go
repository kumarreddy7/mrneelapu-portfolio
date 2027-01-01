// Package room runs one match. It has no goroutines and no clock: the caller
// passes messages in and calls Tick. The online server and the in-browser demo
// both use it this way.
package room

import (
	"github.com/kumarreddy7/mrneelapu-portfolio/projects/aura-protocol/protocol"
	"github.com/kumarreddy7/mrneelapu-portfolio/projects/aura-protocol/sim"
)

const (
	MaxHumans     = 8
	FillTo        = 5 // Bots join until this many fighters are in the room
	SnapshotEvery = 2 // Ticks between snapshots: 15 a second
	AwayTicks     = sim.TickRate * 15

	maxQueued  = 12
	maxCredit  = 8 // Inputs a player may save up while their connection stalls
	maxPerTick = 2
)

// Connection delivers bytes to one player. Send must not block.
type Connection interface{ Send([]byte) }

type member struct {
	token   string
	conn    Connection // nil while the player is away
	queue   []sim.Input
	newest  uint32
	credit  int
	awayFor int
}

type Room struct {
	World   *sim.World
	members map[uint8]*member
	bots    map[uint8]*sim.Bot
	nextID  uint8
}

func New(seed uint32) *Room {
	r := &Room{World: sim.NewWorld(seed), members: map[uint8]*member{}, bots: map[uint8]*sim.Bot{}}
	r.balance()
	return r
}

func (r *Room) Humans() int { return len(r.members) }
func (r *Room) Full() bool  { return len(r.members) >= MaxHumans }

func (r *Room) freeID() uint8 {
	for {
		r.nextID++
		if r.nextID != 0 && r.World.Find(r.nextID) == nil {
			return r.nextID
		}
	}
}

// Join adds a player. The token lets them come back after a dropped connection.
func (r *Room) Join(conn Connection, token string) uint8 {
	id := r.freeID()
	r.World.Add(id, false)
	r.members[id] = &member{token: token, conn: conn, credit: maxCredit}
	r.balance()
	conn.Send(protocol.EncodeWelcome(id, token))
	return id
}

// Resume gives a returning player their old fighter, score included.
func (r *Room) Resume(conn Connection, token string) (uint8, bool) {
	if token == "" {
		return 0, false
	}
	for id, m := range r.members {
		if m.token == token && m.conn == nil {
			m.conn, m.awayFor, m.queue, m.newest = conn, 0, nil, 0
			r.World.Find(id).LastSeq = 0
			conn.Send(protocol.EncodeWelcome(id, token))
			return id, true
		}
	}
	return 0, false
}

// Disconnect keeps the fighter for a while in case the player returns.
func (r *Room) Disconnect(id uint8, conn Connection) {
	if m := r.members[id]; m != nil && m.conn == conn {
		m.conn, m.queue = nil, nil
	}
}

// Receive handles one message. An error means the client is broken or hostile.
func (r *Room) Receive(id uint8, data []byte) error {
	m := r.members[id]
	if m == nil || len(data) == 0 {
		return protocol.ErrBadMessage
	}
	if data[0] == protocol.KindPing {
		pong, err := protocol.EncodePong(data)
		if err == nil && m.conn != nil {
			m.conn.Send(pong)
		}
		return err
	}
	in, err := protocol.DecodeInput(data)
	if err != nil {
		return err
	}
	if in.Seq <= m.newest {
		return nil // Old or repeated
	}
	m.newest = in.Seq
	if len(m.queue) < maxQueued {
		m.queue = append(m.queue, in)
	}
	return nil
}

// Tick moves the match forward by one step.
func (r *Room) Tick() {
	for _, p := range r.World.Players {
		if bot := r.bots[p.ID]; bot != nil {
			r.World.Apply(p, bot.Think(r.World, p))
			continue
		}
		r.runInputs(p, r.members[p.ID])
	}
	r.World.Advance()
	r.dropAway()
	if r.World.Tick%SnapshotEvery == 0 {
		r.sendSnapshots()
	}
}

// runInputs normally uses one input per tick. After a stall it uses two, to
// catch up. Credit grows by one per tick, so sending inputs faster than real
// time does not make anyone move faster.
func (r *Room) runInputs(p *sim.Player, m *member) {
	m.credit = min(m.credit+1, maxCredit)
	use := 1
	if len(m.queue) > 2 {
		use = maxPerTick
	}
	for ; use > 0 && len(m.queue) > 0 && m.credit > 0; use-- {
		r.World.Apply(p, m.queue[0])
		m.queue = m.queue[1:]
		m.credit--
	}
}

func (r *Room) dropAway() {
	for id, m := range r.members {
		if m.conn != nil {
			continue
		}
		m.awayFor++
		if m.awayFor > AwayTicks {
			delete(r.members, id)
			r.World.Remove(id)
			r.balance()
		}
	}
}

func (r *Room) away(id uint8) bool {
	m := r.members[id]
	return m != nil && m.conn == nil
}

func (r *Room) sendSnapshots() {
	snapshot := protocol.EncodeSnapshot(r.World, r.World.TakeShots(), r.away)
	for id, m := range r.members {
		if m.conn != nil {
			m.conn.Send(protocol.Finish(snapshot, r.World.Find(id).LastSeq))
		}
	}
}

// balance adds or removes bots so that a lone player always has opponents.
func (r *Room) balance() {
	for len(r.members)+len(r.bots) < FillTo {
		id := r.freeID()
		r.World.Add(id, true)
		r.bots[id] = &sim.Bot{}
	}
	for len(r.members)+len(r.bots) > FillTo && len(r.bots) > 0 {
		var newest uint8
		for id := range r.bots {
			newest = max(newest, id)
		}
		delete(r.bots, newest)
		r.World.Remove(newest)
	}
}
