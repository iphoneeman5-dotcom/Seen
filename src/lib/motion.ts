import type { Transition, Variants } from "framer-motion";

/**
 * Shared Framer Motion presets. Every feature that animates should import
 * from here rather than hand-rolling a new spring config — that's what
 * keeps the whole app feeling like one system instead of a pile of
 * independently-tuned transitions.
 */

/** The one spring used for anything that moves in response to a user action
 * (cards entering, modals opening, buttons settling). Slightly under-damped
 * for a soft, premium settle rather than a snap. */
export const springTransition: Transition = {
  type: "spring",
  stiffness: 380,
  damping: 32,
  mass: 0.9,
};

export const gentleSpring: Transition = {
  type: "spring",
  stiffness: 260,
  damping: 30,
};

/** Fade + rise. Default entrance for cards, panels, sections. */
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: springTransition },
};

/** Fade + scale. Default entrance for modals, popovers, toasts. */
export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: { opacity: 1, scale: 1, transition: springTransition },
  exit: { opacity: 0, scale: 0.98, transition: { duration: 0.15 } },
};

/** Wrap a grid/list container with this, give each child `fadeUp`, and
 * children stagger in automatically. */
export const staggerContainer: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.06, delayChildren: 0.04 },
  },
};

/** Subtle lift used on hover for interactive cards. */
export const hoverLift = {
  whileHover: { y: -4, transition: gentleSpring },
  whileTap: { scale: 0.98 },
};
