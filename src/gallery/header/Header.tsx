import { Folders, LayoutGrid, LayoutList } from "lucide-react";
import { CategoriesPanel } from "./CategoriesPanel";
import { TopScrim } from "./TopScrim";
import { useCategoriesPanel } from "./useCategoriesPanel";

const buttonClass =
  "flex items-center justify-center rounded-full p-2 text-foreground/75 transition hover:text-foreground";

interface HeaderProps {
  categories: string[];
  hidden: Set<string>;
  onToggleCategory: (name: string) => void;
  view: "grid" | "list";
  onToggleView: () => void;
}

/** The fixed bar at the top: name, categories button, view switch and home link. */
export function Header({ categories, hidden, onToggleCategory, view, onToggleView }: HeaderProps) {
  const panel = useCategoriesPanel();
  const ViewIcon = view === "grid" ? LayoutGrid : LayoutList;

  return (
    <>
      <TopScrim expanded={panel.isOpen} />

      <header className="fixed inset-x-4 top-5 z-30 mx-auto max-w-4xl text-foreground dark:[text-shadow:0_1px_12px_rgba(0,0,0,0.35)]">
        <div className="flex items-center justify-between">
          <span className="text-xl font-medium">Jacky Xue</span>
          <div className="flex items-center gap-1">
            {categories.length > 0 && (
              <button
                onMouseEnter={panel.openOnHover}
                onClick={panel.toggleOnClick}
                className={buttonClass}
                aria-label="Categories"
                aria-expanded={panel.isOpen}
              >
                <Folders className="size-4" />
              </button>
            )}
            <button onClick={onToggleView} className={buttonClass} aria-label="Toggle view">
              <ViewIcon className="size-4" />
            </button>
            <a
              href="https://jxue.ca"
              className="rounded-full px-3 py-2 text-sm text-foreground/75 transition hover:text-foreground"
            >
              Home
            </a>
          </div>
        </div>

        <CategoriesPanel
          isOpen={panel.isOpen && categories.length > 0}
          categories={categories}
          hidden={hidden}
          onToggle={onToggleCategory}
        />
      </header>

      {/* Clicking anywhere else closes the panel. */}
      {panel.isOpen && <div className="fixed inset-0 z-20" onClick={panel.close} />}
    </>
  );
}
