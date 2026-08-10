// src/app/(tabs)/settings.tsx
import { signOut, User } from "firebase/auth";
import { useEffect, useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
// 🦄 Unistyles v3: Direct component stylesheet binding parity without hooks
import { StyleSheet } from "react-native-unistyles";
import { GlobalAuthSheet } from "../../components/auth/GlobalAuthSheet";
import { HalftimeConfigCard } from "../../components/match/HalftimeConfigCard";
import { MatchMetricsCard } from "../../components/match/MatchMetricsCard";
import { MatchSettingsModal } from "../../components/match/MatchSettingsModal";
import { MonetisationStoreModal } from "../../components/ui/MonetisationStoreModal";
import { auth } from "../../services/firebase";
import { fetchUserCloudSnapshotData } from "../../services/firebaseServices";
import { usePlayerStore } from "../../store/usePlayerStore";

export default function MatchSettingsScreen() {
  const store = usePlayerStore();

  const [storeModalVisible, setStoreModalVisible] = useState<boolean>(false);
  const [authSheetVisible, setAuthSheetVisible] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<User | null>(auth.currentUser);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setCurrentUser(user);
    });
    return unsubscribe;
  }, []);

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

  // src/app/(tabs)/settings.tsx

  const handleSignOutPress = async () => {
    console.log(
      "⚙️ [Settings Dashboard] Invoking secure logout dialog pipeline...",
    );

    // 🚀 Added await keyword to anchor the background execution thread properly
    await store.triggerSecureLogout(async () => {
      try {
        console.log(
          "📡 [Settings Dashboard] User confirmed logout choice. Running Firebase signOut...",
        );
        await signOut(auth);

        Alert.alert(
          "Signed Out",
          "You have disconnected from cloud sync safely.",
        );
      } catch (error) {
        console.error(
          "❌ [Settings Dashboard] Firebase sign-out failed:",
          error,
        );
        Alert.alert("Error", "Failed to sign out cleanly.");
      }
    });
  };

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

        <View style={styles.sectionWrapper}>
          <Text style={styles.sectionLabelText}>Halftime Break Length</Text>
          <HalftimeConfigCard />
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
        {/* --- 🪙 NEXTSUB COIN WALLET & PREMIUM GATEWAY CARD --- */}
        <TouchableOpacity
          style={styles.premiumBalanceCard(isSubscribed)}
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
                  Register to Save Stats to the Cloud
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
          {/* 🎯 THE FIX: Restore the opening element tag with its active handler bindings */}
          <TouchableOpacity
            style={styles.discardButtonBox}
            onPress={handleDiscardPlaygroundPress}
            activeOpacity={0.8}
          >
            <Text style={styles.discardButtonText}>
              ⚠️ Discard Game & Reset Player Positions
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      <MonetisationStoreModal
        visible={storeModalVisible}
        onClose={() => setStoreModalVisible(false)}
      />

      <GlobalAuthSheet
        visible={authSheetVisible}
        promptMessage="Link your NextSub profile to access live cloud history snapshots across multiple active devices."
        onClose={() => setAuthSheetVisible(false)}
        onAuthSuccess={async (uId) => {
          setAuthSheetVisible(false);

          try {
            // 🚀 CAPTURE PRE-EXISTING DATA LAYER PROFILE STATES BEFORE EXECUTION
            const localContextSnapshot = {
              teams: store.teams,
              players: store.players,
              currentTeamId: store.currentTeamId,
            };

            // Pass the captured data state down to prevent data loss on initial signup paths
            const syncPayload = await fetchUserCloudSnapshotData(
              uId,
              localContextSnapshot,
            );

            // Update local storage models seamlessly (preserves current data if cloud was empty)
            await store.restoreUserCloudSession(syncPayload);

            if (syncPayload.isNewUser) {
              // Change text slightly if we migrated existing offline content up
              const migratedLocalData = localContextSnapshot.players.length > 0;
              Alert.alert(
                "Welcome to NextSub!",
                migratedLocalData
                  ? "Your account is active! We have successfully backed up your existing local rosters and players to the cloud."
                  : "Your cloud profile is successfully linked. New matches you track will auto-sync seamlessly from now on!",
              );
            } else {
              Alert.alert(
                "Data Sync Restored",
                "Your offline team roster databases and match histories are completely up to date with your cloud repository profile!",
              );
            }
          } catch (error) {
            Alert.alert(
              "Sync Warning",
              "Authentication succeeded, but local relational databases failed to rehydrate safely.",
            );
          }
        }}
        onGuestBypass={() => setAuthSheetVisible(false)}
      />
    </View>
  );
}

