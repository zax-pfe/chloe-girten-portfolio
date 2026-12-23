"use client";

// Loads straight from the Sanity image CDN at the size next/image asks for.
import { Image } from "next-sanity/image";
import { useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { DEVICE_BREAKPOINTS, useDeviceStore } from "@/store/store";
import CursorTarget from "../CursorTarget/CursorTarget";
import styles from "./style.module.scss";

const SLIDE_DURATION = 0.8;
const SLIDE_EASE = "power3.inOut";
// Half of the panel, under half of the screen; the whole screen on phones.
const IMAGE_SIZES = `(max-width: ${DEVICE_BREAKPOINTS.phone}px) 100vw, 50vw`;

// Puts each slide in its slot, in widths of the carousel: 0 is the visible one, 1, 2... the next ones
// (on its right), -1 the previous one (on its left). Slots wrap around, so the strip never ends.
function placeSlides(slides, offset) {
  const wrap = gsap.utils.wrap(-1, slides.length - 1);
  slides.forEach((slide, i) => gsap.set(slide, { xPercent: wrap(i - offset) * 100 }));
}

// Infinite carousel. Clicking the right half (">") slides the image to the left and shows the one
// on its right, the next one in the studio order. The left half ("<") goes the other way.
// On phones, for now, just the first image.
export default function ExhibitionCarousel({ images, name }) {
  const isPhone = useDeviceStore((state) => state.deviceMode === "phone");
  const shown = isPhone ? images.slice(0, 1) : images;
  const slidesRef = useRef([]);
  // Position of the strip, in images, tweened by gsap.
  const offsetRef = useRef({ value: 0 });
  // Where the strip is going: clicks during a slide add up.
  const targetRef = useRef(0);
  // Off-screen images are lazy and would slide in empty: they start loading once the carousel is hovered.
  const [preload, setPreload] = useState(false);

  const canSlide = shown.length > 1;

  // Places the slides from the first image, again when the device mode adds or removes some.
  useLayoutEffect(() => {
    const slides = slidesRef.current.slice(0, shown.length);
    const offset = offsetRef.current;
    gsap.killTweensOf(offset);
    offset.value = targetRef.current = 0;

    if (slides.length > 1) placeSlides(slides, 0);
    else gsap.set(slides, { xPercent: 0 });
    gsap.set(slides, { autoAlpha: 1 });

    return () => gsap.killTweensOf(offset);
  }, [shown.length]);

  const slide = (direction) => {
    targetRef.current += direction;
    gsap.to(offsetRef.current, {
      value: targetRef.current,
      duration: SLIDE_DURATION,
      ease: SLIDE_EASE,
      overwrite: true,
      onUpdate: () => placeSlides(slidesRef.current, offsetRef.current.value),
    });
  };

  return (
    <div className={styles.carousel} onPointerEnter={() => setPreload(true)}>
      {shown.map((url, i) => (
        <div
          key={i}
          className={styles.slide}
          ref={(element) => {
            slidesRef.current[i] = element;
          }}
        >
          <Image src={url} alt={name} fill sizes={IMAGE_SIZES} loading={preload ? "eager" : "lazy"} className={styles.image} />
        </div>
      ))}

      {canSlide && (
        <>
          <CursorTarget
            as="button"
            type="previous"
            aria-label="Previous image"
            className={styles.previous}
            onClick={() => slide(-1)}
          />
          <CursorTarget
            as="button"
            type="next"
            aria-label="Next image"
            className={styles.next}
            onClick={() => slide(1)}
          />
        </>
      )}
    </div>
  );
}
