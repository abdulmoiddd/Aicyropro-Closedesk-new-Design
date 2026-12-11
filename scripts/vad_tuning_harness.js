// scripts/vad_tuning_harness.js
/**
 * VAD (Voice Activity Detection) Tuning Harness
 *
 * Goal: Evaluate the optimal `silence_duration_ms` for OpenAI Realtime server_vad.
 *
 * - If silence_duration_ms is too low (< 400ms):
 *   The AI interrupts the prospect mid-sentence when they take a breath or say "umm".
 * - If silence_duration_ms is too high (> 1000ms):
 *   The conversation feels sluggish and unresponsive.
 */

const SCENARIOS = [
  {
    type: "Clean finish",
    transcript: "My AC is broken.",
    pauseDurationMs: 120,
    // Share of real turns that look like this. Clean finishes dominate, so the
    // wait they each pay is what the caller actually experiences as "slow".
    weight: 0.55,
  },
  {
    type: "Quick filler pause",
    transcript: "Yeah so [PAUSE] my AC is broken.",
    pauseDurationMs: 350,
    weight: 0.2,
  },
  {
    type: "Multi-clause breath",
    transcript:
      "It started leaking yesterday... [PAUSE] and now the ceiling is ruined.",
    pauseDurationMs: 480,
    weight: 0.13,
  },
  {
    type: "Thinking pause",
    transcript: "I need an audit for [PAUSE] www.myplumbing.com.",
    pauseDurationMs: 550,
    weight: 0.08,
  },
  {
    type: "Deep hesitation",
    transcript: "Umm... [PAUSE] I guess my budget is $500.",
    pauseDurationMs: 750,
    weight: 0.04,
  },
];

// 210ms was the original hardcoded value. 500ms is the OpenAI default.
const TEST_THRESHOLDS = [210, 300, 420, 500, 600, 800, 1000];

function runHarness() {
  console.log("🎤 Starting VAD Tuning Harness...\n");

  let bestThreshold = null;
  let bestScore = -999;

  TEST_THRESHOLDS.forEach((threshold) => {
    let interruptedWeight = 0;
    console.log(`Testing silence_duration_ms: ${threshold}ms`);

    SCENARIOS.forEach((scenario) => {
      // If the AI VAD threshold is shorter than the prospect's pause, the AI interrupts them.
      const isInterrupted = threshold <= scenario.pauseDurationMs;

      if (isInterrupted) {
        interruptedWeight += scenario.weight;
        console.log(
          `  ❌ Interrupted: ${scenario.type} (Pause: ${scenario.pauseDurationMs}ms, ${Math.round(scenario.weight * 100)}% of turns)`,
        );
      } else {
        console.log(
          `  ✅ Passed: ${scenario.type} (Wait: ${threshold}ms, ${Math.round(scenario.weight * 100)}% of turns)`,
        );
      }
    });

    const successRate = (1 - interruptedWeight) * 100;

    // Scoring logic.
    //
    // The earlier version scored every scenario equally and only charged for
    // latency above 600ms. That pushed the recommendation to 800ms: it bought
    // protection against a rare deep hesitation by making EVERY turn wait 800ms,
    // which is what callers reported as the agent replying late.
    //
    // Two corrections:
    //   1. Scenarios are weighted by how often they actually occur. Cutting off
    //      4% of turns is cheaper than taxing 100% of them.
    //   2. Latency is charged from 0ms, because the wait is paid on every turn,
    //      not only once past some comfort line.
    //
    // A barge-in is also recoverable: the realtime API cancels the response as
    // soon as the visitor resumes speaking, so an early trigger costs a stumble,
    // while a long silence window costs dead air on every single reply.
    const penaltyForInterruptions = interruptedWeight * 100 * 0.9;
    const penaltyForLatency = threshold * 0.045;
    const score = 100 - penaltyForInterruptions - penaltyForLatency;

    if (score > bestScore) {
      bestScore = score;
      bestThreshold = threshold;
    }

    console.log(
      `  --> Weighted turns uninterrupted: ${successRate.toFixed(1)}% | Added latency on every turn: ${threshold}ms | Score: ${score.toFixed(1)}
`,
    );
  });

  console.log(`🏆 Recommended VAD silence_duration_ms: ${bestThreshold}ms`);
  console.log(
    `Rationale: 210ms interrupts constantly. 800ms taxes every reply to protect a rare hesitation. ${bestThreshold}ms clears the pauses that happen often while keeping the per-turn wait short.`,
  );
  console.log(
    "Shipped default lives in src/lib/ruleBook.js -> botConfig.turnDetection. Keep the two in sync.",
  );
}

runHarness();
