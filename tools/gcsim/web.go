//go:build js && wasm

// SPDX-License-Identifier: AGPL-3.0-or-later
//
// A mesma conta dentro do navegador (calc/worker.js):
//
//	GOOS=js GOARCH=wasm go build -trimpath -ldflags="-s -w" -o sim.wasm ./cmd/kaio
package main

import (
	"encoding/json"
	"syscall/js"
)

const workers = 1

func main() {
	js.Global().Set("gcsim", js.FuncOf(func(_ js.Value, a []js.Value) any {
		var j job
		var o out
		if err := json.Unmarshal([]byte(a[0].String()), &j); err != nil {
			o.Err = err.Error()
		} else {
			o = one(j)
		}
		b, _ := json.Marshal(o)
		return string(b)
	}))
	select {}
}
