// src/jest.setup.ts
import mockAsyncStorage from "@react-native-async-storage/async-storage/jest/async-storage-mock";

// 1. Core local state persistence layer mock
jest.mock("@react-native-async-storage/async-storage", () => mockAsyncStorage);

// 2. Clear out the Worklets native module completely for node environments
jest.mock("react-native-worklets", () => ({
  createSerializable: (v: any) => v,
  createShareable: (v: any) => v,
  createSynchronizable: (v: any) => v,
  getRuntimeKind: () => "RN",
  isWorkletFunction: () => false,
  Worklets: {
    createRunInJSFn: (fn: Function) => fn,
    createRunInWorkletFn: (fn: Function) => fn,
  },
}));

// 3. Complete stub out of Reanimated to completely bypass its internal crashing code
jest.mock("react-native-reanimated", () => {
  const React = require("react");
  const { View, Text, ScrollView, Image } = require("react-native");

  return {
    __esModule: true,
    default: {
      setGestureState: () => {},
    },
    // Standard mock layout properties for view mounting
    useAnimatedStyle: () => ({}),
    useSharedValue: (initialValue: any) => ({ value: initialValue }),
    withSpring: (value: any) => value,
    withTiming: (value: any) => value,
    runOnJS: (fn: Function) => fn,
    runOnUI: (fn: Function) => fn,
    // Turn base animated components into safe standard view wrappers
    View: View,
    Text: Text,
    ScrollView: ScrollView,
    Image: Image,
  };
});

// 4. Mock out the Gesture Handler wrapper layer
jest.mock("react-native-gesture-handler", () => {
  const React = require("react");
  return {
    Gesture: {
      Pan: () => ({
        onStart: function () {
          return this;
        },
        onUpdate: function () {
          return this;
        },
        onEnd: function () {
          return this;
        },
      }),
    },
    GestureDetector: ({ children }: { children: React.ReactNode }) => children,
  };
});

// --- 5. Mock the custom application Firebase layer using absolute virtual overrides ---
jest.mock(
  "src/services/firebase",
  () => ({
    auth: {
      currentUser: { uid: "mock-authenticated-coach-id" },
      onAuthStateChanged: jest.fn(),
    },
    db: {},
    app: {},
  }),
  { virtual: true },
);

// Intercept variant relative paths across the whole application workspace structure
jest.mock(
  "../services/firebase",
  () => ({
    auth: {
      currentUser: { uid: "mock-authenticated-coach-id" },
      onAuthStateChanged: jest.fn(),
    },
    db: {},
    app: {},
  }),
  { virtual: true },
);

jest.mock(
  "../../services/firebase",
  () => ({
    auth: {
      currentUser: { uid: "mock-authenticated-coach-id" },
      onAuthStateChanged: jest.fn(),
    },
    db: {},
    app: {},
  }),
  { virtual: true },
);
