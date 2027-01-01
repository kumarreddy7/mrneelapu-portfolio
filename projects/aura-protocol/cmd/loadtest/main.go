// Connects many players that move and shoot at random, and reports how well the
// server keeps up. Run it against a server you own.
package main

import (
	"bufio"
	"context"
	"encoding/json"
	"flag"
	"fmt"
	"math"
	"math/rand/v2"
	"net/http"
	"os"
	"runtime"
	"slices"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	"github.com/coder/websocket"

	"github.com/kumarreddy7/mrneelapu-portfolio/projects/aura-protocol/protocol"
	"github.com/kumarreddy7/mrneelapu-portfolio/projects/aura-protocol/sim"
)

type report struct {
	Players          int     `json:"players"`
	Rooms            int     `json:"rooms"`
	Seconds          float64 `json:"seconds"`
	Cores            int     `json:"machine_cores"`
	Failed           int64   `json:"failed_connections"`
	Dropped          int64   `json:"dropped_connections"`
	SnapshotGapP50   float64 `json:"snapshot_gap_ms_p50"`
	SnapshotGapP99   float64 `json:"snapshot_gap_ms_p99"`
	RoundTripP50     float64 `json:"round_trip_ms_p50"`
	RoundTripP99     float64 `json:"round_trip_ms_p99"`
	TickMeanMicros   float64 `json:"tick_mean_microseconds"`
	TicksOverOneMs   float64 `json:"ticks_over_1ms_percent"`
	ServerCPUCores   float64 `json:"server_cpu_cores_used"`
	DownPerPlayerKBs float64 `json:"down_per_player_kB_per_second"`
	UpPerPlayerKBs   float64 `json:"up_per_player_kB_per_second"`
}

func scrape(base string) (map[string]float64, error) {
	response, err := http.Get("http" + strings.TrimPrefix(base, "ws") + "/metrics")
	if err != nil {
		return nil, err
	}
	defer response.Body.Close()
	values := map[string]float64{}
	lines := bufio.NewScanner(response.Body)
	for lines.Scan() {
		if name, value, ok := strings.Cut(lines.Text(), " "); ok && name != "#" {
			values[name], _ = strconv.ParseFloat(value, 64)
		}
	}
	return values, lines.Err()
}

func percentile(values []float64, p float64) float64 {
	if len(values) == 0 {
		return 0
	}
	slices.Sort(values)
	return values[min(len(values)-1, int(float64(len(values))*p))]
}

func main() {
	url := flag.String("url", "ws://localhost:8080", "server address")
	players := flag.Int("players", 200, "players to connect")
	duration := flag.Duration("for", 20*time.Second, "how long to measure")
	out := flag.String("out", "", "also write the report to this file")
	flag.Parse()

	var failed, dropped atomic.Int64
	var measuring atomic.Bool
	var lock sync.Mutex
	var gaps, trips []float64
	ctx, cancel := context.WithCancel(context.Background())
	var ready, finished sync.WaitGroup

	for i := 0; i < *players; i++ {
		ready.Add(1)
		finished.Add(1)
		go func() {
			defer finished.Done()
			socket, _, err := websocket.Dial(ctx, *url+"/play", nil)
			ready.Done()
			if err != nil {
				failed.Add(1)
				return
			}
			defer socket.CloseNow()
			go sendInputs(ctx, socket)
			var last time.Time
			var myGaps, myTrips []float64
			for {
				_, data, err := socket.Read(ctx)
				now := time.Now()
				if err != nil {
					if ctx.Err() == nil {
						dropped.Add(1)
					}
					break
				}
				if data[0] == protocol.KindSnapshot {
					if !last.IsZero() && measuring.Load() {
						myGaps = append(myGaps, now.Sub(last).Seconds()*1000)
					}
					last = now
				} else if data[0] == protocol.KindPong && measuring.Load() {
					sent := int64(math.Float64frombits(le64(data[1:])))
					myTrips = append(myTrips, float64(now.UnixNano()-sent)/1e6)
				}
			}
			lock.Lock()
			gaps = append(gaps, myGaps...)
			trips = append(trips, myTrips...)
			lock.Unlock()
		}()
		time.Sleep(2 * time.Millisecond)
	}
	ready.Wait()
	time.Sleep(3 * time.Second)

	before, err := scrape(*url)
	if err != nil {
		fmt.Fprintln(os.Stderr, "cannot read metrics:", err)
		os.Exit(1)
	}
	started := time.Now()
	measuring.Store(true)
	time.Sleep(*duration)
	measuring.Store(false)
	after, err := scrape(*url)
	if err != nil {
		fmt.Fprintln(os.Stderr, "cannot read metrics:", err)
		os.Exit(1)
	}
	seconds := time.Since(started).Seconds()
	cancel()
	finished.Wait()

	change := func(name string) float64 { return after[name] - before[name] }
	round := func(v float64) float64 { return math.Round(v*100) / 100 }
	ticks := change("aura_tick_seconds_count")
	result := report{
		Players: int(after["aura_players"]), Rooms: int(after["aura_rooms"]), Seconds: round(seconds), Cores: runtime.NumCPU(),
		Failed: failed.Load(), Dropped: dropped.Load(),
		SnapshotGapP50: round(percentile(gaps, 0.5)), SnapshotGapP99: round(percentile(gaps, 0.99)),
		RoundTripP50: round(percentile(trips, 0.5)), RoundTripP99: round(percentile(trips, 0.99)),
		TickMeanMicros:   round(change("aura_tick_seconds_sum") / ticks * 1e6),
		TicksOverOneMs:   round(100 * (1 - change(`aura_tick_seconds_bucket{le="0.001"}`)/ticks)),
		ServerCPUCores:   round(change("process_cpu_seconds_total") / seconds),
		DownPerPlayerKBs: round(change("aura_sent_bytes_total") / seconds / after["aura_players"] / 1000),
		UpPerPlayerKBs:   round(change("aura_received_bytes_total") / seconds / after["aura_players"] / 1000),
	}
	text, _ := json.MarshalIndent(result, "", "  ")
	fmt.Println(string(text))
	if *out != "" {
		if err := os.WriteFile(*out, append(text, '\n'), 0o644); err != nil {
			fmt.Fprintln(os.Stderr, err)
			os.Exit(1)
		}
	}
}

func sendInputs(ctx context.Context, socket *websocket.Conn) {
	ticker := time.NewTicker(time.Second / sim.TickRate)
	defer ticker.Stop()
	input := sim.Input{}
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
		}
		input.Seq++
		if input.Seq%20 == 1 {
			input.MoveX, input.MoveZ = int8(rand.IntN(255)-127), int8(rand.IntN(255)-127)
			input.Aim = rand.Float64() * 2 * math.Pi
		}
		input.Fire = input.Seq%15 == 0
		if socket.Write(ctx, websocket.MessageBinary, protocol.EncodeInput(input)) != nil {
			return
		}
		if input.Seq%30 == 0 {
			ping := append([]byte{protocol.KindPing}, make([]byte, 8)...)
			putLE64(ping[1:], math.Float64bits(float64(time.Now().UnixNano())))
			if socket.Write(ctx, websocket.MessageBinary, ping) != nil {
				return
			}
		}
	}
}

func le64(b []byte) uint64 {
	var v uint64
	for i := 7; i >= 0; i-- {
		v = v<<8 | uint64(b[i])
	}
	return v
}

func putLE64(b []byte, v uint64) {
	for i := range 8 {
		b[i] = byte(v >> (8 * i))
	}
}
