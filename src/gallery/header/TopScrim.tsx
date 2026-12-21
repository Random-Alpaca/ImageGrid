import { motion } from "motion/react";
import { EASE } from "../animations";

/** The solid strip and fade behind the header. It grows when the categories panel opens. */
export function TopScrim({ expanded }: { expanded: boolean }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-col">
      <motion.div
        className="w-full bg-background"
        initial={{ height: 55 }}
        animate={{ height: expanded ? 200 : 55 }}
        transition={{ duration: expanded ? 0.3 : 0.22, ease: EASE }}
      />
      <div className="h-[85px] w-full bg-gradient-to-b from-background to-transparent" />
    </div>
  );
}
