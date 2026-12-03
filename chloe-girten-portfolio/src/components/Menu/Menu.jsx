"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { gsap } from "gsap";
import { Flip, FLIP_RESIZE, FADE_EASE, RESIZE_EASE, motionDuration, playOnNextTick } from "../PieceDetail/transition";
import { navLinks } from "../NavBar/NavBar";
import styles from "./style.module.scss";

// Opening: "menu" fades out, the menu grows to the whole screen, then its texts come in one after
// the other. Closing: the texts fade out, the menu shrinks back, then "menu" comes back.
// Quicker than the page panel: a menu is opened and closed often.
const MENU_MOTION = {
  FADE_OUT: 0.1,
  // Change of size, with the ease of the page panel when it moves alone (RESIZE_EASE).
  MORPH: 0.4,
  FADE_IN: 0.25,
  // Between two texts coming in.
  STAGGER: 0.025,
  // The texts start coming in before the menu is done changing size.
  OVERLAP: 0.15,
};

// Menu of phone screens, at the top of the screen in place of the navbar (shown by CSS in the
// "phone" device mode). Opens over the whole screen with the pages.
export default function Menu() {
  const pathname = usePathname();
  const linksId = useId();
  const [isOpen, setOpen] = useState(false);
  const menuRef = useRef(null);
  const labelRef = useRef(null);
  const closeRef = useRef(null);
  const linksRef = useRef(null);
  // Flip state of the menu just before it opens or closes, morphed from by the layout effect.
  const flipState = useRef(null);
  const timelineRef = useRef(null);

  const toggle = (open) => {
    // Where it is now, in the middle of the previous animation too.
    flipState.current = Flip.getState(menuRef.current);
    setOpen(open);
  };

  useLayoutEffect(() => {
    const state = flipState.current;
    if (!state) return;
    flipState.current = null;

    const menu = menuRef.current;
    const label = labelRef.current;
    const texts = [label, closeRef.current, ...linksRef.current.querySelectorAll("a")];

    timelineRef.current?.kill();
    // An interrupted morph left its size inline: the menu takes its new size from the CSS again,
    // to be measured by Flip.
    gsap.set(menu, { clearProps: "width,height,transform" });

    const fade = { duration: motionDuration(MENU_MOTION.FADE_OUT), ease: FADE_EASE };
    const appear = { autoAlpha: 1, duration: motionDuration(MENU_MOTION.FADE_IN), ease: FADE_EASE };
    const overlap = `-=${motionDuration(MENU_MOTION.OVERLAP)}`;
    const timeline = gsap.timeline({ paused: true });

    // Fades out what is shown: when it already is out (interrupted), the menu changes size at once.
    const shown = (isOpen ? [label] : texts).filter(
      (element) => getComputedStyle(element).visibility !== "hidden" && gsap.getProperty(element, "opacity") > 0,
    );
    if (shown.length) timeline.to(shown, { autoAlpha: 0, ...fade });

    timeline.add(
      Flip.from(state, { ...FLIP_RESIZE, duration: motionDuration(MENU_MOTION.MORPH), ease: RESIZE_EASE }),
    );

    if (isOpen) timeline.to(texts, { ...appear, stagger: motionDuration(MENU_MOTION.STAGGER) }, overlap);
    else timeline.to(label, appear, overlap);

    timelineRef.current = playOnNextTick(timeline);
  }, [isOpen]);

  useEffect(() => () => timelineRef.current?.kill(), []);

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

  return (
    <nav ref={menuRef} className={`${styles.menu} ${isOpen ? styles.open : ""}`}>
      <div className={styles.header}>
        <button
          type="button"
          className={styles.toggle}
          aria-expanded={isOpen}
          aria-controls={linksId}
          onClick={() => toggle(!isOpen)}
        >
          <span ref={labelRef} className={styles.label}>
            menu
          </span>
        </button>
        <button
          ref={closeRef}
          type="button"
          className={styles.close}
          aria-label="close the menu"
          onClick={() => toggle(false)}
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
                onClick={() => toggle(false)}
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
