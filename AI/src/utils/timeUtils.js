// Time-based utility functions

/**
 * Check if current time is in late night window
 */
function isLateNight(timestamp, startHour = 23, endHour = 6) {
    const date = new Date(timestamp);
    const hour = date.getHours();

    if (startHour > endHour) {
        // Crosses midnight (e.g., 23:00 to 6:00)
        return hour >= startHour || hour < endHour;
    }
    return hour >= startHour && hour < endHour;
}

/**
 * Get hour of day from timestamp
 */
function getHourOfDay(timestamp) {
    return new Date(timestamp).getHours();
}

/**
 * Get day of week from timestamp (0 = Sunday, 6 = Saturday)
 */
function getDayOfWeek(timestamp) {
    return new Date(timestamp).getDay();
}

/**
 * Check if timestamp is within time window
 */
function isWithinTimeWindow(timestamp, windowStart, windowEnd) {
    return timestamp >= windowStart && timestamp <= windowEnd;
}

/**
 * Calculate time difference in milliseconds
 */
function timeDiff(timestamp1, timestamp2) {
    return Math.abs(timestamp1 - timestamp2);
}

/**
 * Get start of day timestamp
 */
function getStartOfDay(timestamp) {
    const date = new Date(timestamp);
    date.setHours(0, 0, 0, 0);
    return date.getTime();
}

/**
 * Get start of week timestamp
 */
function getStartOfWeek(timestamp) {
    const date = new Date(timestamp);
    const day = date.getDay();
    const diff = date.getDate() - day;
    date.setDate(diff);
    date.setHours(0, 0, 0, 0);
    return date.getTime();
}

module.exports = {
    isLateNight,
    getHourOfDay,
    getDayOfWeek,
    isWithinTimeWindow,
    timeDiff,
    getStartOfDay,
    getStartOfWeek
};
