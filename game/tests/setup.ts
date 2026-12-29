import "@testing-library/jest-dom/vitest";

// jsdom has neither a canvas nor media queries.
HTMLCanvasElement.prototype.getContext = () => null;
window.matchMedia = (query: string) =>
  ({ matches: false, media: query }) as MediaQueryList;
