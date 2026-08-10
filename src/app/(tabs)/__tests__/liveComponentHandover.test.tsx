import { fireEvent, render, screen } from "@testing-library/react-native";
import { usePlayerStore } from "../../../store/usePlayerStore";
import LiveMatchCenterScreen from "../live";

// ====================================================================
// 🚀 FIXED SPRINT SUB-COMPONENT LAYOUT INTERCEPTORS
// ====================================================================

// 1. Prefix local fallback components with "Mock" to satisfy out-of-scope Babel validations
const MockHeader = () => {
  const React = require("react");
  return React.createElement("View", { testID: "mock-header" });
};

const MockPitch = () => {
  const React = require("react");
  return React.createElement("View", { testID: "mock-pitch" });
};

jest.mock("../../../components/live/LiveMatchHeader", () => ({
  LiveMatchHeader: () => {
    const React = require("react");
    return React.createElement("View", { testID: "mock-header" });
  },
}));

jest.mock("../../../components/live/TacticalMatchPitch", () => ({
  TacticalMatchPitch: () => {
    const React = require("react");
    return React.createElement("View", { testID: "mock-pitch" });
  },
}));

jest.mock("../../../components/live/LiveMatchNextSubPanel", () => {
  const React = require("react");
  const { View } = require("react-native");
  return {
    LiveMatchNextSubPanel: React.forwardRef((props: any, ref: any) =>
      React.createElement(View, { testID: "mock-sub-panel" }),
    ),
  };
});

jest.mock("../../../components/match/PostGameSummaryModal", () => ({
  PostGameSummaryModal: ({ visible }: { visible: boolean }) => {
    const React = require("react");
    return visible
      ? React.createElement("Text", null, "Post-Game Performance Summary")
      : null;
  },
}));

jest.mock("../../../components/ui/MonetisationStoreModal", () => ({
  MonetisationStoreModal: () => null,
}));

jest.mock("../../../components/auth/GlobalAuthSheet", () => ({
  GlobalAuthSheet: () => null,
}));

// 🦄 COMPLETE SELF-CONTAINED JEST MOCK FOR UNISTYLES V3 (Zero Native File Evaluation)
jest.mock("react-native-unistyles", () => {
  return {
    StyleSheet: {
      configure: jest.fn(),
      create: (stylesFactory: any) => {
        const mockTheme = {
          colors: {
            background: "#0b1326",
            surface: "#131b2e",
            textPrimary: "#FFFFFF",
            textSecondary: "#94A3B8",
            border: "#31394d",
            inputBg: "#060e20",
            primaryActionBlue: "#d7ff00",
            accentLightBlue: "#39FF14",
            alertYellow: "#EAB308",
            featureOrange: "#F97316",
            danger: "#ef4444",
          },
          margins: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 },
        };
        const styles =
          typeof stylesFactory === "function"
            ? stylesFactory(mockTheme)
            : stylesFactory;
        return new Proxy(styles, {
          get: (target, prop) => {
            if (typeof target[prop] === "function") {
              return target[prop];
            }
            return target[prop] || {};
          },
        });
      },
    },
    UnistylesRuntime: {
      setTheme: jest.fn(),
      hasBreakpoint: jest.fn(() => false),
      get breakpoint() {
        return "xs";
      },
      get themeName() {
        return "dark";
      },
    },
    useUnistyles: () => ({
      theme: {
        colors: {
          background: "#0b1326",
          surface: "#131b2e",
          textPrimary: "#FFFFFF",
          textSecondary: "#94A3B8",
          border: "#31394d",
          inputBg: "#060e20",
          primaryActionBlue: "#d7ff00",
          accentLightBlue: "#39FF14",
          alertYellow: "#EAB308",
          featureOrange: "#F97316",
          danger: "#ef4444",
        },
        margins: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 },
      },
      breakpoint: "xs",
    }),
  };
});

// Completely suppress C++ dependency checks for node environments
jest.mock("react-native-nitro-modules", () => ({
  NitroModules: {
    createHybridObject: jest.fn(() => ({})),
  },
}));

// Mock the external analytics tracking wrapper
jest.mock("../../../services/analytics", () => ({
  analyticsService: {
    trackEvent: jest.fn(),
  },
}));

// Mock the timer hook definition
jest.mock("../../../hooks/useLiveMatchTimer", () => ({
  useLiveMatchTimer: () => ({
    isMatchTimerFinished: true,
  }),
}));

describe("Live Match Center UI Integration & Game Handover Lifecycle", () => {
  beforeEach(() => {
    usePlayerStore.getState().resetStore();
    usePlayerStore.getState().addTeam("U12 Thunder");
    const activeTeams = usePlayerStore.getState().teams;
    if (activeTeams.length > 0) {
      usePlayerStore.getState().setCurrentTeam(activeTeams[0].id);
    }
  });

  it("should conceal the Finish Game CTA during normal mid-game active intervals", () => {
    // Override the mock hook behavior locally for active mid-game states
    require("../../../hooks/useLiveMatchTimer").useLiveMatchTimer = () => ({
      isMatchTimerFinished: false,
    });

    usePlayerStore.setState({
      liveMatch: {
        activeMatchId: "mock-active-game-id",
        isActive: true,
        elapsedSeconds: 600,
        currentPeriod: 1,
        intermissionActive: false,
        intermissionElapsedSeconds: 0,
        homeScore: 0,
        awayScore: 0,
        lastTimestamp: null,
      },
      matchConfig: {
        matchDuration: 40,
        totalFieldPositions: 7,
        includeGoalie: true,
        subGroupSizeOverride: null,
        remindersEnabled: false,
        halftimeDuration: 300,
      },
    });

    render(<LiveMatchCenterScreen />);
    const finishBtn = screen.queryByText("🏁 FINISH GAME & VIEW STATS");
    expect(finishBtn).toBeNull();
  });

  it("should show the Finish Game CTA at full-time end-state and trigger summary dashboard on tap", async () => {
    const totalDurationSeconds = 40 * 60;

    // Explicitly enforce completion state rules
    require("../../../hooks/useLiveMatchTimer").useLiveMatchTimer = () => ({
      isMatchTimerFinished: true,
    });

    usePlayerStore.setState({
      liveMatch: {
        activeMatchId: "mock-active-game-id",
        isActive: false,
        elapsedSeconds: totalDurationSeconds,
        currentPeriod: 2,
        intermissionActive: false,
        intermissionElapsedSeconds: 0,
        homeScore: 0,
        awayScore: 0,
        lastTimestamp: null,
      },
      matchConfig: {
        matchDuration: 40,
        totalFieldPositions: 7,
        includeGoalie: true,
        subGroupSizeOverride: null,
        remindersEnabled: false,
        halftimeDuration: 300,
      },
    });

    render(<LiveMatchCenterScreen />);
    const finishBtn = screen.getByText("🏁 FINISH GAME & VIEW STATS");
    expect(finishBtn).toBeTruthy();

    fireEvent.press(finishBtn);
    const modalTitle = screen.getByText("Post-Game Performance Summary");
    expect(modalTitle).toBeTruthy();
  });
});
