import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000/api';

interface ApiOptions extends RequestInit {
    requiresAuth?: boolean;
}

export async function apiRequest(endpoint: string, options: ApiOptions = {}) {
    const { requiresAuth = false, ...fetchOptions } = options;

    const headers: HeadersInit = {
        'Content-Type': 'application/json',
        ...fetchOptions.headers,
    };

    if (requiresAuth) {
        const token = await AsyncStorage.getItem('authToken');
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...fetchOptions,
        headers,
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || `Request failed with status ${response.status}`);
    }

    return data;
}

export const api = {
    // Auth
    signup: (userData: { username: string; email: string; password: string; firstName: string }) =>
        apiRequest('/auth/signup', {
            method: 'POST',
            body: JSON.stringify(userData),
        }),

    login: (credentials: { email: string; password: string }) =>
        apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify(credentials),
        }),

    googleAuth: (idToken: string) =>
        apiRequest('/auth/google', {
            method: 'POST',
            body: JSON.stringify({ idToken }),
        }),

    forgotPassword: (email: string) =>
        apiRequest('/auth/forgot-password', {
            method: 'POST',
            body: JSON.stringify({ email }),
        }),

    resetPassword: (data: { email: string; code: string; newPassword: string }) =>
        apiRequest('/auth/reset-password', {
            method: 'POST',
            body: JSON.stringify(data),
        }),

    // Home/Dashboard
    getHomeStats: () =>
        apiRequest('/home/stats', { requiresAuth: true }),

    // Focus
    startFocusSession: (data: { mode: string; durationMinutes?: number }) =>
        apiRequest('/focus/start', {
            method: 'POST',
            requiresAuth: true,
            body: JSON.stringify(data),
        }),

    endFocusSession: (data: { sessionId: string; actualMinutes: number; completed: boolean }) =>
        apiRequest('/focus/end', {
            method: 'POST',
            requiresAuth: true,
            body: JSON.stringify(data),
        }),

    getFocusStats: () =>
        apiRequest('/focus/stats', { requiresAuth: true }),

    // Missions
    getMissions: () =>
        apiRequest('/missions', { requiresAuth: true }),

    activateMission: (missionId: string) =>
        apiRequest(`/missions/${missionId}/activate`, {
            method: 'POST',
            requiresAuth: true,
        }),

    // Insights
    getInsights: () =>
        apiRequest('/insights', { requiresAuth: true }),

    // Sessions
    getSessions: (params?: { limit?: number; skip?: number }) => {
        const query = params ? `?${new URLSearchParams(params as any).toString()}` : '';
        return apiRequest(`/sessions${query}`, { requiresAuth: true });
    },

    // Contact
    sendContactMessage: (data: { name: string; email: string; message: string }) =>
        apiRequest('/contact', {
            method: 'POST',
            body: JSON.stringify(data),
        }),

    // AI Detection & Prediction
    trackBehavior: (data: { activityType: string; duration: number; focusScore: number; metadata?: any }) =>
        apiRequest('/ai/track-behavior', {
            method: 'POST',
            requiresAuth: true,
            body: JSON.stringify(data),
        }),

    detectDistraction: (data: { currentActivity: string; context: any }) =>
        apiRequest('/ai/detect-distraction', {
            method: 'POST',
            requiresAuth: true,
            body: JSON.stringify(data),
        }),

    predictFocus: (params?: { timeOfDay?: number; dayOfWeek?: number }) => {
        const query = params ? `?${new URLSearchParams(params as any).toString()}` : '';
        return apiRequest(`/ai/predict-focus${query}`, { requiresAuth: true });
    },

    getFocusDNA: () =>
        apiRequest('/ai/focus-dna', { requiresAuth: true }),

    selectMission: (data: { availableMissions: any[]; currentContext: any }) =>
        apiRequest('/ai/select-mission', {
            method: 'POST',
            requiresAuth: true,
            body: JSON.stringify(data),
        }),

    getBehaviorAnalysis: (days?: number) => {
        const query = days ? `?days=${days}` : '';
        return apiRequest(`/ai/behavior-analysis${query}`, { requiresAuth: true });
    },
};

export default api;
