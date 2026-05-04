const FocusDNAGenerator = require('../src/ai/focusDNA');

/**
 * Test suite for Focus DNA Generator
 */

// Create comprehensive mock data
const createMockBehaviorData = () => {
    const events = [];
    const now = Date.now();

    // Simulate 30 days of behavior
    for (let day = 0; day < 30; day++) {
        const dayStart = now - (day * 24 * 60 * 60 * 1000);

        // Morning sessions (9-11 AM) - Good focus
        for (let i = 0; i < 3; i++) {
            events.push({
                eventType: 'session_end',
                appName: 'study_app',
                sessionDuration: 1800000 + Math.random() * 600000, // 30-40 min
                timestamp: new Date(dayStart + (9 * 60 * 60 * 1000) + (i * 40 * 60 * 1000))
            });
        }

        // Evening sessions (8-10 PM) - Poor focus, many switches
        for (let i = 0; i < 5; i++) {
            events.push({
                eventType: 'app_switch',
                appName: ['instagram', 'tiktok', 'youtube'][i % 3],
                timestamp: new Date(dayStart + (20 * 60 * 60 * 1000) + (i * 5 * 60 * 1000))
            });

            events.push({
                eventType: 'session_end',
                appName: ['instagram', 'tiktok', 'youtube'][i % 3],
                sessionDuration: 60000 + Math.random() * 120000, // 1-3 min
                timestamp: new Date(dayStart + (20 * 60 * 60 * 1000) + (i * 5 * 60 * 1000) + 120000)
            });
        }

        // Add some mission completions
        if (day % 3 === 0) {
            events.push({
                eventType: 'mission_complete',
                appName: 'attentra',
                metadata: {
                    missionType: 'walk',
                    completed: true,
                    completionTime: 15000,
                    focusRestored: true
                },
                timestamp: new Date(dayStart + (14 * 60 * 60 * 1000))
            });
        }
    }

    return events;
};

// Test 1: Generate DNA with Sufficient Data
console.log('Test 1: Generate Focus DNA with Sufficient Data');
const behaviorData = createMockBehaviorData();
const dna1 = FocusDNAGenerator.generate('user123', behaviorData);
console.log('Result:', JSON.stringify(dna1, null, 2));
console.log('Expected: Complete DNA profile with all components');
console.log('Pass:',
    dna1.temporalPatterns.bestFocusHours.length > 0 &&
    dna1.behavioralFingerprint.avgSessionDuration > 0 &&
    dna1.dataPoints === behaviorData.length
);
console.log('---\n');

// Test 2: Learning Phase DNA (Insufficient Data)
console.log('Test 2: Learning Phase DNA (Insufficient Data)');
const limitedData = behaviorData.slice(0, 30); // Only 30 events
const dna2 = FocusDNAGenerator.generate('user456', limitedData);
console.log('Result:', JSON.stringify(dna2, null, 2));
console.log('Expected: Learning phase DNA with empty patterns');
console.log('Pass:', dna2.learningPhase === true && dna2.dataPoints === 30);
console.log('---\n');

// Test 3: DNA Update with Existing Profile
console.log('Test 3: DNA Update with Existing Profile');
const existingDNA = {
    behavioralFingerprint: {
        avgSessionDuration: 600000 // 10 minutes
    }
};
const dna3 = FocusDNAGenerator.generate('user789', behaviorData, existingDNA);
console.log('Result - Improvement Rate:', dna3.focusCapacity.improvementRate);
console.log('Expected: Improvement rate calculated');
console.log('Pass:', typeof dna3.focusCapacity.improvementRate === 'number');
console.log('---\n');

// Test 4: Temporal Patterns Analysis
console.log('Test 4: Temporal Patterns Analysis');
console.log('Best Focus Hours:', dna1.temporalPatterns.bestFocusHours);
console.log('Worst Distraction Hours:', dna1.temporalPatterns.worstDistractionHours);
console.log('Expected: System identifies best and worst times from simulated data');
console.log('Pass:',
    dna1.temporalPatterns.bestFocusHours.length > 0 &&
    dna1.temporalPatterns.worstDistractionHours.length > 0
);
console.log('---\n');

// Test 5: Distraction Triggers
console.log('Test 5: Distraction Triggers Analysis');
console.log('Top Distraction Apps:', dna1.distractionTriggers.topDistractionApps);
console.log('Expected: Social media apps in top list');
console.log('Pass:',
    dna1.distractionTriggers.topDistractionApps.some(app =>
        ['instagram', 'tiktok', 'youtube'].includes(app)
    )
);
console.log('---\n');

console.log('Focus DNA Generator Tests Complete!');
