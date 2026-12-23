"use client";

// Loads straight from the Sanity image CDN at the size next/image asks for.
import { Image } from "next-sanity/image";
import { useEffect, useLayoutEffect, useRef, useState, ViewTransition } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { DEVICE_BREAKPOINTS, isPhoneMode, useCursorStore, useDeviceStore, usePieceTransitionStore } from "@/store/store";
import {
  getPageScroll,
  motionDuration,
  PANEL_DURATION,
  PIECE_OPEN,
  PIECE_SHARE,
  pieceTransitionName,
} from "../PieceDetail/transition";
import styles from "./style.module.scss";

const backgroundVariants = {
  rest: { opacity: 0 },
  hover: { opacity: 1 },
};

// Width of an item: a third of the panel, the whole screen on phones (one per row).
const ITEM_SIZES = `(max-width: ${DEVICE_BREAKPOINTS.phone}px) 100vw, 33vw`;

// Page of a piece: its slug, or its id while it has none (see PIECES_QUERY).
const pieceHref = (slug) => `/pieces/${slug}`;

export default function PieceGallery({ items }) {
  const router = useRouter();
  const clearHovered = useCursorStore((state) => state.clearHovered);
  const setGridScroll = usePieceTransitionStore((state) => state.setGridScroll);

  const galleryRef = useRef(null);
  // A piece is opening: further clicks are ignored until the page changes.
  const openingRef = useRef(false);
  // Piece page closed to come here (see PieceDetail), read once. In state, not taken from the
  // store in the effect: React runs the effect twice in development (Strict Mode), and the
  // second run must find it too.
  const [returningId] = useState(() => usePieceTransitionStore.getState().returningId);
  // Item showing its photo with its background, like the piece page's image, until that image
  // has landed in it: then the background fades out, as at the end of a hover.
  const [heldId, setHeldId] = useState(returningId);

  // Leaving the page while hovering a piece would keep the cursor follower visible.
  useEffect(() => () => clearHovered("piece"), [clearHovered]);

  // Back from a piece page, before the browser takes its picture of the grid: the image goes back
  // into its item from the top of the piece page (see view-transitions.css), so the grid is
  // scrolled back to where it was when the piece was opened, or, if the item isn't fully visible
  // there (reached the piece page another way, window resized), to the item.
  useLayoutEffect(() => {
    if (returningId === null) return;
    usePieceTransitionStore.getState().setReturningId(null);

    const gallery = galleryRef.current;
    const item = gallery.querySelector(`[data-piece-id="${CSS.escape(returningId)}"]`)?.parentElement;
    const scroller = getPageScroll(gallery);
    if (item && scroller) {
      scroller.scrollTop = usePieceTransitionStore.getState().gridScroll;
      const itemRect = item.getBoundingClientRect();
      const scrollerRect = scroller.getBoundingClientRect();
      if (itemRect.top < scrollerRect.top || itemRect.bottom > scrollerRect.bottom) {
        scroller.scrollTop += itemRect.top - scrollerRect.top - (scrollerRect.height - itemRect.height) / 2;
      }
    }

    // The image is back in its item at the end of the panel's move.
    const timer = setTimeout(() => setHeldId(null), motionDuration(PANEL_DURATION) * 1000);
    return () => clearTimeout(timer);
  }, [returningId]);

  // Opens the piece page: the browser moves the clicked item's image to the top of the page while
  // the panel changes size, the rest of the grid fading out (see view-transitions.css).
  // On phones, the piece page just takes the list's place, with no animation.
  const openPiece = (slug) => {
    if (openingRef.current) return;
    openingRef.current = true;
    // Where the grid will be back when the piece closes.
    setGridScroll(getPageScroll(galleryRef.current)?.scrollTop ?? 0);
    router.push(pieceHref(slug), isPhoneMode() ? undefined : { transitionTypes: [PIECE_OPEN] });
  };

  return (
    <div className={styles.gallery} ref={galleryRef}>
      {items.map((item) => (
        <PieceGalleryItem
          key={item.id}
          id={item.id}
          src={item.url}
          noBgSrc={item.urlNoBg}
          name={item.title}
          held={item.id === heldId}
          onOpen={() => openPiece(item.slug)}
          onPrefetch={() => router.prefetch(pieceHref(item.slug))}
        />
      ))}
    </div>
  );
}

// The photo with its background sits under the cut-out and fades in on hover (or while `held`),
// except on phones, which have no cursor.
// The images are in a layer of their own, the part that moves between the grid and the piece
// page.
function PieceGalleryItem({ id, src, noBgSrc, name, held, onOpen, onPrefetch }) {
  const setHovered = useCursorStore((state) => state.setHovered);
  const clearHovered = useCursorStore((state) => state.clearHovered);
  const isPhone = useDeviceStore((state) => state.deviceMode === "phone");
  const variant = held ? "hover" : "rest";

  return (
    <motion.div
      className={styles.galleryItem}
      initial={variant}
      animate={variant}
      whileHover={isPhone ? undefined : "hover"}
      onHoverStart={() => {
        setHovered("piece");
        // The piece page is ready by the time the click comes.
        onPrefetch();
      }}
      onHoverEnd={() => clearHovered("piece")}
      onClick={onOpen}
    >
      {/* Same name as the piece page's image, which the browser moves from and back to this layer. */}
      <ViewTransition name={pieceTransitionName(id)} share={PIECE_SHARE} default="none">
        <div className={styles.visual} data-piece-id={id}>
          <motion.div
            className={styles.background}
            variants={backgroundVariants}
            transition={{ duration: 0.4, ease: "easeInOut" }}
          >
            {/* Coming back from the piece page, it's seen at once, big: no lazy loading. */}
            <Image
              src={src}
              alt=""
              aria-hidden="true"
              className={styles.image}
              fill
              sizes={ITEM_SIZES}
              loading={held ? "eager" : undefined}
            />
          </motion.div>
          <Image src={noBgSrc} alt={name} className={styles.image} fill sizes={ITEM_SIZES} />
        </div>
      </ViewTransition>
    </motion.div>
  );
}
