import { fireEvent, render, screen } from "@testing-library/react-native";
import { usePlayerStore } from "../../../store/usePlayerStore";
import LiveMatchCenterScreen from "../live";

// Mock the external analytics tracking wrapper
jest.mock("../../../services/analytics", () => ({
  analyticsService: {
    trackEvent: jest.fn(),
  },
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
    usePlayerStore.setState({
      liveMatch: {
        activeMatchId: "mock-active-game-id",
        isActive: true,
        elapsedSeconds: 600, // 10 minutes elapsed
        currentPeriod: 1,
        intermissionActive: false,
        intermissionElapsedSeconds: 0,
      },
    });

    render(<LiveMatchCenterScreen />);

    // The finish game action element must not exist on-screen mid-game
    const finishBtn = screen.queryByText("🏁 FINISH GAME & VIEW STATS");
    expect(finishBtn).toBeNull();
  });

  it("should show the Finish Game CTA at full-time end-state and trigger summary dashboard on tap", async () => {
    const totalDurationSeconds = 40 * 60; // 2400 seconds

    usePlayerStore.setState({
      liveMatch: {
        activeMatchId: "mock-active-game-id",
        isActive: false,
        elapsedSeconds: totalDurationSeconds,
        currentPeriod: 2,
        intermissionActive: false,
        intermissionElapsedSeconds: 0,
      },
    });

    render(<LiveMatchCenterScreen />);

    // Assert SR-1: Dynamic button trigger displays perfectly at full-time
    const finishBtn = screen.getByText("🏁 FINISH GAME & VIEW STATS");
    expect(finishBtn).toBeTruthy();

    // Act: Tap button to activate SR-3 dashboard panel visibility
    fireEvent.press(finishBtn);

    // Assert SR-3: Overview container title text shows up successfully
    const modalTitle = screen.getByText("Post-Game Performance Summary");
    expect(modalTitle).toBeTruthy();
  });
});
