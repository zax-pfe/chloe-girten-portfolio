"use client";

import { ViewTransition } from "react";
import { PIECE_CLOSE, PIECE_OPEN } from "../PieceDetail/transition";

// The page in the panel, between the grid and a piece (pieces and pieces/[slug] only), animated by
// the browser (see view-transitions.css). Both pages carry the same name: the browser makes one
// group of the page being left and the one coming, moved with the panel and cut to it, also where
// groups can't nest in each other (Safari). Other page changes: nothing here, the page changes
// with its panel (Inner).
const SHARE = { [PIECE_OPEN]: "page-to-piece", [PIECE_CLOSE]: "page-to-grid", default: "none" };

// Wraps all of a page, before any element (in its page.js): a <ViewTransition> inside an element
// that comes with the page wouldn't see the page come or go.
export default function PageTransition({ children }) {
  return (
    <ViewTransition name="piece-pages" share={SHARE} default="none">
      {children}
    </ViewTransition>
  );
}
