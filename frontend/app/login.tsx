import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View, Alert, ActivityIndicator } from "react-native";
import NavBar from "./components/NavBar";
import { Link, useRouter } from "expo-router";
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from "../utils/api";

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    // Validation
    if (!email.trim() || !password.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (!email.includes('@')) {
      Alert.alert('Error', 'Please enter a valid email');
      return;
    }

    setLoading(true);

    try {
      const data = await api.login({
        email: email.trim().toLowerCase(),
        password: password,
      });

      // Save token and user data
      await AsyncStorage.setItem('authToken', data.token);
      await AsyncStorage.setItem('user', JSON.stringify(data.user));

      // Navigate to dashboard with user name
      router.replace({
        pathname: '/dashboard',
        params: { name: data.user.firstName || data.user.username }
      });
    } catch (error: any) {
      console.error('Login error:', error);
      Alert.alert('Login Failed', error.message || 'Invalid email or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#13002e" }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        {/* Back Button */}
        <Pressable
          onPress={() => router.back()}
          style={{
            width: 35,
            height: 35,
            backgroundColor: "#1f0041",
            borderRadius: 12,
            alignItems: "center",
            justifyContent: "center",
            marginTop: 50,
            marginLeft: 24,
          }}
        >
          <Text style={{ color: "#fff", fontSize: 18, paddingBottom: 7 }}>←</Text>
        </Pressable>
        <ScrollView contentContainerStyle={{ padding: 24, flexGrow: 1, justifyContent: "center" }}>
          <Text style={{ color: "#d5c3ff", fontSize: 20, fontWeight: "700", marginBottom: 30, textAlign: "center" }}>
            Welcome back.
          </Text>

          <View style={{ backgroundColor: "#1f0041", borderRadius: 24, padding: 25, gap: 16 }}>
            <Text style={{ color: "#d5c3ff", fontSize: 25, fontWeight: "700", textAlign: "center" }}>Sign in</Text>
            <Text style={{ color: "#d5c3ff", paddingHorizontal: 15, fontSize: 12 }}>
              Pick up right where you left off. Your streaks and sessions are waiting.
            </Text>

            <TextInput
              placeholder="Enter your email"
              placeholderTextColor="#8a79c6"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!loading}
              style={{
                backgroundColor: "#240050",
                color: "#fff",
                borderRadius: 14,
                padding: 16,
                fontSize: 16,
              }}
            />

            <View>
              <TextInput
                placeholder="Enter your password"
                placeholderTextColor="#8a79c6"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
                autoCapitalize="none"
                editable={!loading}
                style={{
                  backgroundColor: "#240050",
                  color: "#fff",
                  borderRadius: 14,
                  padding: 16,
                  fontSize: 16,
                  paddingRight: 64,
                }}
              />
              <Pressable
                onPress={() => setShowPassword(!showPassword)}
                style={{ position: "absolute", right: 16, top: 0, bottom: 0, justifyContent: "center" }}
              >
                <Text style={{ color: "#8a79c6", fontSize: 13 }}>{showPassword ? "Hide" : "Show"}</Text>
              </Pressable>
            </View>

            <Pressable style={{ alignSelf: "flex-end" }}>
              <Link href="/forgotpass" style={{ color: "#7b3cff", fontSize: 13, fontWeight: "700" }}>
                Forgot password?
              </Link>
            </Pressable>

            <Pressable
              onPress={handleLogin}
              disabled={loading}
              style={{
                backgroundColor: loading ? "#5a2db3" : "#7b3cff",
                borderRadius: 16,
                paddingVertical: 16,
                alignItems: "center",
              }}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={{ color: "#fff", fontSize: 16, fontWeight: "700" }}>LOGIN</Text>
              )}
            </Pressable>
          </View>

          <Text style={{ color: "#d5c3ff", fontSize: 14, marginTop: 20, textAlign: "center" }}>
            Don't have an account?{" "}
            <Link href="/signup">
              <Text style={{ color: "#fff", fontWeight: "700" }}>Sign Up</Text>
            </Link>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
      <NavBar />
    </View>
  );
}
