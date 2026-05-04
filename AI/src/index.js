/**
 * ATTENTRA AI - AI/Logic System
 * Main entry point for AI components
 */

const DistractionDetector = require('./ai/distractionDetector');
const FocusPredictor = require('./ai/focusPredictor');
const FocusDNAGenerator = require('./ai/focusDNA');
const MissionSelector = require('./ai/missionSelector');
const BehaviorAnalyzer = require('./ai/behaviorAnalyzer');
const AnalyticsService = require('./services/analyticsService');
const DataCollector = require('./services/dataCollector');

module.exports = {
    // AI Components
    DistractionDetector,
    FocusPredictor,
    FocusDNAGenerator,
    MissionSelector,
    BehaviorAnalyzer,

    // Services
    AnalyticsService,
    DataCollector,

    // Models
    UserBehavior: require('./models/UserBehavior'),
    FocusDNA: require('./models/FocusDNA'),
    DetectionResult: require('./models/DetectionResult'),

    // Config
    config: require('./config/aiConfig')
};
