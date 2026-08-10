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

// Add this to the bottom of src/jest.setup.ts
jest.mock("react-native-purchases", () => {
  return {
    __esModule: true,
    default: {
      configure: jest.fn(),
      getOfferings: jest.fn(() =>
        Promise.resolve({
          current: {
            availablePackages: [
              {
                identifier: "rc.monthly",
                packageType: "MONTHLY",
                product: { identifier: "sub_monthly", priceString: "$4.99" },
              },
              {
                identifier: "bundle_10",
                packageType: "CUSTOM",
                product: { identifier: "tokens_10", priceString: "$2.99" },
              },
              {
                identifier: "bundle_50",
                packageType: "CUSTOM",
                product: { identifier: "tokens_50", priceString: "$9.99" },
              },
            ],
          },
        }),
      ),
      purchasePackage: jest.fn((rcPackage) =>
        Promise.resolve({
          customerInfo: {
            entitlements: {
              active:
                rcPackage.identifier === "rc.monthly"
                  ? { premium_access: { isActive: true } }
                  : {},
            },
          },
        }),
      ),
      getCustomerInfo: jest.fn(() =>
        Promise.resolve({ entitlements: { active: {} } }),
      ),
      addCustomerInfoUpdateListener: jest.fn(() => jest.fn()),
    },
    LOG_LEVEL: { VERBOSE: 0, DEBUG: 1, INFO: 2, WARN: 3, ERROR: 4 },
  };
});

jest.mock("react-native-purchases", () => {
  return {
    __esModule: true,
    default: {
      configure: jest.fn(),
      getOfferings: jest.fn(() =>
        Promise.resolve({
          current: {
            identifier: "default_offering",
            availablePackages: [
              {
                identifier: "rc.monthly",
                packageType: "MONTHLY",
                product: {
                  identifier: "sub_monthly",
                  priceString: "$4.99",
                  title: "Monthly Premium",
                },
              },
              {
                identifier: "bundle_10",
                packageType: "CUSTOM",
                product: {
                  identifier: "tokens_10",
                  priceString: "$2.99",
                  title: "10 Tokens",
                },
              },
              {
                identifier: "bundle_50",
                packageType: "CUSTOM",
                product: {
                  identifier: "tokens_50",
                  priceString: "$9.99",
                  title: "50 Tokens",
                },
              },
            ],
          },
          all: {
            android_only: {
              identifier: "android_only",
              availablePackages: [],
            },
          },
        }),
      ),
      purchasePackage: jest.fn((rcPackage) =>
        Promise.resolve({
          customerInfo: {
            entitlements: {
              active:
                rcPackage.identifier === "rc.monthly"
                  ? {
                      premium_access: {
                        isActive: true,
                        expirationDate: new Date(
                          Date.now() + 3600000,
                        ).toISOString(),
                      },
                    }
                  : {},
            },
          },
        }),
      ),
      // 🌟 UPDATED: Returns a valid structural mock payload that satisfies checkPremiumEntitlement loops
      getCustomerInfo: jest.fn(() =>
        Promise.resolve({
          entitlements: {
            active: {
              premium_access: {
                isActive: true,
                expirationDate: new Date(Date.now() + 86400000).toISOString(), // Valid for 24 hours
              },
            },
          },
        }),
      ),
      restorePurchases: jest.fn(() =>
        Promise.resolve({
          entitlements: {
            active: {
              premium_access: {
                isActive: true,
                expirationDate: new Date(Date.now() + 86400000).toISOString(),
              },
            },
          },
        }),
      ),
      // 🌟 UPDATED: Matches both addition and listener removal steps to clear native heap memory leaks
      addCustomerInfoUpdateListener: jest.fn((callback) => {
        // Instantly execute with a dummy profile pass to satisfy code hydration checks
        callback({
          entitlements: {
            active: {
              premium_access: {
                isActive: true,
                expirationDate: new Date(Date.now() + 86400000).toISOString(),
              },
            },
          },
        });
        return jest.fn(); // Return unsubscribe handle
      }),
      removeCustomerInfoUpdateListener: jest.fn(),
    },
    LOG_LEVEL: { VERBOSE: 0, DEBUG: 1, INFO: 2, WARN: 3, ERROR: 4 },
  };
});

// --- 6. Mock Expo SQLite Native Layer with Global Asynchronous Spy Hooks ---
const mockRunSync = jest.fn((sql?: string, params?: any[]) => ({
  lastInsertRowId: 1,
  changes: 1,
}));
const mockGetAllSync = jest.fn((sql?: string, params?: any[]) => []);

