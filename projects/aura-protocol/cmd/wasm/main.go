//go:build js && wasm

// The in-browser demo: one room, one player, no network. A Web Worker calls
// auraTick on a timer and passes messages both ways.
package main

import (
	"syscall/js"

	"github.com/kumarreddy7/mrneelapu-portfolio/projects/aura-protocol/room"
)

type page struct{ send js.Value }

func (p page) Send(data []byte) {
	array := js.Global().Get("Uint8Array").New(len(data))
	js.CopyBytesToJS(array, data)
	p.send.Invoke(array)
}

func main() {
	js.Global().Set("auraStart", js.FuncOf(func(_ js.Value, args []js.Value) any {
		match := room.New(uint32(args[1].Int()))
		id := match.Join(page{args[0]}, "local")
		js.Global().Set("auraReceive", js.FuncOf(func(_ js.Value, args []js.Value) any {
			data := make([]byte, args[0].Length())
			js.CopyBytesToGo(data, args[0])
			return match.Receive(id, data) == nil
		}))
		js.Global().Set("auraTick", js.FuncOf(func(js.Value, []js.Value) any {
			match.Tick()
			return nil
		}))
		return nil
	}))
	js.Global().Get("auraReady").Invoke()
	select {}
}
