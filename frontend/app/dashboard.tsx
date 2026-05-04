import {
  ScrollView, View, Text, Pressable, StyleSheet,
  ActivityIndicator, Alert, AppState,
} from "react-native";
import { Svg, Circle } from "react-native-svg";
import { useRouter, useLocalSearchParams } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useState, useEffect, useRef } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";

import api from "../utils/api";
import NavBarDashboard from "./components/NavBarDashboard";
import DistractionNotification from "./components/DistractionNotification";
import MissionPopup, { DemoMission } from "./components/MissionPopup";

// Show notifications even when app is foregrounded
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList:  true,
  }),
});

// ─── Theme ────────────────────────────────────────────────────────────────────
const C = {
  bg:        "#13002e",
  card:      "#1f0041",
  cardBorder:"rgba(255,255,255,0.06)",
  accent:    "#7b3cff",
  accentDim: "rgba(123,60,255,0.18)",
  red:       "#ff4d6d",
  cyan:      "#00d4ff",
  gold:      "#f5a623",
  white:     "#ffffff",
  muted:     "#8a79c6",
  label:     "#d5c3ff",
};

// ─── Circular Progress ────────────────────────────────────────────────────────
function CircularProgress({ value, max }: { value: number; max: number }) {
  const size = 72, stroke = 5, r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size}>
        <Circle cx={size/2} cy={size/2} r={r} stroke="rgba(108,99,255,0.2)" strokeWidth={stroke} fill="none" />
        <Circle
          cx={size/2} cy={size/2} r={r} stroke={C.accent} strokeWidth={stroke} fill="none"
          strokeDasharray={`${circ}`}
          strokeDashoffset={circ - (value / max) * circ}
          strokeLinecap="round" rotation="-90" origin={`${size/2}, ${size/2}`}
        />
      </Svg>
      <Text style={{ position: "absolute", color: C.white, fontWeight: "700", fontSize: 16 }}>{value}</Text>
    </View>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
