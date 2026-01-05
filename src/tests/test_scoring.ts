import {
  calculateEmotionScore,
  defaultEmotionScoringConfig,
  EmotionScoringConfig
} from '../types/scoringConfig';

const config = defaultEmotionScoringConfig;

const testMetrics = {
  volumeDb: -30,       // Target: -20, Threshold: -45. Score should be approx ((-30 - -45) / (-20 - -45)) * 100 = 15/25 * 100 = 60
  speechRateWpm: 120,  // Target: 150, Threshold: 80. Score should be approx ((120 - 80) / (150 - 80)) * 100 = 40/70 * 100 = 57
  totalPauseMs: 1000,  // MaxTotal: 5000. Score: 100 - (1000/5000)*100 = 80
  longestPauseMs: 500, // MaxAcceptable: 1500. No penalty.
  latencyMs: 1000,     // Target: 500, Threshold: 3000. Inverse linear. ((3000 - 1000) / (3000 - 500)) * 100 = 2000/2500 * 100 = 80
  volumeIncreasing: true,
  speedIncreasing: true // Both increasing -> 100
};

console.log("Testing with metrics:", testMetrics);
const result = calculateEmotionScore(config, testMetrics);
console.log("Result:", JSON.stringify(result, null, 2));

// Test assertion helper
function assert(condition: boolean, message: string) {
    if (!condition) {
        console.error("FAIL: " + message);
        process.exit(1);
    } else {
        console.log("PASS: " + message);
    }
}

// Volume check
assert(result.breakdown.volume.score === 60, `Volume score should be 60, got ${result.breakdown.volume.score}`);

// Speech Rate check
assert(result.breakdown.speechRate.score === 57, `Speech rate score should be 57, got ${result.breakdown.speechRate.score}`);

// Pause check
assert(result.breakdown.pause.score === 80, `Pause score should be 80, got ${result.breakdown.pause.score}`);

// Latency check
assert(result.breakdown.latency.score === 80, `Latency score should be 80, got ${result.breakdown.latency.score}`);

// End Intensity check
assert(result.breakdown.endIntensity.score === 100, `End intensity score should be 100, got ${result.breakdown.endIntensity.score}`);


// Test Case 2: End Intensity Logic
console.log("\nTesting End Intensity Logic:");

const stableMetrics = { ...testMetrics, volumeIncreasing: false, speedIncreasing: false };
const stableResult = calculateEmotionScore(config, stableMetrics);
assert(stableResult.breakdown.endIntensity.score === 50, `Stable score should be 50, got ${stableResult.breakdown.endIntensity.score}`);

const oneIncMetrics = { ...testMetrics, volumeIncreasing: true, speedIncreasing: false };
const oneIncResult = calculateEmotionScore(config, oneIncMetrics);
assert(oneIncResult.breakdown.endIntensity.score === 70, `One increasing score should be 70, got ${oneIncResult.breakdown.endIntensity.score}`);

// Test Case 3: Pause Penalty
console.log("\nTesting Pause Penalty:");
const longPauseMetrics = { ...testMetrics, longestPauseMs: 2000 }; // 500ms over limit (1500)
// Penalty: (2000 - 1500) / 50 = 10. Score = 100 - 10 = 90.
const longPauseResult = calculateEmotionScore(config, longPauseMetrics);
assert(longPauseResult.breakdown.pause.score === 90, `Long pause score should be 90, got ${longPauseResult.breakdown.pause.score}`);
