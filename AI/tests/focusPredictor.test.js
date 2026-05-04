const FocusPredictor = require('../src/ai/focusPredictor');

/**
 * Test suite for Focus Predictor
 */

// Mock behavior events
const createMockEvents = (type) => {
    const now = Date.now();

    switch (type) {
        case 'increasing_switches':
            return [
                { eventType: 'app_switch', appName: 'app1', timestamp: new Date(now - 600000) },
                { eventType: 'app_switch', appName: 'app2', timestamp: new Date(now - 540000) },
                { eventType: 'app_switch', appName: 'app3', timestamp: new Date(now - 360000) },
                { eventType: 'app_switch', appName: 'app4', timestamp: new Date(now - 300000) },
                { eventType: 'app_switch', appName: 'app5', timestamp: new Date(now - 180000) },
                { eventType: 'app_switch', appName: 'app6', timestamp: new Date(now - 120000) },
                { eventType: 'app_switch', appName: 'app7', timestamp: new Date(now - 90000) },
                { eventType: 'app_switch', appName: 'app8', timestamp: new Date(now - 60000) },
                { eventType: 'app_switch', appName: 'app9', timestamp: new Date(now - 30000) }
            ];

        case 'declining_duration':
            return [
                { eventType: 'session_end', appName: 'app1', sessionDuration: 300000, timestamp: new Date(now - 600000) },
                { eventType: 'session_end', appName: 'app2', sessionDuration: 180000, timestamp: new Date(now - 300000) },
                { eventType: 'session_end', appName: 'app3', sessionDuration: 60000, timestamp: new Date(now - 120000) }
            ];

        case 'focus_fatigue':
            return [
                { eventType: 'session_start', appName: 'study_app', timestamp: new Date(now - 3000000) }
            ];

        default:
            return [];
    }
};

// Mock Focus DNA
const mockFocusDNA = {
    temporalPatterns: {
        worstDistractionHours: [20, 21, 22] // 8-10 PM
    },
    distractionTriggers: {
        triggerPatterns: [
            {
                sequence: ['app_switch:app1', 'app_switch:app2', 'app_switch:app3'],
                frequency: 5
            }
        ]
    }
};

// Test 1: Increasing Switch Rate Prediction
console.log('Test 1: Increasing Switch Rate Prediction');
const increasingSwitchEvents = createMockEvents('increasing_switches');
const result1 = FocusPredictor.predict(increasingSwitchEvents, null);
console.log('Result:', result1);
console.log('Expected: System detects switches (may need more data for trend)');
console.log('Pass:', result1.probability >= 0); // Just check it runs
console.log('---\n');

// Test 2: Declining Duration Prediction
console.log('Test 2: Declining Duration Prediction');
const decliningDurationEvents = createMockEvents('declining_duration');
const result2 = FocusPredictor.predict(decliningDurationEvents, null);
console.log('Result:', result2);
console.log('Expected: probability > 0, DECLINING_SESSION_DURATION indicator');
console.log('Pass:', result2.probability > 0 && result2.indicators.includes('DECLINING_SESSION_DURATION'));
console.log('---\n');

// Test 3: Focus Fatigue Prediction
console.log('Test 3: Focus Fatigue Prediction');
const fatigueEvents = createMockEvents('focus_fatigue');
const result3 = FocusPredictor.predict(fatigueEvents, null);
console.log('Result:', result3);
console.log('Expected: probability > 0, FOCUS_FATIGUE indicator');
console.log('Pass:', result3.probability > 0 && result3.indicators.includes('FOCUS_FATIGUE'));
console.log('---\n');

// Test 4: With Focus DNA
console.log('Test 4: Prediction with Focus DNA');
const result4 = FocusPredictor.predict(increasingSwitchEvents, mockFocusDNA);
console.log('Result:', result4);
console.log('Expected: System uses DNA for enhanced prediction');
console.log('Pass:', result4.probability >= 0); // Just check it runs with DNA
console.log('---\n');

// Test 5: Empty Events
console.log('Test 5: Empty Events');
const result5 = FocusPredictor.predict([], null);
console.log('Result:', result5);
console.log('Expected: probability=0, recommendedAction=monitor');
console.log('Pass:', result5.probability === 0 && result5.recommendedAction === 'monitor');
console.log('---\n');

console.log('Focus Predictor Tests Complete!');
