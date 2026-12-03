"use client";

import styles from "./style.module.scss";
import { useEffect, useLayoutEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { gsap } from "gsap";
import { usePieceStore } from "@/store/store";
import { isLearnMorePath } from "../Layout/Inner/Inner";
import {
  FADE_DURATION,
  FADE_EASE,
  getStateAs,
  motionDuration,
  PANEL_FLIP_ID,
  playOnNextTick,
  textOffsetIn,
} from "../PieceDetail/transition";

// Learn more page of a floating piece: its slug, or its key while it has none (see FLOATING_PIECES_QUERY).
const learnMoreHref = (slug) => `/learn-more/${slug}`;

// Lines of the piece's name at most, in its fixed height.
const NAME_LINES = 2;

// Puts `text` in `element` (a block) on `lines` lines at most: when longer, the longest start of
// it that fits, followed by an ellipsis. Not done with CSS (line-clamp): the lines after the cut
// would still be drawn, and with lines tighter than the letters, they can't be clipped without
// also cutting the tails of the last line shown.
function fitText(element, text, lines) {
  const lineHeight = parseFloat(getComputedStyle(element).lineHeight);
  const fits = (content) => {
    element.textContent = content;
    return Math.round(element.offsetHeight / lineHeight) <= lines;
  };
  if (fits(text)) return;
  // Characters, not UTF-16 units: an emoji is never cut in half.
  const characters = Array.from(text);
  const cut = (length) => `${characters.slice(0, length).join("").trimEnd()}…`;
  let low = 0;
  let high = characters.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (fits(cut(middle))) low = middle;
    else high = middle - 1;
  }
  fits(cut(low));
}

// Small panel at the bottom of the screen for the selected piece.
// It closes by clicking anywhere else (see CloseZone) or with Escape.
// On the other pages, it stays in place under their panel: closing them, it's already there.
// On the piece's Learn more page, the page's panel takes its place (see ModalPanel).
export default function Modal() {
  const pathname = usePathname();
  const selectedPiece = usePieceStore((state) => state.selectedPiece);
  const isModalOpen = usePieceStore((state) => state.isModalOpen);
  const closePiece = usePieceStore((state) => state.closePiece);
  const isHome = pathname === "/";
  const isLearnMore = isLearnMorePath(pathname);

  useEffect(() => {
    // On the Learn more page, Escape goes back to the piece instead (see LearnMore).
    if (!isModalOpen || !isHome) return;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") closePiece();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isModalOpen, isHome, closePiece]);

  return (
    <AnimatePresence>
      {isModalOpen && selectedPiece && (
        <ModalPanel key={selectedPiece.id} piece={selectedPiece} underPage={!isHome} covered={isLearnMore} />
      )}
    </AnimatePresence>
  );
}

// `underPage`: on another page than home, under its panel (unreachable, from the keyboard too).
// `covered`: on the Learn more page, whose panel took this one's place, from the same box and with
// the same title (see LearnMore). This one stays above it, empty, for the year and "Learn more" to
// fade out, and back in once the page has gone back into it.
function ModalPanel({ piece, underPage, covered }) {
  const setLearnMoreState = usePieceStore((state) => state.setLearnMoreState);
  const panelRef = useRef(null);
  const titleRef = useRef(null);
  const nameRef = useRef(null);
  const bottomRef = useRef(null);
  // The first run sets the year and "Learn more" without fading them: shown on the home page,
  // hidden when the panel appears on the Learn more page (reached by a link, a reload).
  const placedRef = useRef(false);

  useLayoutEffect(() => {
    const bottom = bottomRef.current;
    const autoAlpha = covered ? 0 : 1;
    if (!placedRef.current) {
      placedRef.current = true;
      gsap.set(bottom, { autoAlpha });
      return;
    }
    // Starts with the page's own animation, on the next tick (see playOnNextTick).
    const tween = playOnNextTick(
      gsap.to(bottom, { autoAlpha, duration: motionDuration(FADE_DURATION), ease: FADE_EASE, paused: true }),
    );
    return () => tween.kill();
  }, [covered]);

  // The name on NAME_LINES lines at most, fitted again whenever the panel's width changes.
  useLayoutEffect(() => {
    const fit = () => fitText(nameRef.current, piece.title, NAME_LINES);
    fit();
    // The title, whose height is fixed: only its width changes.
    const observer = new ResizeObserver(fit);
    observer.observe(titleRef.current);
    return () => observer.disconnect();
  }, [piece.title]);

  // The page opens from this panel and its title: where they are, for it to start there.
  const handleLearnMore = (event) => {
    // Opened in another tab or window: this page stays as it is.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const panel = panelRef.current;
    setLearnMoreState({
      id: piece.id,
      // Under the page panel's flip id: Flip moves the page panel from this one.
      state: getStateAs(panel, PANEL_FLIP_ID),
      titleOffset: textOffsetIn(titleRef.current, panel),
    });
  };

  return (
    <motion.section
      ref={panelRef}
      className={`${styles.modalContainer} ${covered ? styles.covered : ""}`.trim()}
      data-piece-modal
      aria-hidden={underPage || undefined}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, pointerEvents: "none" }}
      transition={{ duration: 0.4, ease: "easeInOut" }}
    >
      <h2 className={styles.pieceName} ref={titleRef} data-piece-modal-title>
        <span className={styles.pieceNameText} ref={nameRef}>
          {piece.title}
        </span>
      </h2>

      <div className={styles.botContainer} ref={bottomRef}>
        <p className={styles.year}>{piece.date}</p>
        <Link
          href={learnMoreHref(piece.slug)}
          className={styles.learnMore}
          onClick={handleLearnMore}
          tabIndex={underPage ? -1 : undefined}
        >
          Learn more
        </Link>
      </div>
    </motion.section>
  );
}
