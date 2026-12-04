"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { gsap } from "gsap";
import { usePieceTransitionStore } from "@/store/store";
import { Flip, FLIP_RESIZE, FADE_EASE, RESIZE_EASE, motionDuration, playOnNextTick } from "../PieceDetail/transition";
import { navLinks } from "../NavBar/NavBar";
import { isPiecePath } from "../Layout/Inner/Inner";
import styles from "./style.module.scss";

// Its name ("menu", or the page's) stays where it is, always shown. Opening: the menu grows to the
// whole screen, then the close button and the pages come in one after the other. Closing: they
// fade out, then the menu shrinks back. Quicker than the page panel: a menu is opened and closed often.
const MENU_MOTION = {
  // Closing, before the menu shrinks; the back button when opening.
  FADE_OUT: 0.1,
  // Change of size, with the ease of the page panel when it moves alone (RESIZE_EASE).
  MORPH: 0.4,
  FADE_IN: 0.25,
  // Between two texts coming in.
  STAGGER: 0.025,
  // The texts start coming in before the menu is done changing size.
  OVERLAP: 0.15,
};

// Name of the page the closed menu shows in place of "menu", with the close button. As in the
// design (lowercased by CSS).
const PAGE_NAMES = {
  "/pieces": "pieces",
  "/exhibitions": "exhibition",
};

// What the closed menu shows on a page: its name (null: "menu"), the close button on the right,
// which goes back home (like the close zones of wider screens, see CloseZone), and the back
// button on the left, which goes back to the pieces from a piece page.
// Open, the menu always shows the close button, which closes it, and never the back button.
function closedMenu(pathname) {
  if (isPiecePath(pathname)) return { name: null, close: true, back: true };
  const name = PAGE_NAMES[pathname] ?? null;
  return { name, close: Boolean(name), back: false };
}

// Seen at all, or fully, in the middle of an animation too.
const isShown = (element) =>
  getComputedStyle(element).visibility !== "hidden" && gsap.getProperty(element, "opacity") > 0;
const isFullyShown = (element) => isShown(element) && gsap.getProperty(element, "opacity") === 1;

