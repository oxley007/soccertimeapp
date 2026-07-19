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

  it("should dynamically toggle visibility layout fields between Login and Registration states", () => {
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

    // Default configuration should display Login heading context
    expect(screen.getByText("Sign In to NextSub")).toBeTruthy();
    const registerToggleBtn = screen.getByText(
      "Don't have an account? Register",
    );

    // Act: Toggle the form selection container state
    fireEvent.press(registerToggleBtn);

    // Form elements must immediately adjust structural titles
    expect(screen.getByText("Register New Account")).toBeTruthy();
    expect(screen.getByText("Already have an account? Sign In")).toBeTruthy();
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
