import { ScrollView, View, Text, Pressable, StyleSheet, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { useState, useEffect } from "react";
import { Feather } from "@expo/vector-icons";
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

type Mission = {
  id:          string;
  icon:        string;
  title:       string;
  description: string;
  progress:    number;
  total:       number;
  unit:        string;
  xp:          number;
  category:    "Daily" | "Weekly" | "Streak";
};

type StreakDay      = { label: string; done: boolean };
type CompletedItem  = { id: string; title: string; xp: number };

type ScreenData = {
  activeMissions: Mission[];
  streakMission:  { title: string; subtitle: string; xp: number; days: StreakDay[] };
  completedToday: CompletedItem[];
};

const ICON_MAP: Record<string, { name: any; color: string }> = {
  zap:          { name: "zap",          color: C.gold   },
  target:       { name: "target",       color: C.red    },
  activity:     { name: "activity",     color: C.cyan   },
  "trending-up":{ name: "trending-up",  color: C.red    },
  star:         { name: "star",         color: C.gold   },
  award:        { name: "award",        color: C.accent },
  sun:          { name: "sun",          color: C.gold   },
  "edit-3":     { name: "edit-3",       color: C.cyan   },
  user:         { name: "user",         color: C.accent },
  eye:          { name: "eye",          color: C.green  },
  "book-open":  { name: "book-open",    color: C.gold   },
  users:        { name: "users",        color: C.accent },
};

const FALLBACK_DATA: ScreenData = {
  activeMissions: [
    { id: "1", icon: "zap",      title: "Focus for 25 minutes",    description: "Complete one uninterrupted Pomodoro session", progress: 18, total: 25, unit: "min",      xp: 200, category: "Daily"  },
    { id: "2", icon: "target",   title: "Avoid app switching",     description: "Stay in one app for 15+ minutes",             progress: 2,  total: 3,  unit: "completed", xp: 150, category: "Daily"  },
    { id: "3", icon: "activity", title: "Complete 3 deep sessions",description: "Reach flow state in all 3 sessions today",    progress: 1,  total: 3,  unit: "sessions",  xp: 350, category: "Weekly" },
  ],
  streakMission: {
    title:    "Weekly Warrior",
    subtitle: "Focus every day this week",
    xp:       500,
    days: [
      { label: "M", done: true  },
      { label: "T", done: true  },
      { label: "W", done: true  },
      { label: "T", done: true  },
      { label: "F", done: true  },
      { label: "S", done: false },
      { label: "S", done: false },
    ],
  },
  completedToday: [{ id: "c1", title: "Morning check-in", xp: 50 }],
};

function ProgressBar({ progress, total, color }: { progress: number; total: number; color: string }) {
  const pct = Math.min((progress / total) * 100, 100);
  return (
    <View style={{ height: 6, backgroundColor: "rgba(255,255,255,0.08)", borderRadius: 99, overflow: "hidden" }}>
      <View style={{ width: `${pct}%`, height: "100%", backgroundColor: color, borderRadius: 99 }} />
    </View>
  );
}

function MissionCard({ m }: { m: Mission }) {
  const pct      = Math.round((m.progress / m.total) * 100);
  const barColor = pct >= 66 ? C.accent : pct >= 33 ? C.cyan : C.muted;
  const icon     = ICON_MAP[m.icon] ?? { name: "check-circle", color: C.accent };

  return (
    <View style={s.card}>
      <View style={s.row}>
        <View style={[s.iconCircle, { backgroundColor: `${icon.color}20` }]}>
          <Feather name={icon.name} size={20} color={icon.color} />
        </View>
        <View style={s.xpBadge}>
          <Text style={s.xpText}>+{m.xp} XP</Text>
        </View>
      </View>
      <Text style={s.missionTitle}>{m.title}</Text>
      <Text style={s.missionDesc}>{m.description}</Text>
      <View style={[s.row, { marginTop: 8, marginBottom: 6 }]}>
        <Text style={s.progressLabel}>{m.progress} / {m.total} {m.unit}</Text>
        <Text style={[s.progressLabel, { color: barColor }]}>{pct}%</Text>
      </View>
      <ProgressBar progress={m.progress} total={m.total} color={barColor} />
    </View>
  );
}

export default function MissionsScreen() {
  const router = useRouter();
  const [filter,  setFilter]  = useState<"All" | "Daily" | "Weekly" | "Streak">("All");
  const [data,    setData]    = useState<ScreenData>(FALLBACK_DATA);
  const [loading, setLoading] = useState(false);

  useEffect(() => { loadMissions(); }, []);

  const loadMissions = async () => {
    setLoading(true);
    try {
      const missions = await api.getMissions();

      const isToday = (d: string) => d && new Date(d).toDateString() === new Date().toDateString();

      const activeMissions: Mission[] = missions
        .filter((m: any) => m.status === "active")
        .map((m: any) => ({
          id:          m._id,
          icon:        m.emoji || "zap",
          title:       m.title,
          description: m.description,
          progress:    m.progressCurrent || 0,
          total:       m.progressTarget  || 100,
          unit:        m.progressUnit    || "points",
          xp:          m.xpReward        || 0,
          category:    m.category === "weekly" ? "Weekly" : "Daily",
        }));

      const completedToday: CompletedItem[] = missions
        .filter((m: any) => m.status === "completed" && isToday(m.completedAt))
        .map((m: any) => ({ id: m._id, title: m.title, xp: m.xpReward || 0 }));

      setData((prev) => ({ ...prev, activeMissions, completedToday }));
    } catch {
      // Keep fallback data on error — no alert needed
    } finally {
      setLoading(false);
    }
  };

  const filters = ["All", "Daily", "Weekly", "Streak"] as const;
  const filtered = filter === "All"
    ? data.activeMissions
    : data.activeMissions.filter((m) => m.category === filter);

  return (
    <View style={s.root}>
      <Pressable onPress={() => router.back()} style={s.backBtn}>
        <Text style={{ color: C.white, fontSize: 18, paddingBottom: 7 }}>←</Text>
      </Pressable>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

        <Text style={s.pageTitle}>Your Missions</Text>
        <Text style={s.pageSubtitle}>Complete missions to earn XP and build focus</Text>

        {/* Filter Pills */}
        <View style={s.filterRow}>
          {filters.map((f) => (
            <Pressable key={f} onPress={() => setFilter(f)} style={[s.pill, filter === f && s.pillActive]}>
              <Text style={[s.pillText, filter === f && s.pillTextActive]}>{f}</Text>
            </Pressable>
          ))}
        </View>

        {/* Active Missions */}
        <Text style={s.sectionTitle}>ACTIVE</Text>
        {loading
          ? <ActivityIndicator color={C.accent} style={{ marginVertical: 20 }} />
          : filtered.length > 0
            ? filtered.map((m) => <MissionCard key={m.id} m={m} />)
            : <Text style={{ color: C.muted, fontSize: 13, marginVertical: 8 }}>No missions in this category.</Text>
        }

        {/* Streak */}
        <Text style={s.sectionTitle}>STREAK</Text>
        <View style={s.card}>
          <View style={s.row}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={[s.iconCircle, { backgroundColor: `${C.red}20` }]}>
                <Feather name="trending-up" size={20} color={C.red} />
              </View>
              <Text style={s.missionTitle}>{data.streakMission.title}</Text>
            </View>
            <View style={s.xpBadge}>
              <Text style={s.xpText}>+{data.streakMission.xp} XP</Text>
            </View>
          </View>
          <Text style={s.missionDesc}>{data.streakMission.subtitle}</Text>
          <View style={[s.filterRow, { marginTop: 12 }]}>
            {data.streakMission.days.map((d, i) => (
              <View key={i} style={[s.dayCircle, d.done && s.dayCircleDone]}>
                <Text style={[s.dayLabel, d.done && { color: C.white }]}>{d.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Completed Today */}
        <Text style={s.sectionTitle}>COMPLETED TODAY</Text>
        {data.completedToday.length > 0
          ? data.completedToday.map((c) => (
              <View key={c.id} style={s.card}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <View style={s.checkBox}>
                    <Feather name="check" size={14} color={C.green} />
                  </View>
                  <View>
                    <Text style={[s.missionTitle, { textDecorationLine: "line-through", color: C.muted }]}>{c.title}</Text>
                    <Text style={s.missionDesc}>Completed · +{c.xp} XP</Text>
                  </View>
                </View>
              </View>
            ))
          : (
            <View style={s.card}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <Feather name="info" size={16} color={C.muted} />
                <Text style={s.missionDesc}>No missions completed yet today</Text>
              </View>
            </View>
          )
        }

        <View style={{ height: 16 }} />
      </ScrollView>

      <NavBarDashboard />
    </View>
  );
}

const s = StyleSheet.create({
  root:          { flex: 1, backgroundColor: C.bg },
  scroll:        { paddingHorizontal: 20, paddingBottom: 12, gap: 10 },
  backBtn:       { width: 35, height: 35, backgroundColor: C.card, borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: 50, marginLeft: 24, marginBottom: 16 },
  pageTitle:     { color: C.white, fontSize: 28, fontWeight: "800" },
  pageSubtitle:  { color: C.muted, fontSize: 13, marginBottom: 4 },
  filterRow:     { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  pill:          { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 99, backgroundColor: C.card, borderWidth: 1, borderColor: C.cardBorder },
  pillActive:    { backgroundColor: C.accentDim, borderColor: C.accent },
  pillText:      { color: C.muted, fontSize: 13 },
  pillTextActive:{ color: C.accent, fontWeight: "700" },
  sectionTitle:  { color: C.muted, fontSize: 11, fontWeight: "700", letterSpacing: 1.5, marginTop: 6 },
  card:          { backgroundColor: C.card, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.cardBorder, gap: 4 },
  row:           { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  iconCircle:    { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  xpBadge:       { backgroundColor: "rgba(245,166,35,0.18)", borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  xpText:        { color: C.gold, fontSize: 12, fontWeight: "700" },
  missionTitle:  { color: C.white, fontSize: 16, fontWeight: "700" },
  missionDesc:   { color: C.muted, fontSize: 12 },
  progressLabel: { color: C.muted, fontSize: 12 },
  dayCircle:     { width: 32, height: 32, borderRadius: 16, backgroundColor: C.accentDim, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: C.cardBorder },
  dayCircleDone: { backgroundColor: C.accent, borderColor: C.accent },
  dayLabel:      { color: C.muted, fontSize: 12, fontWeight: "700" },
  checkBox:      { width: 24, height: 24, borderRadius: 6, backgroundColor: "rgba(74,222,128,0.15)", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: C.green },
});
