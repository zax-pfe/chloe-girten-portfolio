"use client";

// Loads straight from the Sanity image CDN at the size next/image asks for.
import { Image } from "next-sanity/image";
import { useEffect, useLayoutEffect, useRef, ViewTransition } from "react";
import { useRouter } from "next/navigation";
import { gsap } from "gsap";
import { useLenis } from "lenis/react";
import { DEVICE_BREAKPOINTS, usePieceTransitionStore } from "@/store/store";
import {
  FADE_DURATION,
  FADE_EASE,
  motionDuration,
  PIECE_CLOSE,
  PIECE_SHARE,
  pieceTransitionName,
  REWIND_DURATION,
  REWIND_EASE,
} from "./transition";
import CursorTarget from "../CursorTarget/CursorTarget";
import PieceInfo from "./PieceInfo";
import styles from "./style.module.scss";

// Panel width at the largest screens: 4 of 8 columns. The whole screen on phones.
const HERO_SIZES = `(max-width: ${DEVICE_BREAKPOINTS.phone}px) 100vw, 50vw`;
// Same as the grid items (PieceGallery): the image is already loaded when the page opens.
const GRID_SIZES = `(max-width: ${DEVICE_BREAKPOINTS.phone}px) 100vw, 33vw`;

// Title of the page in the browser's page changes, which animates it on its own (see
// view-transitions.css). Set in CSS, not with a <ViewTransition>: it comes with the page.
const TITLE_TRANSITION_NAME = "piece-title";

// Page of a piece: its image at the top, filling the panel, then more about it as you scroll.
// Opened from the grid, the browser moves the image from its grid item into place, then the rest
// of the page fades in (see view-transitions.css). Reached another way, the panel resizes and the
// page fades in (see Inner). On phones, it's just there.
export default function PieceDetail({ piece }) {
  const router = useRouter();
  const isClosing = usePieceTransitionStore((state) => state.isClosing);
  const requestClose = usePieceTransitionStore((state) => state.requestClose);
  const endClose = usePieceTransitionStore((state) => state.endClose);
  const setReturningId = usePieceTransitionStore((state) => state.setReturningId);
  // Smooth scroll of this page (PageWrapper).
  const lenis = useLenis();

  const sharpRef = useRef(null);
  const titleRef = useRef(null);
  const moreRef = useRef(null);

  // The title and the rest are hidden in CSS until JS runs (like on the Learn more page, which
  // shares these styles): shown before the browser takes its picture of the page, which it fades in.
  useLayoutEffect(() => {
    gsap.set([titleRef.current, moreRef.current], { autoAlpha: 1 });
  }, []);

  // Closing (close zones, Escape): the opening played backwards. Scrolled down, the page first
  // scrolls back up to the image. Then back to the grid: the browser moves the image back into its
  // item while the panel goes back to its size and the rest of this page fades out (see
  // view-transitions.css, PieceGallery).
  useEffect(() => {
    if (!isClosing) return;
    let cancelled = false;
    const close = () => {
      if (cancelled) return;
      setReturningId(piece.id);
      router.push("/pieces", { transitionTypes: [PIECE_CLOSE] });
    };

    const rewindDuration = motionDuration(REWIND_DURATION);
    if (lenis && lenis.scroll > 1 && rewindDuration > 0) {
      lenis.scrollTo(0, {
        duration: rewindDuration,
        easing: gsap.parseEase(REWIND_EASE),
        // No scrolling by the user meanwhile.
        lock: true,
        force: true,
        onComplete: close,
      });
    } else {
      close();
    }
    return () => {
      cancelled = true;
    };
  }, [isClosing, lenis, piece.id, router, setReturningId]);

  useEffect(() => endClose, [endClose]);

  // The grid is ready by the time the page is closed: it changes right away on click.
  useEffect(() => {
    router.prefetch("/pieces");
  }, [router]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") requestClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [requestClose]);

  // The sharp image covers the grid-sized one once loaded.
  const revealSharp = () => {
    gsap.to(sharpRef.current, { autoAlpha: 1, duration: motionDuration(FADE_DURATION), ease: FADE_EASE });
  };

  return (
    // The whole page: shows "scroll v" next to the cursor while hovered.
    <CursorTarget as="article" type="scroll" className={styles.pieceDetail}>
      {/* Stays at the top of the panel, over the images, while the page scrolls. */}
      <div className={styles.titleBar}>
        <h2 className={styles.title} ref={titleRef} style={{ viewTransitionName: TITLE_TRANSITION_NAME }}>
          {piece.title}
        </h2>
      </div>

      {/* Same name as its grid item's image, which the browser moves from and back to. */}
      <ViewTransition name={pieceTransitionName(piece.id)} share={PIECE_SHARE} default="none">
        <div
          className={styles.hero}
          // The image's own proportions, like the images under it: shown whole, never cropped.
          style={piece.width && piece.height ? { aspectRatio: `${piece.width} / ${piece.height}`, height: "auto" } : undefined}
        >
          <Image src={piece.url} alt={piece.title} className={styles.heroImage} fill sizes={GRID_SIZES} loading="eager" />
          <Image
            src={piece.url}
            alt=""
            aria-hidden="true"
            className={`${styles.heroImage} ${styles.sharp}`}
            fill
            sizes={HERO_SIZES}
            loading="eager"
            ref={sharpRef}
            onLoad={revealSharp}
          />
        </div>
      </ViewTransition>

      <div className={styles.more} ref={moreRef}>
        {/* The other images of the piece, in the studio order. */}
        {piece.gallery.map((image) => (
          <Image
            key={image.key}
            src={image.url}
            alt=""
            className={styles.image}
            width={image.width}
            height={image.height}
            sizes={HERO_SIZES}
          />
        ))}

        {/* Last screen of the panel, the details at its bottom. */}
        <PieceInfo piece={piece} />
      </div>
    </CursorTarget>
  );
}
