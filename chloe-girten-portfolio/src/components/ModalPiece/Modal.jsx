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
  offsetIn,
  PANEL_FLIP_ID,
  playOnNextTick,
} from "../PieceDetail/transition";

// Learn more page of a floating piece: its slug, or its key while it has none (see FLOATING_PIECES_QUERY).
const learnMoreHref = (slug) => `/learn-more/${slug}`;

// Small panel at the bottom of the screen for the selected piece.
// It closes by clicking anywhere else (see CloseZone) or with Escape.
// On the piece's Learn more page, it stays in place, under that page's panel (see ModalPanel).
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
      {isModalOpen && selectedPiece && (isHome || isLearnMore) && (
        <ModalPanel key={selectedPiece.id} piece={selectedPiece} covered={isLearnMore} />
      )}
    </AnimatePresence>
  );
}

// `covered`: on the Learn more page, whose panel took this one's place, from the same box and with
// the same title (see LearnMore). This one stays above it, empty, for the year and "Learn more" to
// fade out, and back in once the page has gone back into it.
function ModalPanel({ piece, covered }) {
  const setLearnMoreState = usePieceStore((state) => state.setLearnMoreState);
  const panelRef = useRef(null);
  const titleRef = useRef(null);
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

  // The page opens from this panel and its title: where they are, for it to start there.
  const handleLearnMore = (event) => {
    // Opened in another tab or window: this page stays as it is.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const panel = panelRef.current;
    setLearnMoreState({
      id: piece.id,
      // Under the page panel's flip id: Flip moves the page panel from this one.
      state: getStateAs(panel, PANEL_FLIP_ID),
      titleOffset: offsetIn(titleRef.current, panel),
    });
  };

  return (
    <motion.section
      ref={panelRef}
      className={`${styles.modalContainer} ${covered ? styles.covered : ""}`.trim()}
      data-piece-modal
      aria-hidden={covered || undefined}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, pointerEvents: "none" }}
      transition={{ duration: 0.4, ease: "easeInOut" }}
    >
      <h2 className={styles.pieceName} ref={titleRef} data-piece-modal-title>
        {piece.title}
      </h2>

      <div className={styles.botContainer} ref={bottomRef}>
        <p className={styles.year}>{piece.date}</p>
        <Link
          href={learnMoreHref(piece.slug)}
          className={styles.learnMore}
          onClick={handleLearnMore}
          tabIndex={covered ? -1 : undefined}
        >
          Learn more
        </Link>
      </div>
    </motion.section>
  );
}
