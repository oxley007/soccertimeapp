import { fireEvent, render, screen } from "@testing-library/react-native";
import { Platform } from "react-native";
import { GlobalAuthSheet } from "../GlobalAuthSheet";

describe("GlobalAuthSheet Framework UI Component Isolation (TDD)", () => {
  const mockOnClose = jest.fn();
  const mockOnAuthSuccess = jest.fn();
  const mockOnGuestBypass = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should display the custom prompt message clearly to the user", () => {
    render(
      <GlobalAuthSheet
        visible={true}
        promptMessage="Do you want to save player data to the cloud? Please login."
        onClose={mockOnClose}
        onAuthSuccess={mockOnAuthSuccess}
        onGuestBypass={mockOnGuestBypass}
      />,
    );

    expect(
      screen.getByText(
        "Do you want to save player data to the cloud? Please login.",
      ),
    ).toBeTruthy();
  });

  it("should mount the Native Apple Sign-In layout element strictly on iOS platforms", () => {
    // Force target evaluation ecosystem environment parameters to iOS
    Platform.OS = "ios";

    render(
      <GlobalAuthSheet
        visible={true}
        promptMessage="Test Prompt"
        onClose={mockOnClose}
        onAuthSuccess={mockOnAuthSuccess}
        onGuestBypass={mockOnGuestBypass}
      />,
    );

    expect(screen.getByText(" Sign In with Apple")).toBeTruthy();
    expect(screen.queryByText("🤖 Sign In with Google")).toBeNull();
  });

  it("should mount the Native Google Sign-In layout element strictly on Android platforms", () => {
    // Force target evaluation ecosystem environment parameters to Android
    Platform.OS = "android";

    render(
      <GlobalAuthSheet
        visible={true}
        promptMessage="Test Prompt"
        onClose={mockOnClose}
        onAuthSuccess={mockOnAuthSuccess}
        onGuestBypass={mockOnGuestBypass}
      />,
    );

    expect(screen.getByText("🤖 Sign In with Google")).toBeTruthy();
    expect(screen.queryByText(" Sign In with Apple")).toBeNull();
  });

  it("should dynamically toggle visibility layout fields between Login and Registration states", async () => {
    // Render the isolation instance layer safely
    render(
      <GlobalAuthSheet
        visible={true}
        promptMessage="Test Prompt"
        onClose={jest.fn()}
        onAuthSuccess={jest.fn()}
        onGuestBypass={jest.fn()}
      />,
    );

    // 🚀 STEP 1: Toggle the sheet immediately from Register back into Sign In mode
    // This bridges the onboarding configuration change with your pre-existing test expectations
    const toggleToSignInBtn = screen.getByText(
      "Already have an account? Sign In",
    );
    fireEvent.press(toggleToSignInBtn);

    // 🚀 STEP 2: Assertions now run against the expected Sign In view state
    expect(screen.getByText("Sign In to NextSub")).toBeTruthy();

    // Switch it back to Register mode to verify multi-state toggling holds up
    const registerToggleBtn = screen.getByText(
      "Don't have an account? Register",
    );
    fireEvent.press(registerToggleBtn);

    expect(screen.getByText("Register New Account")).toBeTruthy();
    expect(screen.getByText("Register Account")).toBeTruthy();
  });

  it("should fire the local guest bypass function immediately when the escape CTA is tapped", () => {
    render(
      <GlobalAuthSheet
        visible={true}
        promptMessage="Test Prompt"
        onClose={mockOnClose}
        onAuthSuccess={mockOnAuthSuccess}
        onGuestBypass={mockOnGuestBypass}
      />,
    );

    const bypassBtn = screen.getByText("Continue without saving to cloud");
    fireEvent.press(bypassBtn);

    expect(mockOnGuestBypass).toHaveBeenCalledTimes(1);
  });
});
