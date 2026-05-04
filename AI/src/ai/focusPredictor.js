const config = require('../config/aiConfig');
const BehaviorAnalyzer = require('./behaviorAnalyzer');
const { getHourOfDay } = require('../utils/timeUtils');

/**
 * Focus Prediction System
 * Predicts distraction BEFORE it happens by identifying early warning patterns
 */
class FocusPredictor {

    /**
     * Main prediction function
     * @param {Array} recentEvents - Recent behavior events (last 10 minutes)
     * @param {Object} focusDNA - User's Focus DNA profile
     * @returns {Object} Prediction result
     */
    static predict(recentEvents, focusDNA) {
        if (!recentEvents || recentEvents.length === 0) {
            return this.createResult(0, [], 'monitor');
        }

        let probability = 0;
        const indicators = [];
        const confidenceWeights = [];

        // Indicator 1: Increasing Switch Rate
        const switches = recentEvents.filter(e => e.eventType === 'app_switch');
        if (switches.length >= 4) { // Need at least 4 switches to detect trend
            const switchTrend = BehaviorAnalyzer.analyzeSwitchTrend(recentEvents);
            if (switchTrend.isIncreasing) {
                const indicator = config.prediction.indicators.increasingSwitches;
                probability += indicator.weight;
                confidenceWeights.push(indicator.confidence);
                indicators.push('INCREASING_SWITCH_RATE');
            }
        }

        // Indicator 2: Session Duration Decline
        const durationTrend = BehaviorAnalyzer.analyzeSessionDurationTrend(recentEvents);
        if (durationTrend.isDecreasing) {
            const indicator = config.prediction.indicators.decliningDuration;
            probability += indicator.weight;
            confidenceWeights.push(indicator.confidence);
            indicators.push('DECLINING_SESSION_DURATION');
        }

        // Indicator 3: Time-Based Patterns (using Focus DNA)
        if (focusDNA && this.isHistoricalDistractionTime(focusDNA)) {
            const indicator = config.prediction.indicators.distractionTimeWindow;
            probability += indicator.weight;
            confidenceWeights.push(indicator.confidence);
            indicators.push('DISTRACTION_TIME_WINDOW');
        }

        // Indicator 4: Pre-Distraction Behavior Pattern
        if (focusDNA && this.matchesDistractionSequence(recentEvents, focusDNA)) {
            const indicator = config.prediction.indicators.preDistractionPattern;
            probability += indicator.weight;
            confidenceWeights.push(indicator.confidence);
            indicators.push('PRE_DISTRACTION_PATTERN');
        }

        // Indicator 5: Focus Fatigue
        const focusDuration = BehaviorAnalyzer.getCurrentFocusDuration(recentEvents);
        const fatigueThreshold = config.prediction.indicators.focusFatigue.threshold;

        if (focusDuration > fatigueThreshold) {
            const indicator = config.prediction.indicators.focusFatigue;
            probability += indicator.weight;
            confidenceWeights.push(indicator.confidence);
            indicators.push('FOCUS_FATIGUE');
        }

        // Calculate overall confidence
        const confidence = confidenceWeights.length > 0
            ? confidenceWeights.reduce((a, b) => a + b, 0) / confidenceWeights.length
            : 0;

        // Determine recommended action
        const recommendedAction = probability >= config.prediction.minConfidence
            ? 'preventive_mission'
            : 'monitor';

        return this.createResult(probability, indicators, recommendedAction, confidence);
    }

    /**
     * Check if current time matches historical distraction patterns
     */
    static isHistoricalDistractionTime(focusDNA) {
        if (!focusDNA.temporalPatterns || !focusDNA.temporalPatterns.worstDistractionHours) {
            return false;
        }

        const currentHour = getHourOfDay(Date.now());
        return focusDNA.temporalPatterns.worstDistractionHours.includes(currentHour);
    }

    /**
     * Check if recent behavior matches known distraction sequences
     */
    static matchesDistractionSequence(recentEvents, focusDNA) {
        if (!focusDNA.distractionTriggers ||
            !focusDNA.distractionTriggers.triggerPatterns ||
            focusDNA.distractionTriggers.triggerPatterns.length === 0) {
            return false;
        }

        const currentSequence = BehaviorAnalyzer.identifySequencePattern(recentEvents, 3);
        if (!currentSequence) return false;

        // Check if current sequence matches any known trigger patterns
        return focusDNA.distractionTriggers.triggerPatterns.some(pattern => {
            if (!pattern.sequence || pattern.sequence.length === 0) return false;

            // Simple pattern matching (can be enhanced)
            const patternStr = pattern.sequence.join('->');
            const currentStr = currentSequence.join('->');

            return currentStr.includes(patternStr) || patternStr.includes(currentStr);
        });
    }

    /**
     * Create prediction result object
     */
    static createResult(probability, indicators, recommendedAction, confidence = 0) {
        return {
            probability: Math.min(100, probability),
            confidence: Math.min(100, confidence),
            indicators,
            predictionWindow: config.prediction.predictionWindow,
            recommendedAction,
            timestamp: Date.now()
        };
    }

    /**
     * Evaluate prediction accuracy (for learning)
     * @param {Object} prediction - Previous prediction
     * @param {Boolean} actualDistraction - Whether distraction actually occurred
     * @returns {Object} Accuracy metrics
     */
    static evaluatePrediction(prediction, actualDistraction) {
        const predicted = prediction.probability >= config.prediction.minConfidence;
        const correct = predicted === actualDistraction;

        return {
            correct,
            predicted,
            actual: actualDistraction,
            probability: prediction.probability,
            type: this.getPredictionType(predicted, actualDistraction)
        };
    }

    /**
     * Get prediction type (true positive, false positive, etc.)
     */
    static getPredictionType(predicted, actual) {
        if (predicted && actual) return 'true_positive';
        if (predicted && !actual) return 'false_positive';
        if (!predicted && actual) return 'false_negative';
        return 'true_negative';
    }
}

module.exports = FocusPredictor;
