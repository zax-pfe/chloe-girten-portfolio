"use client";

import { ViewTransition } from "react";
import { usePathname } from "next/navigation";
import { PANEL_FLIP_ID, PIECE_CLOSE, PIECE_OPEN } from "../../PieceDetail/transition";
import styles from "./style.module.scss";

// Pages shown in a smaller panel.
export const COMPACT_PATHS = ["/contact"];

// A piece page (/pieces/[slug]), shown in a tall portrait panel.
export const isPiecePath = (pathname) => /^\/pieces\/[^/]+$/.test(pathname);

// The Learn more page of a floating piece (/learn-more/[slug]), in the same panel as a piece page.
export const isLearnMorePath = (pathname) => /^\/learn-more\/[^/]+$/.test(pathname);

const getPanelMode = (pathname) => {
  if (isPiecePath(pathname) || isLearnMorePath(pathname)) return "piece";
  if (COMPACT_PATHS.includes(pathname)) return "compact";
  return "full";
};

// Between pages in panels of different sizes (a full panel, the smaller one of Contact, the tall
// one of a piece page), the panel morphs from one to the other instead of jumping, animated by
// the browser (see view-transitions.css): with the image between the grid and a piece, alone
// otherwise. On phones, every panel is the same: the page just changes.
const PANEL_UPDATE = { [PIECE_OPEN]: "panel-morph", [PIECE_CLOSE]: "panel-morph", default: "panel-resize" };

export default function Inner({ children, withPanel = true }) {
  const pathname = usePathname();
  const panelMode = getPanelMode(pathname);

  return (
    // Only when the panel changes size, which React tells by measuring its place: the panel
    // itself clips what's in it (rounded, overflow hidden), which React would take as a change
    // at every page change.
    <ViewTransition name="page-panel" update={PANEL_UPDATE} default="none">
      <div
        data-flip-id={PANEL_FLIP_ID}
        className={`${styles.place} ${panelMode !== "full" ? styles[panelMode] : ""}`.trim()}
      >
        <div className={`${styles.inner} ${withPanel ? styles.panel : ""}`.trim()}>
          {/* A page replaced by another is a change in here, not of the panel. Nothing animated
              here: the grid and the piece pages have their own (PageTransition). */}
          <ViewTransition default="none">{children}</ViewTransition>
        </div>
      </div>
    </ViewTransition>
  );
}
