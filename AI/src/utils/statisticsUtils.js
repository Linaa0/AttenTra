// Statistical utility functions

/**
 * Calculate average of array of numbers
 */
function average(numbers) {
    if (!numbers || numbers.length === 0) return 0;
    const sum = numbers.reduce((acc, val) => acc + val, 0);
    return sum / numbers.length;
}

/**
 * Calculate median of array of numbers
 */
function median(numbers) {
    if (!numbers || numbers.length === 0) return 0;
    const sorted = [...numbers].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 0
        ? (sorted[mid - 1] + sorted[mid]) / 2
        : sorted[mid];
}

/**
 * Calculate standard deviation
 */
function standardDeviation(numbers) {
    if (!numbers || numbers.length === 0) return 0;
    const avg = average(numbers);
    const squareDiffs = numbers.map(value => Math.pow(value - avg, 2));
    const avgSquareDiff = average(squareDiffs);
    return Math.sqrt(avgSquareDiff);
}

/**
 * Calculate trend (increasing, decreasing, stable)
 */
function calculateTrend(values) {
    if (!values || values.length < 2) return 'stable';

    let increases = 0;
    let decreases = 0;

    for (let i = 1; i < values.length; i++) {
        if (values[i] > values[i - 1]) increases++;
        else if (values[i] < values[i - 1]) decreases++;
    }

    const threshold = values.length * 0.6; // 60% threshold
    if (increases >= threshold) return 'increasing';
    if (decreases >= threshold) return 'decreasing';
    return 'stable';
}

/**
 * Find most frequent items in array
 */
function mostFrequent(items, topN = 5) {
    if (!items || items.length === 0) return [];

    const frequency = {};
    items.forEach(item => {
        frequency[item] = (frequency[item] || 0) + 1;
    });

    return Object.entries(frequency)
        .sort((a, b) => b[1] - a[1])
        .slice(0, topN)
        .map(([item]) => item);
}

/**
 * Calculate percentage
 */
function percentage(part, total) {
    if (total === 0) return 0;
    return (part / total) * 100;
}

/**
 * Calculate rate per time unit
 */
function calculateRate(count, timeWindowMs, perMinutes = 1) {
    const minutes = timeWindowMs / (60 * 1000);
    if (minutes === 0) return 0;
    return (count / minutes) * perMinutes;
}

/**
 * Group data by key
 */
function groupBy(array, keyFn) {
    return array.reduce((result, item) => {
        const key = keyFn(item);
        if (!result[key]) result[key] = [];
        result[key].push(item);
        return result;
    }, {});
}

module.exports = {
    average,
    median,
    standardDeviation,
    calculateTrend,
    mostFrequent,
    percentage,
    calculateRate,
    groupBy
};
