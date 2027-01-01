package main

import (
	"context"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/coder/websocket"

	"github.com/kumarreddy7/mrneelapu-portfolio/projects/aura-protocol/protocol"
	"github.com/kumarreddy7/mrneelapu-portfolio/projects/aura-protocol/room"
	"github.com/kumarreddy7/mrneelapu-portfolio/projects/aura-protocol/sim"
)

func start(t *testing.T, maxRooms int) (*server, string) {
	s := newServer(maxRooms, nil)
	web := httptest.NewServer(s.routes())
	t.Cleanup(web.Close)
	return s, "ws" + strings.TrimPrefix(web.URL, "http") + "/play"
}

func connect(t *testing.T, url string) (*websocket.Conn, []byte) {
	t.Helper()
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	socket, _, err := websocket.Dial(ctx, url, nil)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { socket.CloseNow() })
	_, welcome, err := socket.Read(ctx)
	if err != nil {
		t.Fatal(err)
	}
	return socket, welcome
}

func eventually(t *testing.T, what string, check func() bool) {
	t.Helper()
	for range 200 {
		if check() {
			return
		}
		time.Sleep(20 * time.Millisecond)
	}
	t.Fatal("never happened: " + what)
}

func TestPlayersShareRooms(t *testing.T) {
	s, url := start(t, 5)
	for range room.MaxHumans {
		connect(t, url)
	}
	if got := s.metrics.rooms.Load(); got != 1 {
		t.Fatalf("%d rooms for one room of players", got)
	}
	connect(t, url)
	if got := s.metrics.rooms.Load(); got != 2 {
		t.Fatalf("%d rooms after one more", got)
	}
}

func TestFullServerRefuses(t *testing.T) {
	_, url := start(t, 1)
	for range room.MaxHumans {
		connect(t, url)
	}
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	socket, _, err := websocket.Dial(ctx, url, nil)
	if err != nil {
		t.Fatal(err)
	}
	if _, _, err = socket.Read(ctx); websocket.CloseStatus(err) != websocket.StatusTryAgainLater {
		t.Fatalf("got %v", err)
	}
}

func TestReconnect(t *testing.T) {
	s, url := start(t, 2)
	socket, welcome := connect(t, url)
	socket.CloseNow()
	eventually(t, "player leaves", func() bool { return s.metrics.players.Load() == 0 })
	time.Sleep(60 * time.Millisecond)
	_, again := connect(t, url+"?token="+string(welcome[3:]))
	if again[1] != welcome[1] || string(again[3:]) != string(welcome[3:]) {
		t.Fatalf("came back as %d, was %d", again[1], welcome[1])
	}
}

func TestBadClientIsDropped(t *testing.T) {
	s, url := start(t, 1)
	ctx := context.Background()
	socket, _ := connect(t, url)
	_ = socket.Write(ctx, websocket.MessageBinary, []byte{42})
	eventually(t, "nonsense is dropped", func() bool { return s.metrics.badClient.Load() == 1 })

	socket, _ = connect(t, url)
	for seq := range uint32(messageBurst * 3) {
		if socket.Write(ctx, websocket.MessageBinary, protocol.EncodeInput(sim.Input{Seq: seq + 1})) != nil {
			break
		}
	}
	eventually(t, "flood is dropped", func() bool { return s.metrics.badClient.Load() == 2 })
}

func TestStrangeOriginIsRefused(t *testing.T) {
	_, url := start(t, 1)
	_, response, err := websocket.Dial(context.Background(), url, &websocket.DialOptions{HTTPHeader: map[string][]string{"Origin": {"https://elsewhere.example"}}})
	if err == nil || response.StatusCode != 403 {
		t.Fatalf("got %v", err)
	}
}
