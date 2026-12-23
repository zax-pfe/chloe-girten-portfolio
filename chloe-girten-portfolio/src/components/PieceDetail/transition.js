import { gsap } from "gsap";
import { Flip } from "gsap/Flip";

gsap.registerPlugin(Flip);

export { Flip };

// Floating piece -> its Learn more page and back (LearnMore): the panel moves with the title,
// slow enough to follow with the eye. The image between the grid and a piece page moves the same
// way, animated by the browser (view-transitions.css, which repeats these values).
export const PANEL_DURATION = 0.7;
export const PANEL_EASE = "power3.inOut";
// The panel moving alone (the phone menu has the same ease): there is nothing to follow with the
// eye, so it's shorter, starting fast and settling into place.
export const RESIZE_DURATION = 0.6;
export const RESIZE_EASE = "power3.out";
// Content swaps.
export const FADE_DURATION = 0.4;
export const FADE_EASE = "power1.inOut";
// Closing a scrolled piece page: it scrolls back up to its image first, for the image to go
// back into the grid from where it was opened.
export const REWIND_DURATION = 0.3;
export const REWIND_EASE = "power3.inOut";

// Types of the page changes between the grid and a piece page, animated by the browser with
// React's <ViewTransition> (see view-transitions.css). Other page changes have none.
export const PIECE_OPEN = "piece-open";
export const PIECE_CLOSE = "piece-close";

// The image of a piece moves between its grid item and its page (PieceGallery, PieceDetail): same
// name on both. Only letters, digits, "-" and "_" in a name.
export const pieceTransitionName = (id) => `piece-${String(id).replace(/[^\w-]/g, "_")}`;
export const PIECE_SHARE = { [PIECE_OPEN]: "piece-morph", [PIECE_CLOSE]: "piece-morph", default: "none" };

// Flip of a panel (LearnMore, the phone menu): resized instead of scaled, so it keeps its border
// and radius at every step instead of stretching them. Painted again on every frame anyway,
// panels are moved with 2D transforms, which keep them in the page's layers.
// In 3D (GSAP's default while moving), Safari gives them layers of their own for the length of
// the animation only: reallocated on every frame, and swapped back at the end.
export const FLIP_RESIZE = { scale: false, force3D: false };

// Scrolling element of a page (PageWrapper).
export const PAGE_SCROLL_SELECTOR = "[data-page-scroll]";
export const getPageScroll = (element) => element.closest(PAGE_SCROLL_SELECTOR);

// The page panel (Inner), flipped from the panel of the open floating piece (LearnMore).
export const PANEL_FLIP_ID = "panel";
export const getPanel = (element) => element.closest(`[data-flip-id="${PANEL_FLIP_ID}"]`);

// Panel of the open floating piece on the home page (Modal), and its title: its Learn more page
// opens from them and closes back into them (see LearnMore).
export const MODAL_SELECTOR = "[data-piece-modal]";
export const MODAL_TITLE_SELECTOR = "[data-piece-modal-title]";

// Flip state of `element` recorded under another flip id: Flip.from then moves the element that
// has that id from where `element` is, two different elements (the panel of the open floating
// piece and the page panel, see LearnMore).
export function getStateAs(element, id) {
  const ownId = element.getAttribute("data-flip-id");
  element.setAttribute("data-flip-id", id);
  const state = Flip.getState(element);
  if (ownId === null) element.removeAttribute("data-flip-id");
  else element.setAttribute("data-flip-id", ownId);
  return state;
}

// Where the text of `element` starts, from the top left corner of `container`: the top left corner
// of its first letter's box, which spans the whole height of the font whatever the line height.
// Two texts lined up on it share their baseline too, even at different sizes.
// Also the size of the font, and that corner within `element`, to scale the text from it.
export function textOffsetIn(element, container) {
  const box = element.getBoundingClientRect();
  const origin = container.getBoundingClientRect();
  const text = document.createTreeWalker(element, NodeFilter.SHOW_TEXT).nextNode();
  let start;
  if (text?.length) {
    const range = document.createRange();
    range.setStart(text, 0);
    range.setEnd(text, 1);
    start = range.getBoundingClientRect();
  } else {
    // No text: where it would start, inside the border and padding.
    const style = getComputedStyle(element);
    start = {
      left: box.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft),
      top: box.top + parseFloat(style.borderTopWidth) + parseFloat(style.paddingTop),
    };
  }
  return {
    x: start.left - origin.left,
    y: start.top - origin.top,
    fontSize: parseFloat(getComputedStyle(text?.parentElement ?? element).fontSize),
    transformOrigin: `${start.left - box.left}px ${start.top - box.top}px`,
  };
}

// Transform that lays a text (`from`, measured at rest by textOffsetIn) over another one (`to`):
// from the same start, at the same size.
export function textOver(from, to) {
  return {
    x: to.x - from.x,
    y: to.y - from.y,
    scale: to.fontSize / from.fontSize,
    transformOrigin: from.transformOrigin,
  };
}

// GSAP's clock only moves on its ticks (one per frame). An animation created at the end of a
// long task, like React putting a new page in place, starts from a late clock and counts that
// task as already played: it starts with a jump. Created paused (its starting state already
// applied), it is started on the next tick instead, from its first frame.
export function playOnNextTick(animation) {
  const listener = gsap.ticker.add(() => animation.play(), true);
  // Killed before that tick: it must not be started.
  animation.eventCallback("onInterrupt", () => gsap.ticker.remove(listener));
  return animation;
}

// No movement when the user asks for reduced motion.
export function motionDuration(duration) {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : duration;
}