// =======================================================
// 🦄 UPDATED PRODUCTION UNISTYLES V3 STYLESHEET REGISTRY
// =======================================================
const styles = StyleSheet.create((theme) => ({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background, // Deep Space Navy Canvas: #0b1326
  },
  topHeaderTitleBar: {
    backgroundColor: theme.colors.surface, // Deep Space Surface: #131b2e
    paddingTop: Platform.OS === "ios" ? 54 : 40,
    paddingBottom: 16,
    paddingHorizontal: theme.margins.md,
    borderBottomWidth: 1,
    borderColor: theme.colors.border, // Bright Structural Border: #31394d
  },
  headerTitleText: {
    color: theme.colors.textPrimary, // #FFFFFF High Contrast
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  scrollViewCanvas: {
    flex: 1,
  },
  contentContainer: {
    padding: theme.margins.md,
    gap: 20,
    paddingBottom: 120, // Leaves deep padding to clear tab layers cleanly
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
    backgroundColor: theme.colors.surface, // #131b2e Layer Color
    borderRadius: 8,
    padding: 4,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: "hidden",
  },
  premiumBalanceCard: (isSubscribed: boolean) => ({
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    // Safely toggles a glowing Volt Highlight border frame if active pro profile is present
    borderColor: isSubscribed
      ? theme.colors.primaryActionBlue
      : theme.colors.border, // #d7ff00 vs #31394d
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 3,
  }),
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
    color: theme.colors.accentLightBlue, // Vibrant Neon Green Label: #39FF14
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
  },
  proPillBadge: {
    backgroundColor: theme.colors.primaryActionBlue, // High Contrast Volt Access Badge
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  proPillText: {
    color: "#0b1326", // Inverted dark canvas text overlay
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  premiumCardMainHeadline: {
    color: theme.colors.textPrimary, // #FFFFFF
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  premiumCardStatusSubtext: {
    color: theme.colors.textSecondary, // #94A3B8 Muted slate text
    fontSize: 13,
    fontWeight: "500",
    marginTop: 2,
  },
  premiumCardRightAction: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#060e20", // brand-input canvas layer background
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    minWidth: 80,
    gap: 2,
  },
  premiumCardButtonText: {
    color: theme.colors.primaryActionBlue, // Glowing Volt: #d7ff00
    fontWeight: "800",
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  premiumCardArrow: {
    color: theme.colors.accentLightBlue, // Neon Action Green arrow descriptor
    fontWeight: "700",
    fontSize: 14,
  },
  accountConnectPromptCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.primaryActionBlue, // Dashed glowing volt outline trace plugin
    borderStyle: "dashed",
  },
  accountCardLeft: {
    flex: 1,
    gap: 2,
  },
  accountConnectedLabel: {
    color: "#10B981", // Secure operational status green
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  accountDisconnectedLabel: {
    color: theme.colors.alertYellow, // Warning status trace yellow: #EAB308
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  accountEmailDisplay: {
    color: theme.colors.textPrimary,
    fontSize: 15,
    fontWeight: "600",
  },
  accountPromptMainText: {
    color: theme.colors.textPrimary,
    fontSize: 14,
    fontWeight: "700",
  },
  connectCTAButton: {
    backgroundColor: theme.colors.accentLightBlue, // Vibrant Neon Green Trigger: #39FF14
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 4, // Aligned with the 'rounded-custom' custom rule
  },
  connectCTAText: {
    color: "#0b1326", // High-contrast dark text overlay
    fontSize: 12,
    fontWeight: "700",
  },
  discardButtonBox: {
    backgroundColor: "rgba(255, 42, 84, 0.12)", // Soft blend layer matching your new Neon Infra-Red token
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 42, 84, 0.35)",
  },
  discardButtonText: {
    color: theme.colors.danger, // Clean connection to high-visibility Neon Infra-Red: #FF2A54
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  accountProfileCardLayout: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 12,
  },
  accountActionsVerticalColumn: {
    gap: 8,
    alignItems: "flex-end",
  },
  signOutActionButtonRow: {
    backgroundColor: "#060e20", // brand-input canvas background fill
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 4, // Aligned with the 'rounded-custom' custom rule
    borderWidth: 1,
    borderColor: theme.colors.alertYellow, // #EAB308 Warning yellow indicator
    minWidth: 110,
    alignItems: "center",
  },
  signOutTextLabelText: {
    color: theme.colors.alertYellow,
    fontSize: 12,
    fontWeight: "700",
  },
  deleteAccountComplianceRow: {
    backgroundColor: "rgba(255, 42, 84, 0.15)", // Translucent Neon Infra-Red button container
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 4, // Aligned with the 'rounded-custom' custom rule
    borderWidth: 1,
    borderColor: theme.colors.danger, // Strict Neon Infra-Red boundary border: #FF2A54
    minWidth: 110,
    alignItems: "center",
  },
  deleteAccountTextAction: {
    color: theme.colors.danger, // Neon Infra-Red Text: #FF2A54
    fontSize: 12,
    fontWeight: "700",
  },
}));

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
