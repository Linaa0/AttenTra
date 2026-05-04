const DistractionDetector = require('../ai/distractionDetector');
const FocusPredictor = require('../ai/focusPredictor');
const FocusDNAGenerator = require('../ai/focusDNA');
const MissionSelector = require('../ai/missionSelector');
const DataCollector = require('./dataCollector');
const DetectionResult = require('../models/DetectionResult');
const FocusDNA = require('../models/FocusDNA');
const config = require('../config/aiConfig');

/**
 * Analytics Service
 * Main service that coordinates AI/Logic components
 */
class AnalyticsService {

    /**
     * Analyze user behavior and detect distraction
     * @param {String} userId - User ID
     * @returns {Promise<Object>} Detection result and mission (if triggered)
     */
    static async analyzeDistraction(userId) {
        try {
            // Get recent events
            const recentEvents = await DataCollector.getRecentEvents(
                userId,
                config.analysis.recentBehavior
            );

            // Run distraction detection
            const detectionResult = DistractionDetector.detect(recentEvents);

            // Save detection result
            await this.saveDetectionResult(userId, 'distraction', detectionResult);

            // If distraction detected, select and trigger mission
            let mission = null;
            if (detectionResult.isDistracted) {
                const focusDNA = await this.getFocusDNA(userId);
                const missionSelection = MissionSelector.selectForDistraction(
                    detectionResult,
                    focusDNA
                );
                mission = MissionSelector.createMission(missionSelection, focusDNA);
            }

            return {
                detection: detectionResult,
                mission
            };
        } catch (error) {
            console.error('Error analyzing distraction:', error);
            throw error;
        }
    }

    /**
     * Predict future distraction
     * @param {String} userId - User ID
     * @returns {Promise<Object>} Prediction result and mission (if triggered)
     */
    static async predictDistraction(userId) {
        try {
            // Get recent events for prediction
            const recentEvents = await DataCollector.getRecentEvents(
                userId,
                config.analysis.predictionWindow
            );

            // Get Focus DNA
            const focusDNA = await this.getFocusDNA(userId);

            // Run prediction
            const predictionResult = FocusPredictor.predict(recentEvents, focusDNA);

            // Save prediction result
            await this.saveDetectionResult(userId, 'prediction', predictionResult);

            // If high probability, trigger preventive mission
            let mission = null;
            if (predictionResult.recommendedAction === 'preventive_mission') {
                const missionSelection = MissionSelector.selectForPrediction(
                    predictionResult,
                    focusDNA
                );
                mission = MissionSelector.createMission(missionSelection, focusDNA);
            }

            return {
                prediction: predictionResult,
                mission
            };
        } catch (error) {
            console.error('Error predicting distraction:', error);
            throw error;
        }
    }

    /**
     * Update Focus DNA profile
     * @param {String} userId - User ID
     * @returns {Promise<Object>} Updated Focus DNA
     */
    static async updateFocusDNA(userId) {
        try {
            // Get all user behavior data
            const allEvents = await DataCollector.getAllEvents(userId);

            // Get existing DNA
            const existingDNA = await FocusDNA.findOne({ userId });

            // Generate new DNA
            const newDNA = FocusDNAGenerator.generate(
                userId,
                allEvents,
                existingDNA
            );

            // Save or update DNA
            const savedDNA = await FocusDNA.findOneAndUpdate(
                { userId },
                newDNA,
                { upsert: true, new: true }
            );

            return savedDNA;
        } catch (error) {
            console.error('Error updating Focus DNA:', error);
            throw error;
        }
    }

    /**
     * Get Focus DNA for user
     * @param {String} userId - User ID
     * @returns {Promise<Object>} Focus DNA profile
     */
    static async getFocusDNA(userId) {
        try {
            const dna = await FocusDNA.findOne({ userId });
            return dna;
        } catch (error) {
            console.error('Error fetching Focus DNA:', error);
            return null;
        }
    }

    /**
     * Save detection/prediction result
     */
    static async saveDetectionResult(userId, resultType, result) {
        try {
            const detectionResult = new DetectionResult({
                userId,
                resultType,
                timestamp: new Date(result.timestamp),
                // Distraction fields
                isDistracted: result.isDistracted,
                severity: result.severity,
                score: result.score,
                triggeredRules: result.triggeredRules,
                // Prediction fields
                probability: result.probability,
                predictionWindow: result.predictionWindow,
                indicators: result.indicators,
                confidence: result.confidence,
                // Common
                recommendedAction: result.recommendedAction || result.recommendedMission
            });

            await detectionResult.save();
            return detectionResult;
        } catch (error) {
            console.error('Error saving detection result:', error);
            throw error;
        }
    }

    /**
     * Get user analytics summary
     * @param {String} userId - User ID
     * @param {Number} days - Number of days to analyze
     * @returns {Promise<Object>} Analytics summary
     */
    static async getUserAnalytics(userId, days = 7) {
        try {
            const startDate = new Date(Date.now() - (days * 24 * 60 * 60 * 1000));

            // Get events in date range
            const events = await DataCollector.getEventsByDateRange(
                userId,
                startDate,
                new Date()
            );

            // Get detection results
            const detections = await DetectionResult.find({
                userId,
                timestamp: { $gte: startDate }
            });

            // Get Focus DNA
            const focusDNA = await this.getFocusDNA(userId);

            // Calculate summary metrics
            const summary = {
                totalEvents: events.length,
                totalSessions: events.filter(e => e.eventType === 'session_end').length,
                totalDistractions: detections.filter(d => d.isDistracted).length,
                totalPredictions: detections.filter(d => d.resultType === 'prediction').length,
                avgFocusScore: this.calculateAvgFocusScore(events),
                focusDNA: focusDNA,
                period: {
                    start: startDate,
                    end: new Date(),
                    days
                }
            };

            return summary;
        } catch (error) {
            console.error('Error getting user analytics:', error);
            throw error;
        }
    }

    /**
     * Calculate average focus score
     */
    static calculateAvgFocusScore(events) {
        const BehaviorAnalyzer = require('../ai/behaviorAnalyzer');

        if (events.length === 0) return 0;

        const totalTime = events[events.length - 1].timestamp.getTime() -
            events[0].timestamp.getTime();

        return BehaviorAnalyzer.calculateFocusScore(events, totalTime);
    }
}

module.exports = AnalyticsService;
