// src/app/(tabs)/settings.tsx
import { DatabaseDiagnostics } from "@/components/debug/DatabaseDiagnostics";
import { useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { MatchMetricsCard } from "../../components/match/MatchMetricsCard";
import { MatchSettingsModal } from "../../components/match/MatchSettingsModal";
import { MonetisationStoreModal } from "../../components/ui/MonetisationStoreModal"; // 🔌 Import your new premium modal layout
import { usePlayerStore } from "../../store/usePlayerStore";

export default function MatchSettingsScreen() {
  const store = usePlayerStore();

  // ⚡️ State tracking to flag the visibility context of our modal layout engine
  const [storeModalVisible, setStoreModalVisible] = useState<boolean>(false);

  // 🔍 Resolve dependencies from your central Zustand store
  const {
    matchConfig,
    updateMatchConfig,
    players,
    currentTeamId,
    teams,
    tokens,
    isSubscribed,
    resetPlaygroundWithoutSaving, // ➕ Pull the reset action from your updated store interface
  } = store;

  // Resolve team tracking contexts
  const activeTeam = teams.find((t) => t.id === currentTeamId);
  const activeTeamName = activeTeam ? activeTeam.name : "Active Squad";
  const currentTeamPlayers = players.filter((p) => p.teamId === currentTeamId);

  // Invoke store calculation selectors directly
  const targetPlaytime = store.calculateTargetPlaytime();
  const optimalSubGroup = store.suggestedSubGroupSize();
  const rotationInterval = store.calculateRotationInterval();

  // 🟢 FIXED: Receives the discrete numerical parameters to match the modal signature
  const handleApplySettings = (duration: number, fieldPositions: number) => {
    updateMatchConfig({
      matchDuration: duration,
      totalFieldPositions: fieldPositions,
    });
  };

  const handleUpdateSubGroupSizeOverride = (size: number | null) => {
    updateMatchConfig({ subGroupSizeOverride: size });
  };

  // 🔥 Destructive Confirmation Alert to protect ongoing mid-game stats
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

        {/* --- 1. INLINE TACTICAL CONFIGURATOR FORM --- */}
        <View style={styles.sectionWrapper}>
          <Text style={styles.sectionLabelText}>Match time & Format</Text>
          <View style={styles.inlineFormCardBox}>
            <MatchSettingsModal
              matchConfig={matchConfig}
              currentTeamPlayers={currentTeamPlayers}
              onApplySettings={handleApplySettings} // 🟢 Receives variables flawlessly now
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
            hideEditActions={true} // 🟢 Automatically strips out the edit buttons cleanly!
          />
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

      {/* --- 📦 THE INTEGRATED MOUNTED REVENUECAT PAYMENT MODAL INTERRUPT LAYER --- */}
      <MonetisationStoreModal
        visible={storeModalVisible}
        onClose={() => setStoreModalVisible(false)}
        isHardStop={false}
      />

      <Text style={{ color: "#FFF", padding: 16 }}>
        Your Existing Settings Elements...
      </Text>

      {/* 🛡️ Only mounts and runs on your local development machine */}
      {__DEV__ && <DatabaseDiagnostics />}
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
  premiumCardLeft: {
    gap: 4,
  },
  premiumCardStatus: {
    color: "#38BDF8",
    fontSize: 13,
    fontWeight: "600",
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
    borderColor: "#334155", // Subtle default border
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 3,
  },
  premiumActiveCardBorder: {
    borderColor: "#EAB308", // Glow alert yellow when pro status is live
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
    color: "#38BDF8", // Accent light blue subheader label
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
    color: "#94A3B8", // Soft slate grey for readable explanations
    fontSize: 13,
    fontWeight: "500",
    marginTop: 2,
  },
  premiumCardRightAction: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0F172A", // Dark contrast cut-out button box
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#293548",
    minWidth: 80,
    gap: 2,
  },
  premiumCardButtonText: {
    color: "#EAB308", // Highlight yellow action text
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
  /* ➕ ADDED: Danger Zone Button Styling matches deep-dark UI profiles */
  discardButtonBox: {
    backgroundColor: "#1E1B4B", // Midnight Burgundy tint variant
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#991B1B", // Dark Crimson outline
  },
  discardButtonText: {
    color: "#FCA5A5", // Soft Rose text for readability against dark backgrounds
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
});
