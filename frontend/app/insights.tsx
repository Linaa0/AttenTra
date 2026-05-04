import { ScrollView, View, Text, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { useState, useEffect } from "react";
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

type BarLevel = "High" | "Medium" | "Low";
type DayBar   = { day: string; level: BarLevel; height: number };
type Platform = { icon: string; iconBg: string; name: string; time: string; pct: number; color: string };

type InsightsData = {
  focusScore:   { value: number; delta: string; up: boolean };
  screenTime:   { value: string; delta: string; up: boolean };
  appSwitches:  { value: number; delta: string; up: boolean };
  deepSessions: { value: number; delta: string; up: boolean };
  alert:        { message: string; sub: string } | null;
  chartData:    DayBar[];
  platforms:    Platform[];
  aiInsight:    string;
};

const FALLBACK: InsightsData = {
  focusScore:   { value: 84, delta: "+12 pts",   up: true  },
  screenTime:   { value: "5.2h", delta: "↓ 40 min", up: false },
  appSwitches:  { value: 12, delta: "↓ 8 fewer", up: false },
  deepSessions: { value: 3,  delta: "↑ 1 more",  up: true  },
  alert: { message: "Loop detected on YouTube", sub: "30 sec scroll session · 2 repeated cycles" },
  chartData: [
    { day: "M", level: "Medium", height: 50 },
    { day: "T", level: "Medium", height: 70 },
    { day: "W", level: "High",   height: 95 },
    { day: "T", level: "Medium", height: 60 },
    { day: "F", level: "Low",    height: 40 },
    { day: "S", level: "Low",    height: 30 },
    { day: "S", level: "Low",    height: 20 },
  ],
  platforms: [
    { icon: "Yt", iconBg: "#ff0000", name: "YouTube",    time: "30s",   pct: 60, color: C.red    },
    { icon: "Tk", iconBg: "#ff0050", name: "TikTok",     time: "1h 24m",pct: 85, color: C.red    },
    { icon: "In", iconBg: "#833ab4", name: "Instagram",  time: "52m",   pct: 55, color: C.accent },
    { icon: "Tw", iconBg: "#1da1f2", name: "Twitter / X",time: "18m",   pct: 18, color: C.muted  },
  ],
  aiInsight: "Your focus peaks between 9–11am. Wednesday is your most distracted day. Try scheduling your hardest tasks in the morning.",
};

const BAR_COLOR: Record<BarLevel, string> = { High: C.red, Medium: C.accent, Low: C.cyan };

export default function InsightsScreen() {
  const router = useRouter();
  const [data,    setData]    = useState<InsightsData>(FALLBACK);
  const [period,  setPeriod]  = useState<"This Week" | "Last Week">("This Week");
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadInsights(); }, [period]);

  const loadInsights = async () => {
    try {
      setLoading(true);
      const ins = await api.getInsights();
      setData({
        focusScore:   { value: ins.focusScore   || 0,    delta: ins.focusScoreDelta   || "+0 pts",  up: ins.focusScoreUp   || false },
        screenTime:   { value: ins.screenTime   || "0h", delta: ins.screenTimeDelta   || "0 min",   up: ins.screenTimeUp   || false },
        appSwitches:  { value: ins.appSwitches  || 0,    delta: ins.appSwitchesDelta  || "0",       up: ins.appSwitchesUp  || false },
        deepSessions: { value: ins.deepSessions || 0,    delta: ins.deepSessionsDelta || "0",       up: ins.deepSessionsUp || false },
        alert:        ins.alert     || null,
        chartData:    ins.chartData || FALLBACK.chartData,
        platforms:    ins.platforms || FALLBACK.platforms,
        aiInsight:    ins.aiInsight || "Keep up the great work!",
      });
    } catch {
      // Keep fallback data
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { label: "Focus Score",   value: String(data.focusScore.value),   delta: data.focusScore.delta,   color: C.accent, up: data.focusScore.up   },
    { label: "Screen Time",   value: data.screenTime.value,           delta: data.screenTime.delta,   color: C.cyan,   up: data.screenTime.up   },
    { label: "App Switches",  value: String(data.appSwitches.value),  delta: data.appSwitches.delta,  color: C.red,    up: data.appSwitches.up  },
    { label: "Deep Sessions", value: String(data.deepSessions.value), delta: data.deepSessions.delta, color: C.gold,   up: data.deepSessions.up },
  ];

  if (loading) {
    return (
      <View style={[s.root, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color={C.accent} />
        <Text style={{ color: C.label, marginTop: 16 }}>Loading insights...</Text>
      </View>
    );
  }

  return (
    <View style={s.root}>
      <Pressable onPress={() => router.back()} style={s.backBtn}>
        <Text style={{ color: C.white, fontSize: 18, paddingBottom: 7 }}>←</Text>
      </Pressable>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        <Text style={s.pageTitle}>Intelligence</Text>
        <Text style={s.pageSubtitle}>Your focus patterns this week</Text>

        {/* Stat Grid */}
        <View style={s.grid}>
          {statCards.map(({ label, value, delta, color, up }) => (
            <View key={label} style={s.statCard}>
              <Text style={s.statLabel}>{label}</Text>
              <Text style={[s.statValue, { color }]}>{value}</Text>
              <Text style={[s.statDelta, { color: up ? C.green : C.muted }]}>{delta}</Text>
            </View>
          ))}
        </View>

        {/* Alert */}
        {data.alert && (
          <View style={s.alertCard}>
            <Text style={{ fontSize: 18, marginRight: 10 }}>⚠️</Text>
            <View>
              <Text style={[s.statLabel, { color: C.red, fontWeight: "700" }]}>{data.alert.message}</Text>
              <Text style={[s.statLabel, { color: C.muted, marginTop: 2 }]}>{data.alert.sub}</Text>
            </View>
          </View>
        )}

        {/* Distraction Chart */}
        <View style={s.card}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={s.cardTitle}>Distraction Over Time</Text>
            <Pressable
              style={s.periodPill}
              onPress={() => setPeriod(period === "This Week" ? "Last Week" : "This Week")}
            >
              <Text style={{ color: C.accent, fontSize: 11, fontWeight: "700" }}>{period}</Text>
            </Pressable>
          </View>

          <View style={s.bars}>
            {data.chartData.map(({ day, level, height }, i) => (
              <View key={i} style={s.barCol}>
                <View style={[s.bar, { height, backgroundColor: BAR_COLOR[level] }]} />
                <Text style={s.barDay}>{day}</Text>
              </View>
            ))}
          </View>

          <View style={{ flexDirection: "row", gap: 12 }}>
            {(["High", "Medium", "Low"] as BarLevel[]).map((l) => (
              <View key={l} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: BAR_COLOR[l] }} />
                <Text style={{ color: C.muted, fontSize: 11 }}>{l}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Platform Breakdown */}
        <Text style={s.sectionTitle}>PLATFORM BREAKDOWN</Text>
        <View style={s.card}>
          {data.platforms.map(({ icon, iconBg, name, time, pct, color }) => (
            <View key={name} style={s.platformRow}>
              <View style={[s.platformIcon, { backgroundColor: iconBg }]}>
                <Text style={{ color: C.white, fontSize: 11, fontWeight: "800" }}>{icon}</Text>
              </View>
              <Text style={s.platformName}>{name}</Text>
              <Text style={[s.platformTime, { color: C.label }]}>{time}</Text>
              <View style={s.barBg}>
                <View style={[s.barFill, { width: `${pct}%`, backgroundColor: color }]} />
              </View>
            </View>
          ))}
        </View>

        {/* AI Insight */}
        <View style={[s.card, { borderColor: C.accent }]}>
          <Text style={[s.sectionTitle, { color: C.accent, marginBottom: 8 }]}>AI INSIGHT</Text>
          <Text style={{ color: C.label, fontSize: 14, lineHeight: 20 }}>{data.aiInsight}</Text>
        </View>

        <View style={{ height: 16 }} />
      </ScrollView>

      <NavBarDashboard />
    </View>
  );
}

const s = StyleSheet.create({
  root:         { flex: 1, backgroundColor: C.bg },
  scroll:       { paddingHorizontal: 20, paddingBottom: 12, gap: 12 },
  backBtn:      { width: 35, height: 35, backgroundColor: C.card, borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: 50, marginLeft: 24, marginBottom: 16 },
  pageTitle:    { color: C.white, fontSize: 30, fontWeight: "800" },
  pageSubtitle: { color: C.muted, fontSize: 13 },
  grid:         { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  statCard:     { flex: 1, minWidth: "44%", backgroundColor: C.card, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.cardBorder, gap: 4 },
  statLabel:    { color: C.muted, fontSize: 12 },
  statValue:    { fontSize: 36, fontWeight: "800" },
  statDelta:    { fontSize: 12 },
  alertCard:    { flexDirection: "row", alignItems: "center", backgroundColor: "rgba(255,77,109,0.1)", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: C.red },
  card:         { backgroundColor: C.card, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.cardBorder, gap: 10 },
  cardTitle:    { color: C.white, fontSize: 15, fontWeight: "700" },
  periodPill:   { backgroundColor: C.accentDim, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  bars:         { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", height: 100, marginTop: 14 },
  barCol:       { alignItems: "center", gap: 4, flex: 1 },
  bar:          { width: 22, borderRadius: 6 },
  barDay:       { color: C.muted, fontSize: 11 },
  sectionTitle: { color: C.muted, fontSize: 11, fontWeight: "700", letterSpacing: 1.5 },
  platformRow:  { flexDirection: "row", alignItems: "center", gap: 10 },
  platformIcon: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  platformName: { color: C.white, fontSize: 14, fontWeight: "600", flex: 1 },
  platformTime: { fontSize: 13, fontWeight: "600", width: 48, textAlign: "right" },
  barBg:        { flex: 1, height: 6, backgroundColor: "rgba(255,255,255,0.08)", borderRadius: 99, overflow: "hidden" },
  barFill:      { height: "100%", borderRadius: 99 },
});
