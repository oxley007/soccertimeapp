export const getFirestore = jest.fn();
export const collection = jest.fn();
export const doc = jest.fn();
export const writeBatch = jest.fn(() => ({
  set: jest.fn(),
  commit: jest.fn(() => Promise.resolve()),
}));
