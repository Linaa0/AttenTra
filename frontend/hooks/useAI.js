/**
 * React Hook for AI Integration
 * Provides easy access to AI features in React Native components
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import {
    trackBehavior,
    detectDistraction,
    predictFocus,
    getFocusDNA,
    selectMission,
    getBehaviorAnalysis,
    BehaviorTracker,
    DistractionAlertManager
} from '../services/aiService';

/**
 * Hook for tracking user behavior
 */
export function useBehaviorTracking(enabled = true, intervalMs = 60000) {
    const trackerRef = useRef(null);

    useEffect(() => {
        if (!enabled) return;

        if (!trackerRef.current) {
            trackerRef.current = new BehaviorTracker();
        }

        trackerRef.current.start(intervalMs);

        return () => {
            if (trackerRef.current) {
                trackerRef.current.stop();
            }
        };
    }, [enabled, intervalMs]);

    const trackManually = useCallback(async (behaviorData) => {
        return trackBehavior(behaviorData);
    }, []);

    return { trackManually };
}

/**
 * Hook for distraction detection
 */
export function useDistractionDetection(onDistraction, enabled = true) {
    const [isDistracted, setIsDistracted] = useState(false);
    const [lastDetection, setLastDetection] = useState(null);
    const managerRef = useRef(null);

    useEffect(() => {
        if (!enabled || !onDistraction) return;

        if (!managerRef.current) {
            managerRef.current = new DistractionAlertManager((detection) => {
                setIsDistracted(detection.isDistracted);
                setLastDetection(detection);
                onDistraction(detection);
            });
        }

        managerRef.current.start();

        return () => {
            if (managerRef.current) {
                managerRef.current.stop();
            }
        };
    }, [enabled, onDistraction]);

    const checkNow = useCallback(async (currentActivity) => {
        const detection = await detectDistraction(currentActivity);
        setIsDistracted(detection.isDistracted);
        setLastDetection(detection);
        return detection;
    }, []);

    return {
        isDistracted,
        lastDetection,
        checkNow
    };
}

/**
 * Hook for focus predictions
 */
export function useFocusPrediction(autoLoad = true) {
    const [prediction, setPrediction] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const loadPrediction = useCallback(async (timeOfDay = null, dayOfWeek = null) => {
        setLoading(true);
        setError(null);
        try {
            const result = await predictFocus(timeOfDay, dayOfWeek);
            setPrediction(result);
            return result;
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (autoLoad) {
            loadPrediction();
        }
    }, [autoLoad, loadPrediction]);

    return {
        prediction,
        loading,
        error,
        reload: loadPrediction
    };
}

/**
 * Hook for Focus DNA
 */
export function useFocusDNA(autoLoad = true) {
    const [dna, setDna] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const loadDNA = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const result = await getFocusDNA();
            setDna(result);
            return result;
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (autoLoad) {
            loadDNA();
        }
    }, [autoLoad, loadDNA]);

    return {
        dna,
        loading,
        error,
        reload: loadDNA
    };
}

/**
 * Hook for AI-powered mission selection
 */
export function useMissionSelection() {
    const [selectedMission, setSelectedMission] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const selectBestMission = useCallback(async (availableMissions, context = {}) => {
        setLoading(true);
        setError(null);
        try {
            const result = await selectMission(availableMissions, context);
            setSelectedMission(result.selectedMission);
            return result;
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, []);

    return {
        selectedMission,
        loading,
        error,
        selectBestMission
    };
}

/**
 * Hook for behavior analysis
 */
export function useBehaviorAnalysis(days = 7, autoLoad = true) {
    const [analysis, setAnalysis] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const loadAnalysis = useCallback(async (customDays = days) => {
        setLoading(true);
        setError(null);
        try {
            const result = await getBehaviorAnalysis(customDays);
            setAnalysis(result);
            return result;
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    }, [days]);

    useEffect(() => {
        if (autoLoad) {
            loadAnalysis();
        }
    }, [autoLoad, loadAnalysis]);

    return {
        analysis,
        loading,
        error,
        reload: loadAnalysis
    };
}

/**
 * Combined AI hook - provides all AI features
 */
export function useAI(options = {}) {
    const {
        enableBehaviorTracking = true,
        enableDistractionDetection = false,
        onDistraction = null,
        autoLoadPrediction = false,
        autoLoadDNA = false
    } = options;

    const behaviorTracking = useBehaviorTracking(enableBehaviorTracking);
    const distractionDetection = useDistractionDetection(onDistraction, enableDistractionDetection);
    const focusPrediction = useFocusPrediction(autoLoadPrediction);
    const focusDNA = useFocusDNA(autoLoadDNA);
    const missionSelection = useMissionSelection();

    return {
        // Behavior tracking
        trackBehavior: behaviorTracking.trackManually,

        // Distraction detection
        isDistracted: distractionDetection.isDistracted,
        lastDetection: distractionDetection.lastDetection,
        checkDistraction: distractionDetection.checkNow,

        // Focus prediction
        prediction: focusPrediction.prediction,
        predictionLoading: focusPrediction.loading,
        predictionError: focusPrediction.error,
        reloadPrediction: focusPrediction.reload,

        // Focus DNA
        dna: focusDNA.dna,
        dnaLoading: focusDNA.loading,
        dnaError: focusDNA.error,
        reloadDNA: focusDNA.reload,

        // Mission selection
        selectedMission: missionSelection.selectedMission,
        missionLoading: missionSelection.loading,
        missionError: missionSelection.error,
        selectMission: missionSelection.selectBestMission
    };
}

export default useAI;
