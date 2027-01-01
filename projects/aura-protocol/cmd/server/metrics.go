package main

import (
	"fmt"
	"net/http"
	"sync/atomic"
	"syscall"
	"time"
)

var tickBuckets = []time.Duration{
	20 * time.Microsecond, 50 * time.Microsecond, 100 * time.Microsecond, 250 * time.Microsecond,
	500 * time.Microsecond, time.Millisecond, 5 * time.Millisecond, 33 * time.Millisecond,
}

// metrics are served in the Prometheus text format.
type metrics struct {
	players, rooms         atomic.Int64
	sentBytes, gotBytes    atomic.Int64
	slowDropped, badClient atomic.Int64
	ticks, tickNanos       atomic.Int64
	buckets                [9]atomic.Int64
}

func (m *metrics) observeTick(d time.Duration) {
	m.ticks.Add(1)
	m.tickNanos.Add(int64(d))
	for i, limit := range tickBuckets {
		if d <= limit {
			m.buckets[i].Add(1)
			return
		}
	}
	m.buckets[len(tickBuckets)].Add(1)
}

func cpuSeconds() float64 {
	var usage syscall.Rusage
	if syscall.Getrusage(syscall.RUSAGE_SELF, &usage) != nil {
		return 0
	}
	return time.Duration(usage.Utime.Nano() + usage.Stime.Nano()).Seconds()
}

func (m *metrics) ServeHTTP(w http.ResponseWriter, _ *http.Request) {
	w.Header().Set("Content-Type", "text/plain; version=0.0.4")
	gauge := func(name string, value int64) { fmt.Fprintf(w, "# TYPE %s gauge\n%s %d\n", name, name, value) }
	counter := func(name string, value any) { fmt.Fprintf(w, "# TYPE %s counter\n%s %v\n", name, name, value) }
	gauge("aura_players", m.players.Load())
	gauge("aura_rooms", m.rooms.Load())
	counter("aura_sent_bytes_total", m.sentBytes.Load())
	counter("aura_received_bytes_total", m.gotBytes.Load())
	counter("aura_slow_clients_dropped_total", m.slowDropped.Load())
	counter("aura_bad_clients_dropped_total", m.badClient.Load())
	counter("process_cpu_seconds_total", cpuSeconds())
	fmt.Fprintln(w, "# TYPE aura_tick_seconds histogram")
	total := int64(0)
	for i, limit := range tickBuckets {
		total += m.buckets[i].Load()
		fmt.Fprintf(w, "aura_tick_seconds_bucket{le=\"%g\"} %d\n", limit.Seconds(), total)
	}
	fmt.Fprintf(w, "aura_tick_seconds_bucket{le=\"+Inf\"} %d\n", total+m.buckets[len(tickBuckets)].Load())
	fmt.Fprintf(w, "aura_tick_seconds_sum %g\n", time.Duration(m.tickNanos.Load()).Seconds())
	fmt.Fprintf(w, "aura_tick_seconds_count %d\n", m.ticks.Load())
}
