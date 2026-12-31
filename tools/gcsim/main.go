//go:build !js

// SPDX-License-Identifier: AGPL-3.0-or-later
//
// Copiar os .go desta pasta para cmd/kaio dentro do repositório do gcsim e
// compilar com
//
//	go build -o kaiosim ./cmd/kaio
//
// Lê tarefas em JSON, uma por linha, e devolve os resultados do mesmo jeito.
package main

import (
	"bufio"
	"encoding/json"
	"fmt"
	"os"
)

const workers = 2

func main() {
	in := bufio.NewReaderSize(os.Stdin, 1<<22)
	dec := json.NewDecoder(in)
	e := json.NewEncoder(os.Stdout)
	for dec.More() {
		var j job
		if err := dec.Decode(&j); err != nil {
			fmt.Fprintln(os.Stderr, err)
			return
		}
		e.Encode(one(j))
	}
}
