type Listener = () => void;
const listeners = new Set<Listener>();

export const bannerInteractionEmitter = {
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  triggerReveal() {
    listeners.forEach((listener) => listener());
  },
};
