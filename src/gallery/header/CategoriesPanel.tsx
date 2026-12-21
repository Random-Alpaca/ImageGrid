import { AnimatePresence, motion } from "motion/react";
import { EASE } from "../animations";

interface CategoriesPanelProps {
  isOpen: boolean;
  categories: string[];
  hidden: Set<string>;
  onToggle: (name: string) => void;
}

/** The list of categories that slides down from the header. */
export function CategoriesPanel({ isOpen, categories, hidden, onToggle }: CategoriesPanelProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{
            height: "auto",
            opacity: 1,
            transition: { height: { duration: 0.3, ease: EASE }, opacity: { duration: 0.2, ease: EASE } },
          }}
          exit={{
            height: 0,
            opacity: 0,
            transition: { height: { duration: 0.22, ease: EASE }, opacity: { duration: 0.14, ease: EASE } },
          }}
          className="overflow-hidden"
          style={{ textShadow: "none" }}
        >
          <div className="pb-3 pt-4">
            <motion.h4
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.2, delay: 0.06, ease: EASE } }}
              exit={{ opacity: 0, y: -4, transition: { duration: 0.15, ease: EASE } }}
              className="mb-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground/40"
            >
              Categories
            </motion.h4>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5">
              {categories.map((name, i) => {
                const active = !hidden.has(name);
                return (
                  <motion.button
                    key={name}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{
                      opacity: 1,
                      y: 0,
                      transition: { duration: 0.22, delay: 0.04 + i * 0.035, ease: EASE },
                    }}
                    exit={{ opacity: 0, y: -6, transition: { duration: 0.15, ease: EASE } }}
                    onClick={() => onToggle(name)}
                    aria-pressed={active}
                    className={`py-1 text-sm transition-colors duration-200 ${
                      active ? "text-foreground" : "text-foreground/35 hover:text-foreground/55"
                    }`}
                  >
                    {name}
                  </motion.button>
                );
              })}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
