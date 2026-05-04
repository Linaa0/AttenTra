const config = require('../config/aiConfig');

/**
 * Mission Selection Logic
 * Selects appropriate mission based on detection/prediction results and user DNA
 */
class MissionSelector {

    /**
     * Select mission based on distraction detection
     * @param {Object} detectionResult - Result from DistractionDetector
     * @param {Object} focusDNA - User's Focus DNA profile
     * @returns {Object} Selected mission details
     */
    static selectForDistraction(detectionResult, focusDNA = null) {
        const { severity } = detectionResult;
        const missionConfig = config.missions[severity.toLowerCase()];

        if (!missionConfig) {
            return null;
        }

        // Select mission type based on DNA preferences (if available)
        let missionType = this.selectMissionType(severity, focusDNA);

        // Select duration within range
        const duration = this.selectDuration(missionConfig.duration);

        return {
            type: missionType,
            category: missionConfig.type,
            duration,
            severity,
            reason: 'distraction_detected',
            triggeredRules: detectionResult.triggeredRules
        };
    }

    /**
     * Select mission based on focus prediction
     * @param {Object} predictionResult - Result from FocusPredictor
     * @param {Object} focusDNA - User's Focus DNA profile
     * @returns {Object} Selected mission details
     */
    static selectForPrediction(predictionResult, focusDNA = null) {
        if (predictionResult.recommendedAction !== 'preventive_mission') {
            return null;
        }

        const missionConfig = config.missions.preventive;
        let missionType = this.selectMissionType('preventive', focusDNA);
        const duration = this.selectDuration(missionConfig.duration);

        return {
            type: missionType,
            category: missionConfig.type,
            duration,
            severity: 'PREVENTIVE',
            reason: 'distraction_predicted',
            indicators: predictionResult.indicators,
            probability: predictionResult.probability
        };
    }

    /**
     * Select specific mission type based on severity and DNA
     */
    static selectMissionType(severity, focusDNA) {
        // If DNA available, use preferred mission types
        if (focusDNA &&
            focusDNA.missionEffectiveness &&
            focusDNA.missionEffectiveness.preferredMissionTypes.length > 0) {

            const preferred = focusDNA.missionEffectiveness.preferredMissionTypes;
            return this.matchMissionToSeverity(preferred[0], severity);
        }

        // Default mission types based on severity
        return this.getDefaultMissionType(severity);
    }

    /**
     * Match preferred mission type to severity level
     */
    static matchMissionToSeverity(preferredType, severity) {
        const severityMap = {
            'HIGH': ['walk', 'physical', 'breathing'],
            'MEDIUM': ['question', 'reflection', 'scan'],
            'LOW': ['stretch', 'water', 'eyes'],
            'preventive': ['break', 'stretch', 'breathe']
        };

        const options = severityMap[severity] || severityMap['MEDIUM'];

        // If preferred type matches severity, use it
        if (options.includes(preferredType)) {
            return preferredType;
        }

        // Otherwise, return first option for severity
        return options[0];
    }

    /**
     * Get default mission type for severity
     */
    static getDefaultMissionType(severity) {
        const defaults = {
            'HIGH': 'walk',
            'MEDIUM': 'question',
            'LOW': 'stretch',
            'preventive': 'break'
        };

        return defaults[severity] || 'question';
    }

    /**
     * Select duration within configured range
     */
    static selectDuration(durationRange) {
        const [min, max] = durationRange;
        // Select middle of range
        return Math.floor((min + max) / 2) * 1000; // Convert to milliseconds
    }

    /**
     * Get mission details by type
     */
    static getMissionDetails(missionType) {
        const missions = {
            walk: {
                title: 'Take a Walk',
                description: 'Walk 20 steps away from your device',
                verification: 'accelerometer',
                category: 'physical'
            },
            question: {
                title: 'Quick Question',
                description: 'Answer: What were you trying to focus on?',
                verification: 'input',
                category: 'reflection'
            },
            stretch: {
                title: 'Stretch Break',
                description: 'Do a 30-second stretch',
                verification: 'timer',
                category: 'physical'
            },
            scan: {
                title: 'Object Scan',
                description: 'Find and scan a blue object near you',
                verification: 'camera',
                category: 'interaction'
            },
            breathing: {
                title: 'Breathing Exercise',
                description: 'Take 5 deep breaths',
                verification: 'timer',
                category: 'mindfulness'
            },
            water: {
                title: 'Hydration Break',
                description: 'Drink a glass of water',
                verification: 'confirmation',
                category: 'health'
            },
            eyes: {
                title: 'Eye Rest',
                description: 'Look at something 20 feet away for 20 seconds',
                verification: 'timer',
                category: 'health'
            },
            break: {
                title: 'Focus Break',
                description: 'Take a 1-minute break from your screen',
                verification: 'timer',
                category: 'rest'
            },
            reflection: {
                title: 'Quick Reflection',
                description: 'Rate your current focus level (1-10)',
                verification: 'input',
                category: 'reflection'
            }
        };

        return missions[missionType] || missions.question;
    }

    /**
     * Create complete mission object
     */
    static createMission(selection, focusDNA = null) {
        if (!selection) return null;

        const details = this.getMissionDetails(selection.type);

        return {
            id: this.generateMissionId(),
            type: selection.type, // Explicitly set type
            ...details,
            duration: selection.duration,
            severity: selection.severity,
            reason: selection.reason,
            triggeredAt: Date.now(),
            expiresAt: Date.now() + (selection.duration * 2), // 2x duration to complete
            metadata: {
                triggeredRules: selection.triggeredRules,
                indicators: selection.indicators,
                probability: selection.probability
            }
        };
    }

    /**
     * Generate unique mission ID
     */
    static generateMissionId() {
        return `mission_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
}

module.exports = MissionSelector;
