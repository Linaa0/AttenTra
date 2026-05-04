import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View, Alert, ActivityIndicator } from "react-native";
import NavBar from "./components/NavBar";
import { Link, useRouter } from "expo-router";
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from "../utils/api";

export default function SignUp() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignUp = async () => {
    // Validation
    if (!username.trim() || !email.trim() || !password.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }

    if (!email.includes('@')) {
      Alert.alert('Error', 'Please enter a valid email');
      return;
    }

    setLoading(true);

    try {
      const data = await api.signup({
        username: username.trim(),
        email: email.trim().toLowerCase(),
        password: password,
        firstName: username.trim(),
      });

      // Save token
      await AsyncStorage.setItem('authToken', data.token);
      await AsyncStorage.setItem('user', JSON.stringify(data.user));

      Alert.alert('Success', 'Account created successfully!', [
        {
          text: 'OK',
          onPress: () => router.replace({
            pathname: '/dashboard',
            params: { name: data.user.firstName || data.user.username }
          }),
        },
      ]);
    } catch (error: any) {
      console.error('Signup error:', error);
      Alert.alert('Signup Failed', error.message || 'Could not create account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = () => {
    Alert.alert('Coming Soon', 'Google Sign Up will be available soon!');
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
            marginBottom: 24,
            marginTop: 40,
            marginLeft: 24,
          }}
        >
          <Text style={{ color: "#fff", fontSize: 18, paddingBottom: 7 }}>←</Text>
        </Pressable>
        <ScrollView contentContainerStyle={{ padding: 24, flexGrow: 1, justifyContent: "center" }}>
          <Text style={{ color: "#d5c3ff", fontSize: 20, fontWeight: "700", marginBottom: 30, textAlign: "center" }}>
            Your journey begins here.
          </Text>
          <View style={{ backgroundColor: "#1f0041", borderRadius: 24, padding: 25, gap: 16 }}>
            <Text style={{ color: "#d5c3ff", fontSize: 25, fontWeight: "700", textAlign: "center" }}>
              Start for free
            </Text>
            <Text style={{ color: "#d5c3ff", paddingHorizontal: 22, fontSize: 12 }}>
              Join 12,000+ people building their deep work practice. No credit card needed.
            </Text>

            <TextInput
              placeholder="Choose a username"
              placeholderTextColor="#8a79c6"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              editable={!loading}
              style={{
                backgroundColor: "#240050",
                color: "#fff",
                borderRadius: 14,
                padding: 16,
                fontSize: 16,
              }}
            />
            <TextInput
              placeholder="Enter your email"
              placeholderTextColor="#8a79c6"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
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
            <TextInput
              placeholder="Create a password"
              placeholderTextColor="#8a79c6"
              secureTextEntry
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
              }}
            />
            <Pressable
              onPress={handleSignUp}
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
                <Text style={{ color: "#fff", fontSize: 16, fontWeight: "700" }}>CREATE ACCOUNT</Text>
              )}
            </Pressable>
            <Text style={{ color: "#d5c3ff", fontSize: 14, marginTop: 20, textAlign: "center" }}>
              Already have an account?{" "}
              <Link href="/login">
                <Text style={{ color: "#fff", fontWeight: "700" }}>Login</Text>
              </Link>
            </Text>
            {/* Google Sign Up Button */}
            <Pressable
              onPress={handleGoogleSignUp}
              disabled={loading}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: "#fff",
                borderRadius: 14,
                paddingVertical: 14,
                gap: 10,
                opacity: loading ? 0.5 : 1,
              }}
            >
              {/* Google "G" Logo */}
              <View style={{ width: 20, height: 20 }}>
                <Text style={{ fontSize: 16, fontWeight: "700", color: "#4285F4", lineHeight: 20 }}>G</Text>
              </View>
              <Text style={{ color: "#1a1a1a", fontSize: 15, fontWeight: "600" }}>Continue with Google</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <NavBar />
    </View>
  );
}
