// SPDX-License-Identifier: AGPL-3.0-or-later
//
// Uma tarefa: o dano médio do personagem e do time numa configuração. As
// sementes são as mesmas em todas as variações, para a diferença vir da arma e
// não da sorte.
package main

import (
	"context"
	"fmt"
	"time"

	"github.com/genshinsim/gcsim/pkg/gcs/ast"
	"github.com/genshinsim/gcsim/pkg/simulator"
)

type job struct {
	ID   string `json:"id"`
	Cfg  string `json:"cfg"`
	Char int    `json:"char"`
	N    int    `json:"n"`
}
type out struct {
	ID    string  `json:"id"`
	Err   string  `json:"err,omitempty"`
	Char  float64 `json:"char"`
	Team  float64 `json:"team"`
	SD    float64 `json:"sd"`
	Ms    int64   `json:"ms"`
	Field float64 `json:"field"` // parte do tempo em campo
	Warn  bool    `json:"er,omitempty"`
	Fails any     `json:"-"`
}

func one(j job) (o out) {
	o.ID = j.ID
	defer func() {
		if r := recover(); r != nil {
			o.Err = fmt.Sprint(r)
		}
	}()
	t := time.Now()
	f := ast.NewFile()
	c, g, err := simulator.Parse(f, j.Cfg)
	if err != nil {
		o.Err = err.Error()
		return
	}
	c.Settings.Iterations = j.N
	c.Settings.NumberOfWorkers = workers
	seeds := make([]int64, j.N)
	for i := range seeds {
		seeds[i] = int64(i)*7919 + 13
	}
	r, err := simulator.RunWithSeededConfig(context.Background(), f, j.Cfg, c, g, seeds)
	if err != nil {
		o.Err = err.Error()
		return
	}
	s := r.GetStatistics()
	o.Team = s.GetDPS().GetMean()
	d := s.GetCharacterDps()
	if j.Char < len(d) {
		o.Char = d[j.Char].GetMean()
		o.SD = d[j.Char].GetSD()
	}
	all := 0.0
	for i, x := range s.GetFieldTime() {
		all += x.GetMean()
		if i == j.Char {
			o.Field = x.GetMean()
		}
	}
	if all > 0 {
		o.Field /= all
	}
	o.Ms = time.Since(t).Milliseconds()
	return
}
