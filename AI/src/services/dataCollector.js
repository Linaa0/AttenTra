const UserBehavior = require('../models/UserBehavior');

/**
 * Data Collection Service
 * Collects and stores behavior events from mobile app
 */
class DataCollector {

    /**
     * Record a behavior event
     * @param {Object} eventData - Event data from mobile app
     * @returns {Promise<Object>} Saved event
     */
    static async recordEvent(eventData) {
        try {
            const event = new UserBehavior({
                userId: eventData.userId,
                timestamp: eventData.timestamp || new Date(),
                eventType: eventData.eventType,
                appName: eventData.appName,
                sessionDuration: eventData.sessionDuration || 0,
                scrollSpeed: eventData.scrollSpeed || 0,
                tapFrequency: eventData.tapFrequency || 0,
                metadata: eventData.metadata || {}
            });

            await event.save();
            return event;
        } catch (error) {
            console.error('Error recording event:', error);
            throw error;
        }
    }

    /**
     * Get recent events for a user
     * @param {String} userId - User ID
     * @param {Number} timeWindowMs - Time window in milliseconds
     * @returns {Promise<Array>} Array of events
     */
    static async getRecentEvents(userId, timeWindowMs) {
        try {
            const startTime = new Date(Date.now() - timeWindowMs);

            const events = await UserBehavior.find({
                userId,
                timestamp: { $gte: startTime }
            }).sort({ timestamp: 1 });

            return events;
        } catch (error) {
            console.error('Error fetching recent events:', error);
            throw error;
        }
    }

    /**
     * Get all events for a user
     * @param {String} userId - User ID
     * @param {Number} limit - Maximum number of events (optional)
     * @returns {Promise<Array>} Array of events
     */
    static async getAllEvents(userId, limit = null) {
        try {
            let query = UserBehavior.find({ userId }).sort({ timestamp: 1 });

            if (limit) {
                query = query.limit(limit);
            }

            const events = await query;
            return events;
        } catch (error) {
            console.error('Error fetching all events:', error);
            throw error;
        }
    }

    /**
     * Get events within date range
     * @param {String} userId - User ID
     * @param {Date} startDate - Start date
     * @param {Date} endDate - End date
     * @returns {Promise<Array>} Array of events
     */
    static async getEventsByDateRange(userId, startDate, endDate) {
        try {
            const events = await UserBehavior.find({
                userId,
                timestamp: {
                    $gte: startDate,
                    $lte: endDate
                }
            }).sort({ timestamp: 1 });

            return events;
        } catch (error) {
            console.error('Error fetching events by date range:', error);
            throw error;
        }
    }

    /**
     * Delete old events (data cleanup)
     * @param {Number} daysToKeep - Number of days to keep
     * @returns {Promise<Number>} Number of deleted events
     */
    static async cleanupOldEvents(daysToKeep = 90) {
        try {
            const cutoffDate = new Date(Date.now() - (daysToKeep * 24 * 60 * 60 * 1000));

            const result = await UserBehavior.deleteMany({
                timestamp: { $lt: cutoffDate }
            });

            return result.deletedCount;
        } catch (error) {
            console.error('Error cleaning up old events:', error);
            throw error;
        }
    }
}

module.exports = DataCollector;
