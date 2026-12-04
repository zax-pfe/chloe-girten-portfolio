import { create } from "zustand";

export const usePieceStore = create((set) => ({
  selectedPiece: null,
  isModalOpen: false,
  openPiece: (piece) => set({ selectedPiece: piece, isModalOpen: true }),
  // Keeps the piece selected until its return animation calls clearPiece.
  closePiece: () => set({ isModalOpen: false }),
  // Not while a piece is open: the one opened meanwhile (from its Learn more page) stays selected.
  clearPiece: () => set((state) => (state.isModalOpen ? state : { selectedPiece: null })),
  // { id, state, titleOffset }: Flip state of the open piece's panel (Modal) and place and size of
  // its title (textOffsetIn) when "Learn more" is clicked, played by the page it opens (LearnMore).
  learnMoreState: null,
  setLearnMoreState: (learnMoreState) => set({ learnMoreState }),
}));

// Hand-off between the pieces grid and a piece page (/pieces/[slug]).
export const usePieceTransitionStore = create((set) => ({
  // { id, state }: Flip state of the clicked grid item, played by the piece page it opens.
  flipState: null,
  setFlipState: (flipState) => set({ flipState }),
  // { id, state, ghost }: Flip state of a closed piece page's image (and panel), played by the
  // grid, which brings the image back into its item.
  returnState: null,
  setReturnState: (returnState) => set({ returnState }),
  // Scroll of the grid when a piece was opened: the grid is back there when the piece closes.
  gridScroll: 0,
  setGridScroll: (gridScroll) => set({ gridScroll }),
  // Set by the close zones and Escape: the piece page goes back to the grid (see PieceDetail).
  isClosing: false,
  requestClose: () => set({ isClosing: true }),
  endClose: () => set({ isClosing: false }),
}));

// Kind of element under the cursor ("piece"...), read by the cursor follower to pick its label or arrow.
export const useCursorStore = create((set) => ({
  hovered: null,
  setHovered: (type) => set({ hovered: type }),
  // Only clears its own type: hover end and hover start of two elements can arrive in any order
  // (framer-motion and React pointer events are not dispatched at the same time).
  clearHovered: (type) => set((state) => (state.hovered === type ? { hovered: null } : state)),
}));

// Last pointer position in the window (kept by the cursor follower), null before the first move.
// Read by CursorTarget for an element that appears under a pointer that doesn't move: the
// browser only sends pointerenter on the next move.
export const lastPointer = { x: null, y: null };

// Max window width (px) of each device mode, from the smallest. Wider windows are "xl".
export const DEVICE_BREAKPOINTS = { phone: 750, m: 1300, l: 1920 };

// Whether the window is in the "phone" device mode, for code that runs in the browser (events,
// effects): read on <html>, where it is from the start (deviceModeScript), before the store has it.
export const isPhoneMode = () => document.documentElement.dataset.device === "phone";

// Device mode from the window width: "phone", "m", "l" or "xl".
// null on the server and during the first render: the width is only known in the browser.
export const useDeviceStore = create(() => ({ deviceMode: null }));

// Device mode of the window, also written on <html> (data-device) for the CSS (see the `device`
// mixin, styles/_device.scss). Self-contained, in plain old JS: also run as is in the page's
// <head>, before it's shown (deviceModeScript).
function applyDeviceMode(breakpoints) {
  var mode = "xl";
  for (var name in breakpoints) {
    if (window.matchMedia("(max-width: " + breakpoints[name] + "px)").matches) {
      mode = name;
      break;
    }
  }
  document.documentElement.setAttribute("data-device", mode);
  return mode;
}

// Script of the page's <head> (layout.js): the CSS has the device mode from the first paint,
// before React and listenDeviceMode run.
export const deviceModeScript = `(${applyDeviceMode})(${JSON.stringify(DEVICE_BREAKPOINTS)});`;

// Keeps the device mode up to date. Returns the function that stops listening.
export function listenDeviceMode() {
  // Media queries only fire when a breakpoint is crossed, not on every pixel of a resize.
  const queries = Object.values(DEVICE_BREAKPOINTS).map((width) => window.matchMedia(`(max-width: ${width}px)`));

  const update = () => useDeviceStore.setState({ deviceMode: applyDeviceMode(DEVICE_BREAKPOINTS) });

  update();
  queries.forEach((media) => media.addEventListener("change", update));
  return () => queries.forEach((media) => media.removeEventListener("change", update));
}
