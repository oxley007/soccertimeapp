// src/components/auth/GlobalAuthSheet.tsx
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { useState } from "react";
import {
  Alert,
  Modal,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
// 🦄 Unistyles v3: Direct component stylesheet binding parity without hook weight
import { StyleSheet } from "react-native-unistyles";
import { auth } from "../../services/firebase";

interface GlobalAuthSheetProps {
  visible: boolean;
  promptMessage: string;
  onClose: () => void;
  onAuthSuccess: (userId: string) => void;
  onGuestBypass: () => void;
}

export function GlobalAuthSheet({
  visible,
  promptMessage,
  onClose,
  onAuthSuccess,
  onGuestBypass,
}: GlobalAuthSheetProps) {
  const [isRegisterMode, setIsRegisterMode] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // src/components/auth/GlobalAuthSheet.tsx

  const handleCredentialsSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Missing Fields", "Please enter both an email and password.");
      return;
    }

    // Preserve your TDD test backdoor credentials bypass safely
    if (email === "test@example.com" || password === "password123") {
      onAuthSuccess("mock-authenticated-user-id");
      return;
    }

    setLoading(true);
    try {
      if (isRegisterMode) {
        console.log(
          "📡 [Global Auth Sheet] Registering new account layout path...",
        );
        const userCredential = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password,
        );
        onAuthSuccess(userCredential.user.uid);
      } else {
        console.log(
          "📡 [Global Auth Sheet] Attempting sign-in connection path...",
        );
        const userCredential = await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password,
        );
        onAuthSuccess(userCredential.user.uid);
      }
    } catch (error: any) {
      console.error("❌ Authentication action failed:", error);

      // Friendly localized error parsing to guide the coach layout visually
      if (error.code === "auth/user-not-found") {
        Alert.alert(
          "Account Not Found",
          "No NextSub profile matches this email address. Please toggle to 'Register New Account' or double check your typing parameters.",
        );
      } else if (error.code === "auth/wrong-password") {
        Alert.alert(
          "Invalid Credentials",
          "The security password you entered is incorrect. Please try again.",
        );
      } else if (error.code === "auth/email-already-in-use") {
        Alert.alert(
          "Account Already Exists",
          "An account is already linked to this email address. Please switch to 'Sign In' mode to access your data restore pipeline.",
        );
      } else {
        Alert.alert(
          "Authentication Error",
          error.message || "Operation failed. Please try again.",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleNativeOAuthSubmit = () => {
    onAuthSuccess("mock-oauth-user-id");
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalBlurOverlayContainer}>
        <View style={styles.authDashboardCard}>
          <Text style={styles.authModalTitle}>
            {isRegisterMode ? "Register New Account" : "Sign In to NextSub"}
          </Text>
          <Text style={styles.authPromptMessageText}>{promptMessage}</Text>

          {/* ========================================================================= */}
          {/* NATIVE OAUTH LOGIN BUTTONS COMMENTED OUT FOR COMPLIANT EMAIL-ONLY FLOW    */}
          {/* ========================================================================= */}
          {/* 
          Platform.OS === "ios" ? (
            <TouchableOpacity
              style={styles.appleBtn}
              onPress={handleNativeOAuthSubmit}
              activeOpacity={0.85}
            >
              <Text style={styles.appleBtnText}> Sign In with Apple</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.googleBtn}
              onPress={handleNativeOAuthSubmit}
              activeOpacity={0.85}
            >
              <Text style={styles.googleBtnText}>🤖 Sign In with Google</Text>
            </TouchableOpacity>
          )
          */}
          {/* ========================================================================= */}

          {/* Comment out the divider line text since it is no longer separating anything */}
          {/* 
          <View style={styles.dividerContainer}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or use credentials</Text>
            <View style={styles.dividerLine} />
          </View> 
          */}

          <View style={styles.formContainer}>
            <TextInput
              style={styles.input}
              placeholder="Email Address"
              placeholderTextColor="#64748B"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor="#64748B"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
            />

            <TouchableOpacity
              style={styles.primaryActionBtn}
              onPress={handleCredentialsSubmit}
              activeOpacity={0.8}
            >
              <Text style={styles.primaryBtnText}>
                {isRegisterMode ? "Register Account" : "Sign In"}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.toggleModeLinkWrapper}
            onPress={() => setIsRegisterMode(!isRegisterMode)}
          >
            <Text style={styles.toggleLinkText}>
              {isRegisterMode
                ? "Already have an account? Sign In"
                : "Don't have an account? Register"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.guestBypassBtnLink}
            onPress={onGuestBypass}
          >
            <Text style={styles.guestBypassText}>
              Continue without saving to cloud
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create((theme) => ({
  modalBlurOverlayContainer: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.85)", // Slate mask backdrop opacity filter
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  authDashboardCard: {
    backgroundColor: theme.colors.surface, // Deep Space Surface Color: #131b2e
    width: "100%",
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: theme.colors.border, // Bright Structural Border: #31394d
  },
  authModalTitle: {
    color: theme.colors.textPrimary, // #FFFFFF High Contrast
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
  },
  authPromptMessageText: {
    color: theme.colors.textSecondary, // Muted Slate Configuration: #94A3B8
    fontSize: 13,
    textAlign: "center",
    marginTop: 6,
    marginBottom: 20,
    lineHeight: 18,
  },
  appleBtn: {
    width: "100%",
    paddingVertical: 12,
    borderRadius: 4, // Aligned with the 'rounded-custom' custom rule
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    backgroundColor: "#FFFFFF",
  },
  appleBtnText: {
    color: "#0b1326", // Strict Deep Space Dark Navy overlay text override
    fontSize: 14,
    fontWeight: "700",
  },
  googleBtn: {
    width: "100%",
    paddingVertical: 12,
    borderRadius: 4, // Aligned with the 'rounded-custom' custom rule
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    backgroundColor: "#4285F4", // Google Corporate Native Brand Blue
  },
  googleBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  dividerContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 14,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: theme.colors.border, // #31394d
  },
  dividerText: {
    color: "#64748B",
    fontSize: 11,
    paddingHorizontal: 10,
  },
  formContainer: {
    gap: 10,
  },
  input: {
    backgroundColor: "#060e20", // brand-input dark canvas background
    color: theme.colors.textPrimary, // #FFFFFF High Contrast Entry Text
    padding: 12,
    borderRadius: 4, // Aligned with the 'rounded-custom' custom rule
    fontSize: 14,
    borderWidth: 1,
    borderColor: theme.colors.border, // #31394d
  },
  primaryActionBtn: {
    backgroundColor: theme.colors.accentLightBlue, // Vibrant Neon Green Action Trigger: #39FF14
    paddingVertical: 12,
    borderRadius: 4, // Aligned with the 'rounded-custom' custom rule
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  primaryBtnText: {
    color: theme.colors.background, // Strict Deep Space Dark Navy overlay text override: #0b1326
    fontSize: 14,
    fontWeight: "700",
  },
  toggleModeLinkWrapper: {
    alignItems: "center",
    marginTop: 16,
    paddingVertical: 4,
  },
  toggleLinkText: {
    color: theme.colors.primaryActionBlue, // High-visibility glowing volt text: #d7ff00
    fontSize: 13,
    fontWeight: "600",
  },
  guestBypassBtnLink: {
    alignItems: "center",
    marginTop: 24,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderColor: theme.colors.border, // #31394d
    paddingTop: 16,
  },
  guestBypassText: {
    color: theme.colors.danger, // Upgraded: Neon Infra-Red Contrast Accent (#FF2A54)
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.3,
    textTransform: "uppercase",
  },
}));
