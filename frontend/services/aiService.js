/**
 * AI Service for Frontend
 * Handles all AI-related API calls
 */

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000/api';

/**
 * Get auth token from storage
 * You should implement this based on your auth system
 */
async function getAuthToken() {
    // TODO: Implement based on your auth storage (AsyncStorage, SecureStore, etc.)
    // Example: return await AsyncStorage.getItem('authToken');
    return null;
}

/**
 * Make authenticated API request
 */
async function apiRequest(endpoint, options = {}) {
    const token = await getAuthToken();

    const headers = {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
        ...options.headers
    };

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Request failed' }));
        throw new Error(error.error || `HTTP ${response.status}`);
    }

    return response.json();
}

/**
 * Track user behavior for AI learning
 */
export async function trackBehavior(behaviorData) {
    return apiRequest('/ai/track-behavior', {
        method: 'POST',
        body: JSON.stringify(behaviorData)
    });
}

/**
 * Detect if user is currently distracted
 */
export async function detectDistraction(currentActivity, context = {}) {
    return apiRequest('/ai/detect-distraction', {
        method: 'POST',
        body: JSON.stringify({ currentActivity, context })
    });
}

/**
 * Get focus predictions for optimal work times
 */
export async function predictFocus(timeOfDay = null, dayOfWeek = null) {
    const params = new URLSearchParams();
    if (timeOfDay !== null) params.append('timeOfDay', timeOfDay);
    if (dayOfWeek !== null) params.append('dayOfWeek', dayOfWeek);

    const query = params.toString() ? `?${params.toString()}` : '';
    return apiRequest(`/ai/predict-focus${query}`);
}

/**
 * Get personalized Focus DNA
 */
export async function getFocusDNA() {
    return apiRequest('/ai/focus-dna');
}

/**
 * Get AI-powered mission recommendation
 */
export async function selectMission(availableMissions, currentContext = {}) {
    return apiRequest('/ai/select-mission', {
        method: 'POST',
        body: JSON.stringify({ availableMissions, currentContext })
    });
}

/**
 * Get detailed behavior analysis
 */
export async function getBehaviorAnalysis(days = 7) {
    return apiRequest(`/ai/behavior-analysis?days=${days}`);
}

/**
 * Check AI service health
 */
export async function checkAIHealth() {
    return apiRequest('/ai/health');
}

/**
 * Background behavior tracker
 * Call this periodically to track user activity
 */
export class BehaviorTracker {
    constructor() {
        this.trackingInterval = null;
        this.lastActivity = null;
        this.sessionStart = Date.now();
    }

    /**
     * Start tracking behavior
     */
    start(intervalMs = 60000) { // Default: track every minute
        if (this.trackingInterval) {
            console.warn('Behavior tracking already started');
            return;
        }

        this.sessionStart = Date.now();
        this.trackingInterval = setInterval(() => {
            this.trackCurrentActivity();
        }, intervalMs);

        console.log('Behavior tracking started');
    }

    /**
     * Stop tracking behavior
     */
    stop() {
        if (this.trackingInterval) {
            clearInterval(this.trackingInterval);
            this.trackingInterval = null;
            console.log('Behavior tracking stopped');
        }
    }

    /**
     * Track current activity
     */
    async trackCurrentActivity() {
        try {
            const now = Date.now();
            const duration = this.lastActivity
                ? now - this.lastActivity
                : now - this.sessionStart;

            // Determine activity type based on app state
            const activityType = await this.detectActivityType();

            // Calculate focus score based on duration and activity
            const focusScore = this.calculateFocusScore(activityType, duration);

            await trackBehavior({
                activityType,
                duration,
                focusScore,
                metadata: {
                    sessionDuration: now - this.sessionStart,
                    timestamp: now
                }
            });

            this.lastActivity = now;
        } catch (error) {
            console.error('Failed to track activity:', error);
        }
    }

    /**
     * Detect current activity type
     * Override this method to implement custom activity detection
     */
    async detectActivityType() {
        // TODO: Implement based on your app's activity tracking
        // Examples: 'focus-session', 'app-switch', 'idle', 'browsing', etc.
        return 'active';
    }

    /**
     * Calculate focus score based on activity
     */
    calculateFocusScore(activityType, duration) {
        const durationMinutes = duration / 60000;

        // Higher score for longer, focused activities
        if (activityType === 'focus-session') {
            return Math.min(1.0, 0.5 + (durationMinutes / 50));
        }

        if (activityType === 'app-switch') {
            return Math.max(0.1, 0.5 - (durationMinutes / 30));
        }

        return 0.5; // Neutral score
    }
}

/**
 * Distraction alert manager
 */
export class DistractionAlertManager {
    constructor(onDistraction) {
        this.onDistraction = onDistraction;
        this.checkInterval = null;
        this.lastCheck = Date.now();
    }

    /**
     * Start monitoring for distractions
     */
    start(intervalMs = 30000) { // Check every 30 seconds
        if (this.checkInterval) {
            console.warn('Distraction monitoring already started');
            return;
        }

        this.checkInterval = setInterval(() => {
            this.checkForDistraction();
        }, intervalMs);

        console.log('Distraction monitoring started');
    }

    /**
     * Stop monitoring
     */
    stop() {
        if (this.checkInterval) {
            clearInterval(this.checkInterval);
            this.checkInterval = null;
            console.log('Distraction monitoring stopped');
        }
    }

    /**
     * Check if user is distracted
     */
    async checkForDistraction() {
        try {
            const currentActivity = await this.getCurrentActivity();
            const detection = await detectDistraction(currentActivity);

            if (detection.isDistracted && detection.confidence > 0.7) {
                this.onDistraction(detection);
            }

            this.lastCheck = Date.now();
        } catch (error) {
            console.error('Failed to check distraction:', error);
        }
    }

    /**
     * Get current activity
     * Override this to implement custom activity detection
     */
    async getCurrentActivity() {
        // TODO: Implement based on your app's state
        return 'browsing';
    }
}

export default {
    trackBehavior,
    detectDistraction,
    predictFocus,
    getFocusDNA,
    selectMission,
    getBehaviorAnalysis,
    checkAIHealth,
    BehaviorTracker,
    DistractionAlertManager
};