// Menu of phone screens, at the top of the screen in place of the navbar (shown by CSS in the
// "phone" device mode). Opens over the whole screen with the pages.
export default function Menu() {
  const pathname = usePathname();
  const router = useRouter();
  const requestClose = usePieceTransitionStore((state) => state.requestClose);
  const closed = closedMenu(pathname);
  const linksId = useId();
  const [isOpen, setOpen] = useState(false);
  const menuRef = useRef(null);
  const closeRef = useRef(null);
  const backRef = useRef(null);
  const linksRef = useRef(null);
  // Flip state of the menu just before it opens or closes, morphed from by the layout effect.
  const flipState = useRef(null);
  const timelineRef = useRef(null);
  // The buttons showing or hiding alone, on a page change (see below).
  const buttonTweensRef = useRef([]);
  // Buttons of the closed menu ({ close, back }): the page's, or those of the page a link goes to.
  const closedButtonsRef = useRef({ close: closed.close, back: closed.back });
  // Page of the last page change (see the page change effect).
  const pathnameRef = useRef(pathname);

  const toggle = (open) => {
    // Where it is now, in the middle of the previous animation too.
    flipState.current = Flip.getState(menuRef.current);
    setOpen(open);
  };

  const killButtonTweens = () => buttonTweensRef.current.forEach((tween) => tween.kill());

  useLayoutEffect(() => {
    const state = flipState.current;
    if (!state) return;
    flipState.current = null;

    const menu = menuRef.current;
    const close = closeRef.current;
    const back = backRef.current;
    // Shown with the open menu only (its name is always shown). The close button too, unless the
    // closed menu also shows it: then it stays.
    const links = [...linksRef.current.querySelectorAll("a")];
    const buttons = closedButtonsRef.current;

    timelineRef.current?.kill();
    killButtonTweens();
    // An interrupted morph left its size inline: the menu takes its new size from the CSS again,
    // to be measured by Flip.
    gsap.set(menu, { clearProps: "width,height,transform" });

    const fadeDuration = motionDuration(MENU_MOTION.FADE_OUT);
    const fade = { autoAlpha: 0, duration: fadeDuration, ease: FADE_EASE };
    const appear = { autoAlpha: 1, duration: motionDuration(MENU_MOTION.FADE_IN), ease: FADE_EASE };
    const overlap = `-=${motionDuration(MENU_MOTION.OVERLAP)}`;
    const timeline = gsap.timeline({ paused: true });
    const morph = Flip.from(state, { ...FLIP_RESIZE, duration: motionDuration(MENU_MOTION.MORPH), ease: RESIZE_EASE });

    if (isOpen) {
      // The menu grows at once, the back button fading out meanwhile. Then the close button comes
      // in first, unless it's already there, and the pages.
      if (isShown(back)) timeline.to(back, fade, 0);
      timeline.add(morph, 0);
      const texts = isFullyShown(close) ? links : [close, ...links];
      timeline.to(texts, { ...appear, stagger: motionDuration(MENU_MOTION.STAGGER) }, overlap);
    } else {
      // Fades out what is shown first: when it already is out (interrupted), the menu shrinks at
      // once. A close button that stays, caught fading by a page change, comes back.
      const leaving = [...(buttons.close ? [] : [close]), ...(buttons.back ? [] : [back]), ...links].filter(isShown);
      if (leaving.length) timeline.to(leaving, fade, 0);
      if (buttons.close && !isFullyShown(close)) timeline.to(close, appear, 0);
      timeline.add(morph, leaving.length ? fadeDuration : 0);
      // Then the back button comes back, as the menu is done shrinking.
      if (buttons.back && !isFullyShown(back)) timeline.to(back, appear, overlap);
    }

    timelineRef.current = playOnNextTick(timeline);
  }, [isOpen]);

  // Page change by other means than the menu's links (its buttons, browser history, a piece
  // opened...): the closed menu shows the buttons of the new page from now on, coming in or going
  // at once. Open, the menu keeps its own buttons until it closes.
  useLayoutEffect(() => {
    if (pathnameRef.current === pathname) return;
    pathnameRef.current = pathname;
    const { close: withClose, back: withBack } = closedMenu(pathname);
    const previous = closedButtonsRef.current;
    closedButtonsRef.current = { close: withClose, back: withBack };
    if (isOpen) return;

    const changes = [
      [closeRef.current, previous.close, withClose],
      [backRef.current, previous.back, withBack],
    ].filter(([, before, after]) => before !== after);
    // Out of the closing animation, which was hiding or keeping them.
    changes.forEach(([element]) => gsap.killTweensOf(element));
    buttonTweensRef.current = changes.map(([element, , show]) =>
      gsap.to(element, {
        autoAlpha: show ? 1 : 0,
        duration: motionDuration(show ? MENU_MOTION.FADE_IN : MENU_MOTION.FADE_OUT),
        ease: FADE_EASE,
      }),
    );
  }, [pathname, isOpen]);

  useEffect(
    () => () => {
      timelineRef.current?.kill();
      killButtonTweens();
    },
    [],
  );

  // Escape closes it.
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      flipState.current = Flip.getState(menuRef.current);
      setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  const classNames = [
    styles.menu,
    isOpen && styles.open,
    // The buttons of the closed menu shown from the first paint, before gsap takes them over.
    closed.close && styles.withClose,
    closed.back && styles.withBack,
  ];

  return (
    <nav ref={menuRef} className={classNames.filter(Boolean).join(" ")}>
      <div className={styles.header}>
        <button
          type="button"
          className={styles.toggle}
          aria-expanded={isOpen}
          aria-controls={linksId}
          onClick={() => toggle(!isOpen)}
        >
          <span className={styles.label}>{closed.name ?? "menu"}</span>
        </button>
        {/* Back to the pieces, like the close zones of a piece page on wider screens. */}
        <button ref={backRef} type="button" className={styles.back} aria-label="back to the pieces" onClick={requestClose}>
          <Image src="/icons/back.svg" alt="" width={14.409} height={14.4265} className={styles.backIcon} />
        </button>
        <button
          ref={closeRef}
          type="button"
          className={styles.close}
          aria-label={isOpen ? "close the menu" : "back to the home page"}
          onClick={() => (isOpen ? toggle(false) : router.push("/"))}
        >
          <Image src="/icons/close.svg" alt="" width={12} height={13} />
        </button>
      </div>

      <ul id={linksId} ref={linksRef} className={styles.links}>
        {navLinks.map(({ href, label }) => {
          const isActive = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                className={styles.link}
                aria-current={isActive ? "page" : undefined}
                onClick={() => {
                  // Closes as the menu of the page it goes to, with its buttons, instead of
                  // changing its mind once that page is there.
                  const { close, back } = closedMenu(href);
                  closedButtonsRef.current = { close, back };
                  toggle(false);
                }}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
