"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import styles from "./style.module.scss";

const MotionLink = motion.create(Link);

// Pages of the site, also listed by the menu of phone screens (Menu).
export const navLinks = [
  { href: "/pieces", label: "Pieces" },
  { href: "/drawings", label: "Drawings" },
  { href: "/exhibitions", label: "Exhibitions" },
  { href: "/world", label: "World" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export default function NavBar() {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();

  return (
    <div className={styles.navBarContainer}>
      <div className={styles.navBar}>
        {navLinks.map(({ href, label }) => {
          const isActive = pathname === href || pathname.startsWith(`${href}/`);

          return (
            <MotionLink
              key={href}
              href={href}
              className={styles.navLink}
              initial={false}
              animate={{
                backgroundColor: isActive ? "var(--black)" : "var(--background)",
                color: isActive ? "#ffffff" : "var(--black)",
                // Black when hovered. Until then, the color of the link's background: unseen, like
                // a transparent border (which Motion can't animate from, having no color).
                borderColor: isActive ? "var(--black)" : "var(--background)",
              }}
              // Ignored on touch, so the border never sticks after a tap.
              whileHover={{ borderColor: "var(--black)" }}
              transition={{ duration: reduceMotion ? 0 : 0.2, ease: "easeInOut" }}
              aria-current={isActive ? "page" : undefined}
            >
              <p>{label}</p>
            </MotionLink>
          );
        })}
      </div>
    </div>
  );
}
