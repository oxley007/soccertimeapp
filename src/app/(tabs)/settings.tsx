// src/app/(tabs)/settings.tsx
import { signOut, User } from "firebase/auth";
import { useEffect, useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { GlobalAuthSheet } from "../../components/auth/GlobalAuthSheet"; // ✅ Integrated identity gate sheet
import { MatchMetricsCard } from "../../components/match/MatchMetricsCard";
import { MatchSettingsModal } from "../../components/match/MatchSettingsModal";
import { MonetisationStoreModal } from "../../components/ui/MonetisationStoreModal"; // ✅ Integrated storefront modal
import { auth } from "../../services/firebase"; // ✅ Hook up client auth SDK instance
import { usePlayerStore } from "../../store/usePlayerStore";

export default function MatchSettingsScreen() {
  const store = usePlayerStore();

  // ⚡️ Modal presentation layout state handles
  const [storeModalVisible, setStoreModalVisible] = useState<boolean>(false);
  const [authSheetVisible, setAuthSheetVisible] = useState<boolean>(false);

  // ⚡️ Track live authenticated user session state changes cleanly
  const [currentUser, setCurrentUser] = useState<User | null>(auth.currentUser);

  // Synchronise identity states securely with Firebase token registers
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setCurrentUser(user);
    });
    return unsubscribe;
  }, []);

  // 🔍 Resolve metrics configuration contexts from Zustand store
  const {
    matchConfig,
    updateMatchConfig,
    players,
    currentTeamId,
    teams,
    tokens,
    isSubscribed,
    resetPlaygroundWithoutSaving,
  } = store;

  const activeTeam = teams.find((t) => t.id === currentTeamId);
  const activeTeamName = activeTeam ? activeTeam.name : "Active Squad";
  const currentTeamPlayers = players.filter((p) => p.teamId === currentTeamId);

  const targetPlaytime = store.calculateTargetPlaytime();
  const optimalSubGroup = store.suggestedSubGroupSize();
  const rotationInterval = store.calculateRotationInterval();

  const handleApplySettings = (duration: number, fieldPositions: number) => {
    updateMatchConfig({
      matchDuration: duration,
      totalFieldPositions: fieldPositions,
    });
  };

  const handleUpdateSubGroupSizeOverride = (size: number | null) => {
    updateMatchConfig({ subGroupSizeOverride: size });
  };

  const handleDiscardPlaygroundPress = () => {
    Alert.alert(
      "Discard Match Data?",
      "Are you sure? This will wipe the active timer, on-field coordinates, and player session minutes. No data will be written to SQLite or Firebase.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Discard & Reset",
          style: "destructive",
          onPress: () => resetPlaygroundWithoutSaving(),
        },
      ],
    );
  };

  // 🚪 Procedural Sign Out Confirmation Alert Handler
  const handleSignOutPress = () => {
    Alert.alert(
      "Sign Out Account",
      "Are you sure you want to log out of your NextSub account? Your local settings will remain safe, but cloud synchronization will pause.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign Out",
          style: "destructive",
          onPress: async () => {
            try {
              await signOut(auth);
              Alert.alert(
                "Signed Out",
                "You have disconnected from cloud sync safely.",
              );
            } catch (error) {
              Alert.alert("Error", "Failed to sign out cleanly.");
            }
          },
        },
      ],
    );
  };

  // ⚠️ Hard-Stop Permanent Cloud Account Deletion Handler (App Store Compliant)
  const handleDeleteAccountPress = () => {
    Alert.alert(
      "🔴 PERMANENTLY DELETE ACCOUNT?",
      "WARNING: This action cannot be undone. This will instantly erase your user identity record from our authentication console and delete your associated cloud database sync logs.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete My Account",
          style: "destructive",
          onPress: async () => {
            try {
              const user = auth.currentUser;
              if (user) {
                // Delete user instance directly out from Firebase registers
                await user.delete();
                Alert.alert(
                  "Account Purged",
                  "Your identity credentials have been completely erased from NextSub.",
                );
              }
            } catch (error: any) {
              console.error("Account erasure failed:", error);
              if (error.code === "auth/requires-recent-login") {
                Alert.alert(
                  "Re-authentication Required",
                  "For high-security operations, you must log out and sign back in immediately before executing an account deletion pass.",
                );
              } else {
                Alert.alert(
                  "Deletion Error",
                  "Failed to purge database records. Please try again.",
                );
              }
            }
          },
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      {/* --- PREMIUM STATIC TOP TITLE BRAND BAR --- */}
      <View style={styles.topHeaderTitleBar}>
        <Text style={styles.headerTitleText}>⚙️ Match Configuration</Text>
      </View>

      <ScrollView
        style={styles.scrollViewCanvas}
        contentContainerStyle={styles.contentContainer}
      >
        {/* --- 1. INLINE TACTICAL CONFIGURATOR FORM --- */}
        <View style={styles.sectionWrapper}>
          <Text style={styles.sectionLabelText}>Match time & Format</Text>
          <View style={styles.inlineFormCardBox}>
            <MatchSettingsModal
              matchConfig={matchConfig}
              currentTeamPlayers={currentTeamPlayers}
              onApplySettings={handleApplySettings}
              onUpdateSubGroupSizeOverride={handleUpdateSubGroupSizeOverride}
              onClose={() => {}}
            />
          </View>
        </View>

        {/* --- 2. METRICS VISUALISATION CARD --- */}
        <View style={styles.sectionWrapper}>
          <Text style={styles.sectionLabelText}>Game Format Overview</Text>
          <MatchMetricsCard
            teamName={activeTeamName}
            matchConfig={matchConfig}
            currentTeamPlayers={currentTeamPlayers}
            targetPlaytime={targetPlaytime}
            optimalSubGroup={optimalSubGroup}
            rotationInterval={rotationInterval}
            onToggleGoalie={() =>
              updateMatchConfig({
                includeGoalie: !matchConfig.includeGoalie,
              })
            }
            onOpenSettings={() => {}}
            renderSettingsDropdown={null}
            hideEditActions={true}
          />
        </View>

        {/* --- 🪙 UPGRADED: NEXTSUB COIN WALLET & PREMIUM GATEWAY CARD --- */}
        <TouchableOpacity
          style={[
            styles.premiumBalanceCard,
            isSubscribed && styles.premiumActiveCardBorder,
          ]}
          onPress={() => setStoreModalVisible(true)}
          activeOpacity={0.7}
        >
          <View style={styles.premiumCardLeftColumn}>
            <View style={styles.badgeRow}>
              <Text style={styles.premiumCardTitle}>NEXTSUB PREMIUM STORE</Text>
              {isSubscribed && (
                <View style={styles.proPillBadge}>
                  <Text style={styles.proPillText}>PRO ACCESS</Text>
                </View>
              )}
            </View>

            <Text style={styles.premiumCardMainHeadline}>
              {isSubscribed
                ? "Unlimited Lineups Unlocked"
                : "Powering Tactical Substitutions"}
            </Text>

            <Text style={styles.premiumCardStatusSubtext}>
              {isSubscribed
                ? "🌟 Enjoy absolute zero-friction match generation tracking"
                : `🪙 Current Wallet Balance: ${tokens} Strategy Credits`}
            </Text>
          </View>

          <View style={styles.premiumCardRightAction}>
            <Text style={styles.premiumCardButtonText}>
              {isSubscribed ? "Manage" : "Top Up"}
            </Text>
            <Text style={styles.premiumCardArrow}>→</Text>
          </View>
        </TouchableOpacity>

        {/* --- 🔐 ACCOUNT SECURITY & APP STORE COMPLIANCE OPERATIONS --- */}
        <View style={styles.sectionWrapper}>
          <Text style={styles.sectionLabelText}>Cloud Stats Storage</Text>
          {currentUser ? (
            <View style={styles.accountProfileCardLayout}>
              <View style={styles.accountCardLeft}>
                <Text style={styles.accountConnectedLabel}>
                  🔒 SECURELY REGISTERED AS
                </Text>
                <Text style={styles.accountEmailDisplay}>
                  {currentUser.email}
                </Text>
              </View>

              <View style={styles.accountActionsVerticalColumn}>
                <TouchableOpacity
                  style={styles.signOutActionButtonRow}
                  onPress={handleSignOutPress}
                  activeOpacity={0.8}
                >
                  <Text style={styles.signOutTextLabelText}>Sign Out</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.deleteAccountComplianceRow}
                  onPress={handleDeleteAccountPress}
                  activeOpacity={0.8}
                >
                  <Text style={styles.deleteAccountTextAction}>
                    Delete Account
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.accountConnectPromptCard}
              onPress={() => setAuthSheetVisible(true)}
              activeOpacity={0.85}
            >
              <View style={styles.accountCardLeft}>
                <Text style={styles.accountDisconnectedLabel}>
                  ⚠️ FREE CLOUD STORAGE
                </Text>
                <Text style={styles.accountPromptMainText}>
                  Regsiter to Save Stats to the Cloud
                </Text>
              </View>
              <View style={styles.connectCTAButton}>
                <Text style={styles.connectCTAText}>Register Account</Text>
              </View>
            </TouchableOpacity>
          )}
        </View>

        {/* --- 3. DESTRUCTIVE EMERGENCY RESET CONTROLS --- */}
        <View style={styles.sectionWrapper}>
          <Text style={styles.sectionLabelText}>Danger Zone</Text>
          <TouchableOpacity
            style={styles.discardButtonBox}
            onPress={handleDiscardPlaygroundPress}
            activeOpacity={0.8}
          >
            <Text style={styles.discardButtonText}>
              ⚠️ Discard Game & Reset Playground
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* --- MOUNTED OVERLAY DRAWER MODULE LINKS --- */}
      <MonetisationStoreModal
        visible={storeModalVisible}
        onClose={() => setStoreModalVisible(false)}
      />

      <GlobalAuthSheet
        visible={authSheetVisible}
        promptMessage="Link your NextSub profile to access live cloud history snapshots across all multiple active devices."
        onClose={() => setAuthSheetVisible(false)}
        onAuthSuccess={(uId) => {
          setAuthSheetVisible(false);
          Alert.alert(
            "Success",
            "Profile successfully linked to the NextSub Cloud pipeline!",
          );
        }}
        onGuestBypass={() => setAuthSheetVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0F172A",
  },
  topHeaderTitleBar: {
    backgroundColor: "#1E293B",
    paddingTop: Platform.OS === "ios" ? 54 : 40,
    paddingBottom: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderColor: "#334155",
  },
  headerTitleText: {
    color: "#F8FAFC",
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  scrollViewCanvas: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    gap: 20,
    paddingBottom: 120,
  },
  sectionWrapper: {
    gap: 8,
  },
  sectionLabelText: {
    color: "#64748B",
    fontSize: 14,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    paddingLeft: 4,
  },
  inlineFormCardBox: {
    backgroundColor: "#1E293B",
    borderRadius: 8,
    padding: 4,
    borderWidth: 1,
    borderColor: "#293548",
    overflow: "hidden",
  },
  premiumBalanceCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#1E293B",
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: "#334155",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 3,
  },
  premiumActiveCardBorder: {
    borderColor: "#EAB308",
  },
  premiumCardLeftColumn: {
    flex: 1,
    gap: 4,
    paddingRight: 12,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  premiumCardTitle: {
    color: "#38BDF8",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
  },
  proPillBadge: {
    backgroundColor: "#EAB308",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  proPillText: {
    color: "#0F172A",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  premiumCardMainHeadline: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  premiumCardStatusSubtext: {
    color: "#94A3B8",
    fontSize: 13,
    fontWeight: "500",
    marginTop: 2,
  },
  premiumCardRightAction: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0F172A",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#293548",
    minWidth: 80,
    gap: 2,
  },
  premiumCardButtonText: {
    color: "#EAB308",
    fontWeight: "800",
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  premiumCardArrow: {
    color: "#38BDF8",
    fontWeight: "700",
    fontSize: 14,
  },
  accountProfileCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#1E293B",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#334155",
  },
  accountConnectPromptCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#1E293B",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#38BDF8",
    borderStyle: "dashed",
  },
  accountCardLeft: {
    flex: 1,
    gap: 2,
  },
  accountConnectedLabel: {
    color: "#10B981",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  accountDisconnectedLabel: {
    color: "#F59E0B",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  accountEmailDisplay: {
    color: "#F8FAFC",
    fontSize: 15,
    fontWeight: "600",
  },
  accountPromptMainText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  signOutBtnRow: {
    backgroundColor: "#7F1D1D",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#EF4444",
  },
  signOutTextAction: {
    color: "#FEE2E2",
    fontSize: 12,
    fontWeight: "700",
  },
  connectCTAButton: {
    backgroundColor: "#0284C7",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  connectCTAText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  discardButtonBox: {
    backgroundColor: "#1E1B4B",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#991B1B",
  },
  discardButtonText: {
    color: "#FCA5A5",
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  accountProfileCardLayout: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#1E293B",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#334155",
    gap: 12,
  },
  accountActionsVerticalColumn: {
    gap: 8,
    alignItems: "flex-end",
  },
  signOutActionButtonRow: {
    backgroundColor: "#1E293B",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#EAB308", // Highlight yellow token trace
    minWidth: 110,
    alignItems: "center",
  },
  signOutTextLabelText: {
    color: "#EAB308",
    fontSize: 12,
    fontWeight: "700",
  },
  deleteAccountComplianceRow: {
    backgroundColor: "#7F1D1D", // Dark burgundy background element profile
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#EF4444", // Deep red token frame
    minWidth: 110,
    alignItems: "center",
  },
  deleteAccountTextAction: {
    color: "#FEE2E2", // Soft pastel rose link tone
    fontSize: 12,
    fontWeight: "700",
  },
});

/* --- 📦 THE INTEGRATED MOUNTED REVENUECAT PAYMENT MODAL INTERRUPT LAYER --- */

/*
<MonetisationStoreModal
visible={storeModalVisible}
onClose={() => setStoreModalVisible(false)}
isHardStop={false}
/>

<Text style={{ color: "#FFF", padding: 16 }}>
Your Existing Settings Elements...
</Text>

{/* 🛡️ Only mounts and runs on your local development machine }
{__DEV__ && <DatabaseDiagnostics />}
*/
