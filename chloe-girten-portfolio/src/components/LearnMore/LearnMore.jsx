"use client";

// Loads straight from the Sanity image CDN at the size next/image asks for.
import { Image } from "next-sanity/image";
import { useEffect, useLayoutEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { gsap } from "gsap";
import { usePieceStore, usePieceTransitionStore } from "@/store/store";
import {
  FADE_DURATION,
  FADE_EASE,
  Flip,
  FLIP_RESIZE,
  getPanel,
  MODAL_SELECTOR,
  MODAL_TITLE_SELECTOR,
  motionDuration,
  PANEL_DURATION,
  PANEL_EASE,
  playOnNextTick,
  textOffsetIn,
  textOver,
} from "../PieceDetail/transition";
import CursorTarget from "../CursorTarget/CursorTarget";
import PieceInfo from "../PieceDetail/PieceInfo";
// Same design as the page of a piece of the grid.
import styles from "../PieceDetail/style.module.scss";

// Panel width at the largest screens: 4 of 8 columns.
const IMAGE_SIZES = "50vw";

// Learn more page of a floating piece: its other views one under the other, then its details.
// The piece stays open in the background meanwhile.
// Opened with "Learn more", its panel grows from the piece's small panel (Modal) while the title
// goes up with it and the images fade in; the year and "Learn more" fade out in the small panel.
// Reached another way, the page fades in and the piece opens in the background.
export default function LearnMore({ piece }) {
  const router = useRouter();
  const isClosing = usePieceTransitionStore((state) => state.isClosing);
  const requestClose = usePieceTransitionStore((state) => state.requestClose);
  const endClose = usePieceTransitionStore((state) => state.endClose);

  const rootRef = useRef(null);
  const titleRef = useRef(null);
  const moreRef = useRef(null);
  // State of the small panel taken from the store on the first run. Kept here because React runs
  // the effect twice in development (Strict Mode), and the second run must animate too.
  const flipRef = useRef(undefined);
  // The opening: closing waits for its end.
  const openingRef = useRef(null);

  // Opening, before paint. The title and the rest are hidden in CSS until revealed here.
  useLayoutEffect(() => {
    const title = titleRef.current;
    const more = moreRef.current;
    if (flipRef.current === undefined) {
      const { learnMoreState, setLearnMoreState } = usePieceStore.getState();
      // Only the state of this piece's panel: another one, left over, is ignored.
      flipRef.current = learnMoreState?.id === piece.id ? learnMoreState : null;
      setLearnMoreState(null);
    }
    const flip = flipRef.current;

    const context = gsap.context(() => {
      if (flip) {
        const panel = getPanel(rootRef.current);
        const duration = motionDuration(PANEL_DURATION);
        // Where the title ends up in the panel, measured before Flip moves the panel.
        const titleEnd = textOffsetIn(title, panel);
        // Every starting state is applied now, before paint; the movement starts on the next tick.
        const timeline = gsap.timeline({ paused: true });
        // From the small panel to the tall portrait one, resized (see FLIP_RESIZE).
        timeline.add(Flip.from(flip.state, { targets: panel, ...FLIP_RESIZE, duration, ease: PANEL_EASE }), 0);
        // The title starts where it was in the small panel, at its smaller size there, and goes up
        // with the top of the panel to its place at the top of the page, growing to its own size.
        const { transformOrigin, ...titleStart } = textOver(titleEnd, flip.titleOffset);
        gsap.set(title, { autoAlpha: 1, transformOrigin });
        timeline.fromTo(title, titleStart, { x: 0, y: 0, scale: 1, duration, ease: PANEL_EASE }, 0);
        // Meanwhile, the images fade in.
        timeline.to(more, { autoAlpha: 1, duration: motionDuration(FADE_DURATION), ease: FADE_EASE }, 0);
        openingRef.current = playOnNextTick(timeline);
      } else {
        // Reached another way (link, back/forward): everything fades in. When the panel has to
        // resize first, Inner keeps the whole page hidden until it's done.
        gsap.fromTo(
          [title, more],
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: motionDuration(FADE_DURATION), ease: FADE_EASE },
        );
      }
    });
    return () => {
      openingRef.current = null;
      context.revert();
    };
  }, [piece.id]);

  // Reached another way: the piece opens in the background, as if it had been clicked. On the next
  // tick, once the floating pieces have been drawn where they are: it goes back there when closed.
  useEffect(() => {
    const { isModalOpen, selectedPiece, openPiece } = usePieceStore.getState();
    if (isModalOpen && selectedPiece?.id === piece.id) return;
    const open = () => openPiece(piece);
    gsap.ticker.add(open, true);
    return () => gsap.ticker.remove(open);
  }, [piece]);

  // Closing (close zones, Escape): back to the open piece. The panel goes back into its small
  // panel and the title back to its place there, while the rest of the page fades out. Then the
  // home page: the small panel is in its place, its year and "Learn more" fade back in (Modal).
  useEffect(() => {
    if (!isClosing) return;
    let timeline = null;
    let cancelled = false;
    const close = () => {
      if (cancelled) return;
      const modal = document.querySelector(MODAL_SELECTOR);
      // No small panel to go back into: straight back home.
      if (!modal) {
        router.push("/");
        return;
      }
      const panel = getPanel(rootRef.current);
      const title = titleRef.current;
      const titleStart = textOffsetIn(title, panel);
      const titleEnd = textOffsetIn(modal.querySelector(MODAL_TITLE_SELECTOR), modal);
      const { transformOrigin, x, y, scale } = textOver(titleStart, titleEnd);
      const duration = motionDuration(PANEL_DURATION);

      timeline = gsap.timeline({ paused: true, onComplete: () => router.push("/") });
      // Resized into the small panel (see FLIP_RESIZE).
      timeline.add(Flip.fit(panel, modal, { ...FLIP_RESIZE, duration, ease: PANEL_EASE }), 0);
      // Down with the top of the panel, to where the small panel's title is, shrinking to its size.
      gsap.set(title, { transformOrigin });
      timeline.to(title, { x: `+=${x}`, y: `+=${y}`, scale, duration, ease: PANEL_EASE }, 0);
      timeline.to(moreRef.current, { autoAlpha: 0, duration: motionDuration(FADE_DURATION), ease: FADE_EASE }, 0);
      playOnNextTick(timeline);
    };

    // Still opening: closes once it's done.
    const opening = openingRef.current;
    if (opening && opening.progress() < 1) opening.eventCallback("onComplete", close);
    else close();
    return () => {
      cancelled = true;
      timeline?.kill();
    };
  }, [isClosing, router]);

  useEffect(() => endClose, [endClose]);

  // The home page is ready by the time the page is closed.
  useEffect(() => {
    router.prefetch("/");
  }, [router]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") requestClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [requestClose]);

  return (
    // The whole page: shows "scroll v" next to the cursor while hovered.
    <CursorTarget as="article" type="scroll" className={styles.pieceDetail} ref={rootRef}>
      {/* Stays at the top of the panel, over the images, while the page scrolls. */}
      <div className={styles.titleBar}>
        <h2 className={styles.title} ref={titleRef}>
          {piece.title}
        </h2>
      </div>

      <div className={styles.more} ref={moreRef}>
        {/* The other views of the piece, in the studio order. The first one is seen right away. */}
        {piece.gallery.map((image, index) => (
          <Image
            key={image.key}
            src={image.url}
            alt=""
            className={styles.image}
            width={image.width}
            height={image.height}
            sizes={IMAGE_SIZES}
            loading={index === 0 ? "eager" : undefined}
          />
        ))}

        {/* Last screen of the panel, the details at its bottom. */}
        <PieceInfo piece={piece} />
      </div>
    </CursorTarget>
  );
}
