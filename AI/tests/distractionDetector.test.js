const DistractionDetector = require('../src/ai/distractionDetector');

/**
 * Test suite for Distraction Detector
 */

// Mock behavior events
const createMockEvents = (type) => {
    const now = Date.now();

    switch (type) {
        case 'rapid_switching':
            return [
                { eventType: 'app_switch', appName: 'instagram', timestamp: new Date(now - 120000) },
                { eventType: 'app_switch', appName: 'tiktok', timestamp: new Date(now - 90000) },
                { eventType: 'app_switch', appName: 'youtube', timestamp: new Date(now - 60000) },
                { eventType: 'app_switch', appName: 'facebook', timestamp: new Date(now - 30000) }
            ];

        case 'short_sessions':
            return [
                { eventType: 'session_end', appName: 'app1', sessionDuration: 15000, timestamp: new Date(now - 250000) },
                { eventType: 'session_end', appName: 'app2', sessionDuration: 20000, timestamp: new Date(now - 200000) },
                { eventType: 'session_end', appName: 'app3', sessionDuration: 25000, timestamp: new Date(now - 150000) },
                { eventType: 'session_end', appName: 'app4', sessionDuration: 18000, timestamp: new Date(now - 100000) },
                { eventType: 'session_end', appName: 'app5', sessionDuration: 22000, timestamp: new Date(now - 50000) }
            ];

        case 'focused':
            return [
                { eventType: 'session_start', appName: 'study_app', timestamp: new Date(now - 300000) },
                { eventType: 'session_end', appName: 'study_app', sessionDuration: 180000, timestamp: new Date(now - 120000) }
            ];

        default:
            return [];
    }
};

// Test 1: Rapid App Switching Detection
console.log('Test 1: Rapid App Switching Detection');
const rapidSwitchEvents = createMockEvents('rapid_switching');
const result1 = DistractionDetector.detect(rapidSwitchEvents);
console.log('Result:', result1);
console.log('Expected: isDistracted=true, RAPID_APP_SWITCHING rule triggered');
console.log('Pass:', result1.isDistracted && result1.triggeredRules.includes('RAPID_APP_SWITCHING'));
console.log('---\n');

// Test 2: Short Session Duration Detection
console.log('Test 2: Short Session Duration Detection');
const shortSessionEvents = createMockEvents('short_sessions');
const result2 = DistractionDetector.detect(shortSessionEvents);
console.log('Result:', result2);
console.log('Expected: isDistracted=true, SHORT_SESSION_DURATION rule triggered');
console.log('Pass:', result2.isDistracted && result2.triggeredRules.includes('SHORT_SESSION_DURATION'));
console.log('---\n');

// Test 3: Focused Behavior (No Distraction)
console.log('Test 3: Focused Behavior (No Distraction)');
const focusedEvents = createMockEvents('focused');
const result3 = DistractionDetector.detect(focusedEvents);
console.log('Result:', result3);
console.log('Expected: isDistracted=false');
console.log('Pass:', !result3.isDistracted);
console.log('---\n');

// Test 4: Empty Events
console.log('Test 4: Empty Events');
const result4 = DistractionDetector.detect([]);
console.log('Result:', result4);
console.log('Expected: isDistracted=false, score=0');
console.log('Pass:', !result4.isDistracted && result4.score === 0);
console.log('---\n');

console.log('Distraction Detector Tests Complete!');
