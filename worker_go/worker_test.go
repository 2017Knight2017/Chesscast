package main

import (
	"context"
	"net/http"
	"net/http/httptest"
	"os"
	"os/exec"
	"strings"
	"sync/atomic"
	"testing"
)

// TestProcessGame is an integration test: it needs a real Stockfish and a backend.
// It is skipped when Stockfish is not available.
func TestProcessGame(t *testing.T) {
	enginePath := os.Getenv("STOCKFISH_PATH")
	if enginePath == "" {
		if p, err := exec.LookPath("stockfish"); err == nil {
			enginePath = p
		}
	}
	if enginePath == "" {
		t.Skip("Stockfish not found (set STOCKFISH_PATH to run this test)")
	}
	t.Setenv("STOCKFISH_PATH", enginePath)

	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
	}))
	defer server.Close()
	t.Setenv("BACKEND_URL", server.URL)
	t.Setenv("WORKER_SECRET", "test-secret")

	pgn := `1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 Nb8 10. d4 Nbd7`
	controlMove, bonusTimeMin, nextControlAfter, newIncrement := 40, 30, 16, 30
	err := ProcessGame(context.Background(), "test_match_001", pgn, 600, &controlMove, 0,
		&bonusTimeMin, &nextControlAfter, &newIncrement, []string{"attacker", "pragmatic"})
	if err != nil {
		t.Errorf("Error processing game: %v", err)
	}
}

func TestReportAnalysisSendsSecret(t *testing.T) {
	var gotSecret atomic.Value
	var calls int32
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		atomic.AddInt32(&calls, 1)
		if r.Method != http.MethodPost {
			t.Errorf("Expected POST, got %s", r.Method)
		}
		gotSecret.Store(r.Header.Get("X-Worker-Secret"))
		w.WriteHeader(http.StatusOK)
	}))
	defer server.Close()

	t.Setenv("BACKEND_URL", server.URL)
	t.Setenv("WORKER_SECRET", "s3cret")

	reportAnalysis("test-id", []int{10, 20}, []int{3, 4}, []string{"e4", "e5"}, "1/2-1/2")

	if atomic.LoadInt32(&calls) != 1 {
		t.Fatalf("expected exactly one request, got %d", calls)
	}
	if gotSecret.Load() != "s3cret" {
		t.Errorf("X-Worker-Secret header = %v, want s3cret", gotSecret.Load())
	}
}

func TestReportAnalysisDoesNotRetryClientErrors(t *testing.T) {
	var calls int32
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		atomic.AddInt32(&calls, 1)
		w.WriteHeader(http.StatusUnauthorized)
	}))
	defer server.Close()
	t.Setenv("BACKEND_URL", server.URL)
	t.Setenv("WORKER_SECRET", "wrong")

	reportAnalysis("id", nil, nil, nil, "1-0")

	if atomic.LoadInt32(&calls) != 1 {
		t.Errorf("a 401 must not be retried, got %d calls", calls)
	}
}

func TestEmptyEnginePathFailsFast(t *testing.T) {
	_, err := NewLongLivedEngine(context.Background(), "")
	if err == nil || !strings.Contains(err.Error(), "STOCKFISH_PATH") {
		t.Fatalf("expected a clear STOCKFISH_PATH error, got %v", err)
	}
}

func TestValidateArchetypes(t *testing.T) {
	good := map[string]Archetype{"a": {K: 0.01, Weights: []float64{0.3, 0.3, 0.4}, Sigma: 0.3}}
	if err := validateArchetypes(good); err != nil {
		t.Errorf("valid archetype rejected: %v", err)
	}
	bad := map[string]Archetype{"b": {K: 0.01, Weights: []float64{0.5, 0.5}, Sigma: 0.3}}
	if err := validateArchetypes(bad); err == nil {
		t.Error("archetype with 2 weights must be rejected")
	}
}

func TestShippedArchetypesAreValid(t *testing.T) {
	if len(archetypesCache) == 0 {
		t.Fatal("archetypes.json was not loaded")
	}
	if err := validateArchetypes(archetypesCache); err != nil {
		t.Fatal(err)
	}
}

func TestGetBiasDoesNotPanicOnShortWeights(t *testing.T) {
	archetypesCache["broken_test"] = Archetype{K: 1, Weights: []float64{1}, Sigma: 1}
	defer delete(archetypesCache, "broken_test")

	b := getBias("broken_test")
	if b.W1 != 1.0 || b.W2 != 1.0 || b.W3 != 1.0 {
		t.Errorf("expected neutral fallback bias, got %+v", b)
	}
	if b := getBias("no_such_archetype"); b.Sigma != 0.5 {
		t.Errorf("unknown archetype must fall back to the default bias, got %+v", b)
	}
}

func TestGetAbsoluteMaxStaysWithinLimits(t *testing.T) {
	for i := 0; i < 200; i++ {
		got := getAbsoluteMax(600, 100)
		// min(600*0.15, 100*0.4) = 40, jitter at most +5%
		if got <= 0 || got > 40*1.05 {
			t.Fatalf("getAbsoluteMax(600,100) = %v, want within (0, 42]", got)
		}
	}
	if got := getAbsoluteMax(100000, 100000); got > 2400*1.05 {
		t.Errorf("hard ceiling of 2400s exceeded: %v", got)
	}
}

func TestParseEngineOutputDetectsMates(t *testing.T) {
	out := strings.Join([]string{
		"info depth 16 seldepth 20 multipv 1 score mate 3 nodes 1 pv e2e4",
		"info depth 16 seldepth 20 multipv 2 score cp 120 nodes 1 pv d2d4",
		"info depth 16 seldepth 20 multipv 3 score cp 50 nodes 1 pv g1f3",
	}, "\n")
	vals, stats := parseEngineOutput(out)
	if len(vals) < 3 {
		t.Fatalf("expected 3 values, got %v", vals)
	}
	if stats.WinningLines != 1 || stats.ClosestWin != 3 {
		t.Errorf("mate in 3 not detected: %+v", stats)
	}
}