jest.mock("expo-sqlite", () => {
  // Safe asynchronous promise-resolved wrappers mirroring the synchronous behavior
  const mockDbInstance = {
    // Legacy Sync Operations (kept for complete fallback safety)
    execSync: jest.fn(),
    runSync: mockRunSync,
    getAllSync: mockGetAllSync,
    getFirstSync: jest.fn(() => null),

    // Modern Async Operations (Used to fix the TestFlight native crash)
    execAsync: jest.fn(() => Promise.resolve()),
    runAsync: jest.fn((...args) => Promise.resolve(mockRunSync(...args))),
    getAllAsync: jest.fn((...args) => Promise.resolve(mockGetAllSync(...args))),
    getFirstAsync: jest.fn(() => Promise.resolve(null)),

    // Database transactional mock interceptors
    transactionAsync: jest.fn((callback) => {
      const txMock = {
        executeAsync: jest.fn((sql, params) =>
          Promise.resolve(mockRunSync(sql, params)),
        ),
      };
      return callback(txMock);
    }),
  };

  return {
    openDatabaseSync: jest.fn(() => mockDbInstance),
    openDatabaseAsync: jest.fn(() => Promise.resolve(mockDbInstance)),
  };
});

// Expose these mocks globally so individual test files can inspect them easily
(global as any).__sqliteRunSyncMock = mockRunSync;
(global as any).__sqliteGetAllSyncMock = mockGetAllSync;

// Isolate native Sentry crash reporter layer bindings from test runner blocks
jest.mock("@sentry/react-native", () => ({
  init: jest.fn(),
  wrap: jest.fn((component) => component),
  captureException: jest.fn(),
}));

// Isolate Jest test runner environments from real Firebase Authentication network drivers
jest.mock("firebase/auth", () => ({
  getAuth: jest.fn(() => ({
    currentUser: null,
  })),
  signInWithEmailAndPassword: jest.fn(() =>
    Promise.resolve({
      user: { uid: "mock-authenticated-user-id", email: "test@example.com" },
    }),
  ),
  createUserWithEmailAndPassword: jest.fn(() =>
    Promise.resolve({
      user: { uid: "mock-authenticated-user-id", email: "test@example.com" },
    }),
  ),
  signOut: jest.fn(() => Promise.resolve()),
}));

// ====================================================================
// 🧪 PURE VIRTUAL MOCKS TO SHIELD JEST FROM UNISTYLES V3 JSI ENGINES
// ====================================================================

// Mock the Nitro Modules JSI core specification calls cleanly
jest.mock("react-native-nitro-modules", () => {
  return {
    NitroModules: {
      getNativeModule: jest.fn(() => ({
        registerShadowView: jest.fn(),
        unregisterShadowView: jest.fn(),
      })),
      createHybridObject: jest.fn(() => ({
        registerShadowView: jest.fn(),
        unregisterShadowView: jest.fn(),
      })),
    },
  };
});

// Mock the Unistyles compilation layer to return plain tokens instantly
jest.mock("react-native-unistyles", () => {
  return {
    StyleSheet: {
      configure: jest.fn(),
      create: (stylesOrFn: any) => {
        // Automatically inject high-visibility pitch palette tokens when evaluating components
        if (typeof stylesOrFn === "function") {
          return stylesOrFn({
            colors: {
              background: "#0b1326",
              surface: "#131b2e",
              textPrimary: "#FFFFFF",
              textSecondary: "#94A3B8",
              border: "#31394d",
              inputBg: "#060e20",
              accentLightBlue: "#39FF14",
              primaryActionBlue: "#d7ff00",
              alertYellow: "#EAB308",
              featureOrange: "#F97316",
              danger: "#FF2A54",
            },
            margins: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 },
          });
        }
        return stylesOrFn;
      },
    },
    UnistylesRuntime: {
      setTheme: jest.fn(),
      theme: "dark",
      getTheme: jest.fn(() => "dark"),
      hasTheme: jest.fn(() => true),
    },
  };
});

// Add this directly inside your jest.setup.ts to silence vector icon layout alerts
jest.mock("@expo/vector-icons", () => {
  const { View } = require("react-native");
  return {
    Ionicons: View,
    FontAwesome: View,
    MaterialIcons: View,
  };
});

// jest.setup.ts
// Insulate Jest runners from native SDK 53+ push token listeners completely
jest.mock("expo-notifications", () => ({
  addPushTokenListener: jest.fn(() => ({ remove: jest.fn() })),
  removePushTokenListener: jest.fn(),
  getExpoPushTokenAsync: jest.fn(() => Promise.resolve({ data: "mock-token" })),
  requestPermissionsAsync: jest.fn(() =>
    Promise.resolve({ status: "granted" }),
  ),
  getPermissionsAsync: jest.fn(() => Promise.resolve({ status: "granted" })),
  setNotificationHandler: jest.fn(),
  scheduleNotificationAsync: jest.fn(() =>
    Promise.resolve("mock-notification-id"),
  ),
  cancelScheduledNotificationAsync: jest.fn(() => Promise.resolve()),
}));

// jest.setup.ts
// Insulate component testing runners from native device awake state layers cleanly
jest.mock("expo-keep-awake", () => ({
  activateKeepAwakeAsync: jest.fn(() => Promise.resolve()),
  deactivateKeepAwake: jest.fn(),
  useKeepAwake: jest.fn(),
}));
