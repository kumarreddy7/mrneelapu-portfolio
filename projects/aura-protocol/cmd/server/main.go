// The online game server.
//
//	PORT             port to listen on (default 8080)
//	ALLOWED_ORIGINS  comma-separated sites that may connect, such as example.com
//	MAX_ROOMS        most rooms to run at once (default 200)
package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"strconv"
	"strings"
	"syscall"
	"time"

	"github.com/coder/websocket"

	"github.com/kumarreddy7/mrneelapu-portfolio/projects/aura-protocol/room"
	"github.com/kumarreddy7/mrneelapu-portfolio/projects/aura-protocol/sim"
)

const (
	maxMessage    = 64
	sendQueue     = 30 // Two seconds of snapshots
	idleTimeout   = 10 * time.Second
	writeTimeout  = 5 * time.Second
	messageBurst  = 90
	messagePerSec = 45 // 30 inputs and a few pings
)

// player is one WebSocket. Send never blocks the room: if a client cannot keep
// up, it is dropped and can come back with its token.
type player struct {
	out     chan []byte
	cancel  context.CancelFunc
	metrics *metrics
}

func (p *player) Send(data []byte) {
	select {
	case p.out <- data:
	default:
		p.metrics.slowDropped.Add(1)
		p.cancel()
	}
}

type server struct {
	hub     *hub
	metrics *metrics
	origins []string
}

func (s *server) play(w http.ResponseWriter, r *http.Request) {
	socket, err := websocket.Accept(w, r, &websocket.AcceptOptions{OriginPatterns: s.origins})
	if err != nil {
		return // Accept has already answered
	}
	defer socket.CloseNow()
	socket.SetReadLimit(maxMessage)
	ctx, cancel := context.WithCancel(r.Context())
	defer cancel()

	p := &player{out: make(chan []byte, sendQueue), cancel: cancel, metrics: s.metrics}
	live, id, err := s.hub.enter(p, r.URL.Query().Get("token"))
	if err != nil {
		socket.Close(websocket.StatusTryAgainLater, err.Error())
		return
	}
	s.metrics.players.Add(1)
	defer s.metrics.players.Add(-1)
	defer live.do(func(match *room.Room) { match.Disconnect(id, p) })

	go func() {
		defer cancel()
		for {
			select {
			case data := <-p.out:
				writeCtx, done := context.WithTimeout(ctx, writeTimeout)
				err := socket.Write(writeCtx, websocket.MessageBinary, data)
				done()
				if err != nil {
					return
				}
				s.metrics.sentBytes.Add(int64(len(data)))
			case <-ctx.Done():
				return
			}
		}
	}()

	allowance, last := float64(messageBurst), time.Now()
	for {
		readCtx, done := context.WithTimeout(ctx, idleTimeout)
		kind, data, err := socket.Read(readCtx)
		done()
		if err != nil {
			return
		}
		s.metrics.gotBytes.Add(int64(len(data)))
		now := time.Now()
		allowance = min(messageBurst, allowance+now.Sub(last).Seconds()*messagePerSec) - 1
		last = now
		if kind != websocket.MessageBinary || allowance < 0 {
			s.reject(socket, "too many or wrong messages")
			return
		}
		live.do(func(match *room.Room) {
			if match.Receive(id, data) != nil {
				s.metrics.badClient.Add(1)
				cancel()
			}
		})
	}
}

func (s *server) reject(socket *websocket.Conn, reason string) {
	s.metrics.badClient.Add(1)
	socket.Close(websocket.StatusPolicyViolation, reason)
}

func (s *server) routes() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /play", s.play)
	mux.Handle("GET /metrics", s.metrics)
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, _ *http.Request) { _, _ = w.Write([]byte("ok\n")) })
	return mux
}

func newServer(maxRooms int, origins []string) *server {
	m := &metrics{}
	return &server{hub: &hub{maxRooms: maxRooms, metrics: m}, metrics: m, origins: origins}
}

func setting(name, fallback string) string {
	if value := os.Getenv(name); value != "" {
		return value
	}
	return fallback
}

func main() {
	maxRooms, err := strconv.Atoi(setting("MAX_ROOMS", "200"))
	if err != nil || maxRooms < 1 {
		slog.Error("MAX_ROOMS must be a whole number above 0")
		os.Exit(1)
	}
	var origins []string
	for _, origin := range strings.Split(os.Getenv("ALLOWED_ORIGINS"), ",") {
		if origin = strings.TrimSpace(origin); origin != "" {
			origins = append(origins, origin)
		}
	}
	s := newServer(maxRooms, origins)
	httpServer := &http.Server{Addr: ":" + setting("PORT", "8080"), Handler: s.routes(), ReadHeaderTimeout: 5 * time.Second}

	stop, cancel := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer cancel()
	go func() {
		<-stop.Done()
		ctx, done := context.WithTimeout(context.Background(), 3*time.Second)
		defer done()
		_ = httpServer.Shutdown(ctx)
	}()
	slog.Info("listening", "address", httpServer.Addr, "tick_rate", sim.TickRate, "origins", origins)
	if err := httpServer.ListenAndServe(); !errors.Is(err, http.ErrServerClosed) {
		slog.Error("server stopped", "error", err)
		os.Exit(1)
	}
}
