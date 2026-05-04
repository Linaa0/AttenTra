import {
  ScrollView, View, Text, Pressable, StyleSheet,
  Switch, Alert, ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useState, useEffect, useRef } from "react";
import api from "../utils/api";
import NavBarDashboard from "./components/NavBarDashboard";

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
  green:     "#4ade80",
};

type FocusMode = { id: string; icon: string; label: string; seconds: number };

const FOCUS_MODES: FocusMode[] = [
  { id: "pomodoro", icon: "⚡", label: "Pomodoro (25 min)", seconds: 25 * 60 },
  { id: "deepflow", icon: "🌊", label: "Deep Flow (50 min)", seconds: 50 * 60 },
  { id: "custom",   icon: "✨", label: "Custom (30 min)",    seconds: 30 * 60 },
];

const PLANT_STAGES: Record<string, string> = {
  Seed:    "🌱",
  Sprout:  "🌿",
  Sapling: "🌳",
  Tree:    "🌲",
};

function fmt(secs: number) {
  return `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
}

export default function FocusScreen() {
  const router = useRouter();

  const [mode,      setMode]      = useState<FocusMode>(FOCUS_MODES[0]);
  const [timeLeft,  setTimeLeft]  = useState(FOCUS_MODES[0].seconds);
  const [running,   setRunning]   = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [loading,   setLoading]   = useState(true);
  const [stats, setStats] = useState({
    completed:   0,
    todaysBest:  "0m",
    plantName:   "Seed",
    plantXP:     0,
    nextLevelXP: 200,
  });

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => { loadStats(); }, []);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((t) => {
          if (t <= 1) {
            clearInterval(intervalRef.current!);
            setRunning(false);
            completeSession();
            return 0;
          }
          return t - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [running]);

  const loadStats = async () => {
    try {
      setLoading(true);
      const data = await api.getFocusStats();
      setStats({
        completed:   data.completed   || 0,
        todaysBest:  data.todaysBest  || "0m",
        plantName:   data.plantName   || "Seed",
        plantXP:     data.plantXP     || 0,
        nextLevelXP: data.nextLevelXP || 200,
      });
    } catch {
      // Keep defaults
    } finally {
      setLoading(false);
    }
  };

  const selectMode = (m: FocusMode) => {
    if (running) { Alert.alert("Session in Progress", "End the current session before switching modes."); return; }
    setMode(m);
    setTimeLeft(m.seconds);
  };

  const handleStartPause = async () => {
    if (!running && !sessionId) {
      try {
        const res = await api.startFocusSession({ mode: mode.id, durationMinutes: Math.floor(mode.seconds / 60) });
        setSessionId(res.sessionId);
        setRunning(true);
      } catch (e: any) {
        Alert.alert("Error", e.message || "Failed to start session");
      }
    } else {
      setRunning((r) => !r);
    }
  };

  const completeSession = async () => {
    if (!sessionId) return;
    try {
      const res = await api.endFocusSession({ sessionId, actualMinutes: Math.floor(mode.seconds / 60), completed: true });
      Alert.alert("Session Complete! 🎉", `+${res.xpEarned} XP  ·  ${res.streak} day streak  ·  ${res.plantName}`, [
        { text: "OK", onPress: () => { loadStats(); setSessionId(null); setTimeLeft(mode.seconds); } },
      ]);
    } catch { /* silent */ }
  };

  const endAndSave = async () => {
    if (!sessionId) { Alert.alert("No Active Session", "Start a session first."); return; }
    setRunning(false);
    try {
      const actualMinutes = Math.floor((mode.seconds - timeLeft) / 60);
      const res = await api.endFocusSession({ sessionId, actualMinutes, completed: false });
      Alert.alert("Session Saved", `+${res.xpEarned} XP for ${actualMinutes} min of focus`, [
        { text: "OK", onPress: () => { loadStats(); setSessionId(null); setTimeLeft(mode.seconds); } },
      ]);
    } catch (e: any) {
      Alert.alert("Error", e.message || "Failed to save session");
    }
  };

  if (loading) {
    return (
      <View style={[s.root, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color={C.accent} />
        <Text style={{ color: C.label, marginTop: 16 }}>Loading focus garden...</Text>
      </View>
    );
  }

  return (
    <View style={s.root}>
      <Pressable onPress={() => router.back()} style={s.backBtn}>
        <Text style={{ color: C.white, fontSize: 18, paddingBottom: 7 }}>←</Text>
      </Pressable>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        <Text style={s.pageTitle}>Focus Garden</Text>
        <Text style={s.pageSubtitle}>Your plant grows while you focus</Text>

        {/* Plant */}
        <Text style={s.plant}>{PLANT_STAGES[stats.plantName] ?? "🌱"}</Text>
        <Text style={s.plantLevel}>{stats.plantName}  ·  {stats.plantXP} / {stats.nextLevelXP} XP</Text>

        {/* Timer */}
        <View style={s.timerRing}>
          <Text style={s.timerText}>{fmt(timeLeft)}</Text>
          <Text style={s.timerLabel}>remaining</Text>
        </View>

        {/* Mode Pills */}
        <View style={s.pillRow}>
          {FOCUS_MODES.filter((m) => m.id !== "custom").map((m) => (
            <Pressable key={m.id} onPress={() => selectMode(m)}>
              <View style={[s.pill, mode.id === m.id && s.pillActive]}>
                <Text style={[s.pillText, mode.id === m.id && s.pillTextActive]}>{m.label}</Text>
              </View>
            </Pressable>
          ))}
        </View>

        {/* Actions */}
        <Pressable style={[s.btnPrimary, running && { backgroundColor: C.gold }]} onPress={handleStartPause}>
          <Text style={s.btnPrimaryText}>
            {!sessionId ? "▶  Start Session" : running ? "⏸  Pause" : "▶  Resume"}
          </Text>
        </Pressable>
        <Pressable style={[s.btnOutline, !sessionId && { opacity: 0.4 }]} onPress={endAndSave} disabled={!sessionId}>
          <Text style={s.btnOutlineText}>End & Save</Text>
        </Pressable>

        {/* Stats */}
        <View style={s.card}>
          <Text style={s.sectionTitle}>SESSION STATS</Text>
          <View style={s.statsRow}>
            {[
              { label: "Completed",   value: String(stats.completed), color: C.white },
              { label: "Today's Best",value: stats.todaysBest,        color: C.cyan  },
              { label: "Plant Level", value: stats.plantName,         color: C.label },
            ].map(({ label, value, color }) => (
              <View key={label} style={{ alignItems: "center", flex: 1 }}>
                <Text style={s.statLabel}>{label}</Text>
                <Text style={[s.statValue, { color }]}>{value}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Mode Selector */}
        <Text style={s.sectionTitle}>FOCUS MODE</Text>
        {FOCUS_MODES.map((m) => (
          <Pressable key={m.id} style={s.card} onPress={() => selectMode(m)}>
            <View style={s.modeRow}>
              <Text style={s.modeLabel}>{m.icon}  {m.label}</Text>
              <Switch
                value={mode.id === m.id}
                onValueChange={() => selectMode(m)}
                trackColor={{ false: "rgba(255,255,255,0.1)", true: C.accent }}
                thumbColor={C.white}
              />
            </View>
          </Pressable>
        ))}

        <View style={{ height: 16 }} />
      </ScrollView>

      <NavBarDashboard />
    </View>
  );
}

const s = StyleSheet.create({
  root:          { flex: 1, backgroundColor: C.bg },
  scroll:        { paddingHorizontal: 20, paddingBottom: 12, gap: 12, alignItems: "center" },
  backBtn:       { width: 35, height: 35, backgroundColor: C.card, borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: 50, marginLeft: 24, marginBottom: 16, alignSelf: "flex-start" },
  pageTitle:     { color: C.white, fontSize: 30, fontWeight: "800", textAlign: "center" },
  pageSubtitle:  { color: C.muted, fontSize: 13, textAlign: "center" },
  plant:         { fontSize: 64, textAlign: "center", marginVertical: 4 },
  plantLevel:    { color: C.label, fontSize: 12, textAlign: "center", marginBottom: 8 },
  timerRing:     { width: 200, height: 200, borderRadius: 100, borderWidth: 2, borderColor: C.accentDim, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(123,60,255,0.06)" },
  timerText:     { color: C.white, fontSize: 48, fontWeight: "800", letterSpacing: 2 },
  timerLabel:    { color: C.muted, fontSize: 13, marginTop: 4 },
  pillRow:       { flexDirection: "row", gap: 10, justifyContent: "center", flexWrap: "wrap" },
  pill:          { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 99, backgroundColor: C.card, borderWidth: 1, borderColor: C.cardBorder },
  pillActive:    { backgroundColor: C.accentDim, borderColor: C.accent },
  pillText:      { color: C.muted, fontSize: 12 },
  pillTextActive:{ color: C.accent, fontWeight: "700" },
  btnPrimary:    { width: "100%", backgroundColor: C.accent, borderRadius: 14, paddingVertical: 16, alignItems: "center" },
  btnPrimaryText:{ color: C.white, fontWeight: "700", fontSize: 16 },
  btnOutline:    { width: "100%", backgroundColor: C.accentDim, borderRadius: 14, paddingVertical: 15, alignItems: "center", borderWidth: 1, borderColor: C.accent },
  btnOutlineText:{ color: C.accent, fontWeight: "600", fontSize: 15 },
  card:          { width: "100%", backgroundColor: C.card, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.cardBorder },
  sectionTitle:  { color: C.muted, fontSize: 11, fontWeight: "700", letterSpacing: 1.5, alignSelf: "flex-start" },
  statsRow:      { flexDirection: "row", marginTop: 10 },
  statLabel:     { color: C.muted, fontSize: 12, marginBottom: 4 },
  statValue:     { fontSize: 18, fontWeight: "800" },
  modeRow:       { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  modeLabel:     { color: C.label, fontSize: 15, fontWeight: "500" },
});