export default function DashboardScreen() {
  const { name } = useLocalSearchParams();
  const router   = useRouter();

  const [loading,  setLoading]  = useState(true);
  const [userName, setUserName] = useState("");
  const [stats, setStats] = useState({
    focusScore:     0,
    timeFocused:    "0m",
    sessions:       0,
    streak:         0,
    appSwitches:    0,
    deepSessions:   0,
    recentActivity: [] as any[],
  });

  // Demo state
  const [demoRunning,       setDemoRunning]       = useState(false);
  const [demoCountdown,     setDemoCountdown]     = useState(0);
  const [showNotification,  setShowNotification]  = useState(false);
  const [showMission,       setShowMission]       = useState(false);
  const [demoMission,       setDemoMission]       = useState<DemoMission | null>(null);

  // Refs — survive re-renders and app backgrounding
  const timerRef       = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef   = useRef<number | null>(null);
  const notifFiredRef  = useRef(false);
  const missionFiredRef= useRef(false);
  const missionDataRef = useRef<DemoMission | null>(null);

  // ── Boot ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    Notifications.requestPermissionsAsync();
    loadDashboard();
    resumeDemoIfActive();
  }, []);

  // Re-sync demo when returning from another app (e.g. YouTube)
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active" && startTimeRef.current) {
        syncDemo();
        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = setInterval(syncDemo, 1000);
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); }, []);

  // ── Data ──────────────────────────────────────────────────────────────────
  const loadDashboard = async () => {
    try {
      setLoading(true);
      const [home, stored] = await Promise.all([
        api.getHomeStats(),
        AsyncStorage.getItem("user"),
      ]);
      if (stored) {
        const u = JSON.parse(stored);
        setUserName(u.firstName || u.username || "");
      }
      setStats({
        focusScore:     home.focusScore     || 0,
        timeFocused:    home.timeFocused    || "0m",
        sessions:       home.sessions       || 0,
        streak:         home.streak         || 0,
        appSwitches:    home.appSwitches    || 0,
        deepSessions:   home.deepSessions   || 0,
        recentActivity: home.recentActivity || [],
      });
    } catch {
      Alert.alert("Error", "Could not load dashboard. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // ── Demo — wall-clock based so backgrounding doesn't break it ─────────────
  const resumeDemoIfActive = async () => {
    const saved = await AsyncStorage.getItem("demoStartTime");
    if (!saved) return;
    const startTime = parseInt(saved, 10);
    const elapsed   = Math.floor((Date.now() - startTime) / 1000);
    if (elapsed >= 90) { AsyncStorage.removeItem("demoStartTime"); return; }
    startTimeRef.current    = startTime;
    notifFiredRef.current   = elapsed >= 30;
    missionFiredRef.current = elapsed >= 45;
    setDemoRunning(true);
    syncDemo();
    timerRef.current = setInterval(syncDemo, 1000);
  };

  const syncDemo = () => {
    if (!startTimeRef.current) return;
    const elapsed   = Math.floor((Date.now() - startTimeRef.current) / 1000);
    const remaining = Math.max(0, 30 - elapsed);
    setDemoCountdown(remaining);

    // 30s → fire OS notification + show in-app banner + fetch mission
    if (elapsed >= 30 && !notifFiredRef.current) {
      notifFiredRef.current = true;
      Notifications.scheduleNotificationAsync({
        content: {
          title: "Attentra · Distraction Detected 📱",
          body:  "You've been scrolling YouTube for 30 seconds. A mission is ready 🎯",
          sound: false,
        },
        trigger: null,
      });
      setShowNotification(true);
      fetchMission();
    }

    // 45s → dismiss banner, show mission popup
    if (elapsed >= 45 && !missionFiredRef.current) {
      missionFiredRef.current = true;
      setShowNotification(false);
      if (missionDataRef.current) setDemoMission(missionDataRef.current);
      setShowMission(true);
    }

    // 90s → auto-end
    if (elapsed >= 90) stopDemo();
  };

  const fetchMission = async () => {
    try {
      const API_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:5000/api";
      const res  = await fetch(`${API_URL}/demo/trigger`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();
      if (data.mission) {
        missionDataRef.current = data.mission;
        setDemoMission(data.mission);
      }
    } catch {
      const fallback: DemoMission = {
        id:          "demo-001",
        emoji:       "edit-3",
        title:       "Write your next task",
        description: "Type one sentence: what will you do in the next 30 minutes?",
        xpReward:    120,
        expiresIn:   "10 minutes",
      };
      missionDataRef.current = fallback;
      setDemoMission(fallback);
    }
  };

  const startDemo = () => {
    if (demoRunning) return;
    const now = Date.now();
    startTimeRef.current    = now;
    notifFiredRef.current   = false;
    missionFiredRef.current = false;
    missionDataRef.current  = null;
    AsyncStorage.setItem("demoStartTime", String(now));
    setDemoRunning(true);
    setDemoCountdown(30);
    setShowNotification(false);
    setShowMission(false);
    setDemoMission(null);
    timerRef.current = setInterval(syncDemo, 1000);
  };

  const stopDemo = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    startTimeRef.current    = null;
    notifFiredRef.current   = false;
    missionFiredRef.current = false;
    AsyncStorage.removeItem("demoStartTime");
    setDemoRunning(false);
    setDemoCountdown(0);
    setShowNotification(false);
    setShowMission(false);
  };

  // ── Helpers ───────────────────────────────────────────────────────────────
  const safeName = userName || (Array.isArray(name) ? name[0] : name) || "Guest";
  const initials = safeName.split(" ").slice(0, 2).map((w: string) => w[0] || "").join("").toUpperCase();

  const handleLogout = async () => {
    await AsyncStorage.multiRemove(["authToken", "user"]);
    router.replace("/");
  };

  // ── Loading ───────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={[s.root, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color={C.accent} />
        <Text style={{ color: C.label, marginTop: 16 }}>Loading dashboard...</Text>
      </View>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <View style={s.root}>
      {/* Back */}
      <Pressable onPress={() => router.back()} style={s.backBtn}>
        <Text style={{ color: C.white, fontSize: 18, paddingBottom: 7 }}>←</Text>
      </Pressable>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={s.header}>
          <View>
            <Text style={s.greeting}>Good morning 👋</Text>
            <Text style={s.welcomeLine}>Welcome back,</Text>
            <Text style={s.userName}>{safeName}</Text>
          </View>
          <View style={{ alignItems: "center", gap: 8 }}>
            <View style={s.avatar}>
              <Text style={s.avatarText}>{initials}</Text>
            </View>
            <Pressable onPress={handleLogout} style={s.logoutBtn}>
              <Feather name="log-out" size={13} color={C.red} />
              <Text style={s.logoutText}>Logout</Text>
            </Pressable>
          </View>
        </View>

        {/* Focus Score */}
        <View style={s.card}>
          <Text style={s.cardLabel}>Today's Focus Score</Text>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
            <View>
              <View style={{ flexDirection: "row", alignItems: "flex-end" }}>
                <Text style={s.scoreBig}>{stats.focusScore}</Text>
                <Text style={[s.muted, { marginBottom: 10, marginLeft: 2 }]}>/100</Text>
              </View>
              <View style={s.statsRow}>
                {[
                  { label: "Time Focused", value: stats.timeFocused,                              color: C.cyan },
                  { label: "Sessions",     value: String(stats.sessions),                         color: C.white },
                  { label: "Streak",       value: `${stats.streak}d ${stats.streak > 0 ? "🔥" : ""}`, color: C.gold },
                ].map(({ label, value, color }) => (
                  <View key={label}>
                    <Text style={s.statLabel}>{label}</Text>
                    <Text style={[s.statValue, { color }]}>{value}</Text>
                  </View>
                ))}
              </View>
            </View>
            <CircularProgress value={stats.focusScore} max={100} />
          </View>
        </View>

        {/* Mini Cards */}
        <View style={s.miniRow}>
          <View style={s.miniCard}>
            <Text style={s.cardLabel}>App Switches</Text>
            <Text style={[s.miniValue, { color: C.red }]}>{stats.appSwitches}</Text>
            <Text style={s.miniDelta}>Today's count</Text>
          </View>
          <View style={s.miniCard}>
            <Text style={s.cardLabel}>Deep Sessions</Text>
            <Text style={[s.miniValue, { color: C.cyan }]}>{stats.deepSessions}</Text>
            <Text style={s.miniDelta}>Completed today</Text>
          </View>
        </View>

        {/* Primary Actions */}
        <Pressable onPress={() => router.push("/focus")} style={s.btnPrimary}>
          <Text style={s.btnPrimaryText}>▶  Start Focus Session</Text>
        </Pressable>
        <Pressable onPress={() => router.push("/mission")} style={s.btnOutline}>
          <Text style={s.btnOutlineText}>View Missions</Text>
        </Pressable>

        {/* Demo Button */}
        <Pressable
          onPress={demoRunning ? stopDemo : startDemo}
          style={[s.btnDemo, demoRunning && s.btnDemoActive]}
        >
          <Feather
            name={demoRunning ? "square" : "play"}
            size={14}
            color={demoRunning ? C.red : C.gold}
            style={{ marginRight: 6 }}
          />
          <Text style={[s.btnDemoText, demoRunning && { color: C.red }]}>
            {demoRunning ? `Stop Demo  (${demoCountdown}s)` : "▶  Start Demo Mode"}
          </Text>
        </Pressable>

        {/* Recent Activity */}
        <Text style={s.sectionTitle}>RECENT ACTIVITY</Text>
        {stats.recentActivity.length > 0
          ? stats.recentActivity.map((a: any, i: number) => (
              <View key={i} style={s.activityRow}>
                <View style={[s.dot, { backgroundColor: a.color || C.accent }]} />
                <View style={{ marginLeft: 12 }}>
                  <Text style={s.activityTitle}>{a.title}</Text>
                  <Text style={s.activityMeta}>{a.meta}</Text>
                </View>
              </View>
            ))
          : (
            <View style={s.activityRow}>
              <View style={[s.dot, { backgroundColor: C.muted }]} />
              <View style={{ marginLeft: 12 }}>
                <Text style={s.activityTitle}>No recent activity</Text>
                <Text style={s.activityMeta}>Start a focus session to see your activity here</Text>
              </View>
            </View>
          )
        }

      </ScrollView>

      <NavBarDashboard />

      {/* Demo Overlays */}
      <DistractionNotification
        visible={showNotification}
        platform="YouTube"
        onDismiss={() => setShowNotification(false)}
      />
      <MissionPopup
        visible={showMission}
        mission={demoMission}
        onAccept={() => { setShowMission(false); router.push("/mission"); }}
        onDismiss={() => setShowMission(false)}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root:          { flex: 1, backgroundColor: C.bg },
  scroll:        { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 20, gap: 12 },
  backBtn:       { width: 35, height: 35, backgroundColor: C.card, borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: 50, marginLeft: 24, marginBottom: 10 },
  header:        { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  greeting:      { color: C.label, fontSize: 14, marginBottom: 4 },
  welcomeLine:   { color: C.white, fontSize: 26, fontWeight: "700" },
  userName:      { color: C.accent, fontSize: 26, fontWeight: "700" },
  avatar:        { width: 46, height: 46, borderRadius: 23, backgroundColor: C.accent, alignItems: "center", justifyContent: "center" },
  avatarText:    { color: C.white, fontWeight: "700", fontSize: 16 },
  logoutBtn:     { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(255,77,109,0.12)", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4, borderWidth: 1, borderColor: "rgba(255,77,109,0.2)" },
  logoutText:    { color: C.red, fontSize: 11, fontWeight: "700" },
  card:          { backgroundColor: C.card, borderRadius: 16, padding: 18, borderWidth: 1, borderColor: C.cardBorder },
  cardLabel:     { color: C.label, fontSize: 13 },
  scoreBig:      { color: C.accent, fontSize: 52, fontWeight: "800" },
  muted:         { color: C.muted, fontSize: 13 },
  statsRow:      { flexDirection: "row", gap: 20, marginTop: 12 },
  statLabel:     { color: C.muted, fontSize: 12 },
  statValue:     { fontSize: 15, fontWeight: "700" },
  miniRow:       { flexDirection: "row", gap: 12 },
  miniCard:      { flex: 1, backgroundColor: C.card, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.cardBorder },
  miniValue:     { fontSize: 38, fontWeight: "800", marginTop: 6, marginBottom: 2 },
  miniDelta:     { color: C.muted, fontSize: 12 },
  btnPrimary:    { backgroundColor: C.accent, borderRadius: 14, paddingVertical: 16, alignItems: "center" },
  btnPrimaryText:{ color: C.white, fontWeight: "700", fontSize: 16 },
  btnOutline:    { backgroundColor: C.accentDim, borderRadius: 14, paddingVertical: 15, alignItems: "center", borderWidth: 1, borderColor: C.accent },
  btnOutlineText:{ color: C.accent, fontWeight: "600", fontSize: 15 },
  btnDemo:       { flexDirection: "row", alignItems: "center", justifyContent: "center", backgroundColor: "rgba(245,166,35,0.1)", borderRadius: 14, paddingVertical: 13, borderWidth: 1, borderColor: "rgba(245,166,35,0.4)" },
  btnDemoActive: { backgroundColor: "rgba(255,77,109,0.12)", borderColor: C.red },
  btnDemoText:   { color: C.gold, fontWeight: "700", fontSize: 14 },
  sectionTitle:  { color: C.muted, fontSize: 11, fontWeight: "700", letterSpacing: 1.5, marginTop: 4 },
  activityRow:   { flexDirection: "row", alignItems: "flex-start" },
  dot:           { width: 8, height: 8, borderRadius: 4, marginTop: 4 },
  activityTitle: { color: C.white, fontSize: 14, fontWeight: "500" },
  activityMeta:  { color: C.muted, fontSize: 12, marginTop: 2 },
});
