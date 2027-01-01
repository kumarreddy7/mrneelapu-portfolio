package main

import (
	"crypto/rand"
	"encoding/hex"
	"errors"
	mathrand "math/rand/v2"
	"sync"
	"time"

	"github.com/kumarreddy7/mrneelapu-portfolio/projects/aura-protocol/room"
	"github.com/kumarreddy7/mrneelapu-portfolio/projects/aura-protocol/sim"
)

var errServerFull = errors.New("every room is full")

// hub is the matchmaker. It puts each player in the fullest room with space, so
// people meet each other instead of playing alone in many rooms.
type hub struct {
	mu       sync.Mutex
	rooms    []*liveRoom
	maxRooms int
	metrics  *metrics
}

// liveRoom runs one room in one goroutine. Only that goroutine touches the
// match, so the game code needs no locks.
type liveRoom struct {
	hub      *hub
	commands chan func(*room.Room)
	done     chan struct{}
	seats    int // Places taken or promised. Guarded by hub.mu
}

func newToken() string {
	b := make([]byte, 16)
	_, _ = rand.Read(b) // Never fails on supported systems
	return hex.EncodeToString(b)
}

// enter seats a player and returns their room and id.
func (h *hub) enter(conn room.Connection, token string) (*liveRoom, uint8, error) {
	if token != "" {
		h.mu.Lock()
		rooms := append([]*liveRoom(nil), h.rooms...)
		h.mu.Unlock()
		for _, r := range rooms {
			if id, ok := r.resume(conn, token); ok {
				return r, id, nil
			}
		}
	}
	h.mu.Lock()
	var best *liveRoom
	for _, r := range h.rooms {
		if r.seats < room.MaxHumans && (best == nil || r.seats > best.seats) {
			best = r
		}
	}
	if best == nil {
		if len(h.rooms) >= h.maxRooms {
			h.mu.Unlock()
			return nil, 0, errServerFull
		}
		best = &liveRoom{hub: h, commands: make(chan func(*room.Room), 256), done: make(chan struct{})}
		h.rooms = append(h.rooms, best)
		h.metrics.rooms.Store(int64(len(h.rooms)))
		go best.run()
	}
	best.seats++
	h.mu.Unlock()

	id := make(chan uint8, 1)
	best.do(func(r *room.Room) { id <- r.Join(conn, newToken()) })
	return best, <-id, nil
}

// closeIfEmpty removes the room unless someone was promised a seat meanwhile.
func (h *hub) closeIfEmpty(r *liveRoom, humans int) bool {
	h.mu.Lock()
	defer h.mu.Unlock()
	if r.seats > humans {
		return false // A join is on its way
	}
	r.seats = humans
	if humans > 0 {
		return false
	}
	for i, other := range h.rooms {
		if other == r {
			h.rooms = append(h.rooms[:i], h.rooms[i+1:]...)
			break
		}
	}
	h.metrics.rooms.Store(int64(len(h.rooms)))
	return true
}

func (r *liveRoom) do(command func(*room.Room)) {
	select {
	case r.commands <- command:
	case <-r.done:
	}
}

func (r *liveRoom) resume(conn room.Connection, token string) (uint8, bool) {
	type answer struct {
		id uint8
		ok bool
	}
	reply := make(chan answer, 1)
	r.do(func(match *room.Room) {
		id, ok := match.Resume(conn, token)
		reply <- answer{id, ok}
	})
	select {
	case a := <-reply:
		return a.id, a.ok
	case <-r.done:
		return 0, false
	}
}

func (r *liveRoom) run() {
	match := room.New(mathrand.Uint32())
	ticker := time.NewTicker(time.Second / sim.TickRate)
	defer ticker.Stop()
	defer close(r.done)
	humans := 0
	for {
		select {
		case command := <-r.commands:
			command(match)
			humans = match.Humans()
		case <-ticker.C:
			started := time.Now()
			match.Tick()
			r.hub.metrics.observeTick(time.Since(started))
			if now := match.Humans(); now < humans {
				r.hub.leave(r, humans-now)
				humans = now
			}
			if humans == 0 && r.hub.closeIfEmpty(r, 0) {
				return
			}
		}
	}
}

// leave frees seats once players are gone for good.
func (h *hub) leave(r *liveRoom, count int) {
	h.mu.Lock()
	r.seats -= count
	h.mu.Unlock()
}
