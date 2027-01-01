"use client";
import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";

/** Deals its card onto the table, face down and turning. A new `seq` throws the old one away. */
export function Dealt({ seq, children }: { seq: number; children: ReactNode }) {
  return (
    <div className="table">
      <AnimatePresence mode="popLayout">
        <motion.div
          key={seq}
          className="deal"
          initial={{ y: -620, rotate: -22, rotateY: 180 }}
          animate={{ y: 0, rotate: 0, rotateY: 0 }}
          exit={{ x: -460, rotate: -24, opacity: 0 }}
          transition={{ type: "spring", stiffness: 120, damping: 15 }}
        >
          {children}
          {/* Hidden halfway through the turn. Not with backface-visibility: Safari left it on top. */}
          <motion.div
            className="card-back"
            aria-hidden
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            transition={{ delay: 0.15, duration: 0.01 }}
          />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
