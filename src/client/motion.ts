/**
 * One way of moving for the whole game: things slide, slow down and stop, like cards on felt.
 * No springs, no overshoot, no shaking.
 */
export const SETTLE = [0.2, 0.75, 0.2, 1] as const;
/** Appears or answers a tap. */
export const quick = { duration: 0.2, ease: SETTLE };
/** Travels across the table. */
export const glide = { duration: 0.5, ease: SETTLE };
/** The result finding its place: starts slowly, so there is something to wait for. */
export const reveal = { duration: 1.1, ease: [0.65, 0, 0.2, 1] as const };
