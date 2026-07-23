export const getFirestore = jest.fn(() => ({}));
export const collection = jest.fn((_db, ...paths) => paths.join("/"));
export const doc = jest.fn((_db, ...paths) => paths.join("/"));

// 👉 Updated factory function returns fresh mock tracing handlers for each test execution sequence
export const writeBatch = jest.fn(() => {
  const mockSet = jest.fn();
  const mockCommit = jest.fn(() => Promise.resolve());

  return {
    set: mockSet,
    commit: mockCommit,
  };
});
