import type { PortfolioWork } from "../types";

interface ListItemProps {
  item: PortfolioWork;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

/** A single row in the list view: thumbnail + info pane. */
export function ListItem({ item, onClick }: ListItemProps) {
  return (
    <button key={item.id} onClick={onClick} className="w-full text-left">
      <div className="flex items-stretch gap-4 p-2 transition-colors hover:bg-foreground/[0.03]">
        {/* Thumbnail */}
        <div className="relative h-40 w-32 shrink-0 overflow-hidden bg-black shadow-xl shadow-black/60 md:h-48 md:w-40">
          <img
            src={item.src}
            alt={item.alt}
            loading="lazy"
            className="size-full object-cover"
          />
        </div>
        {/* Info pane */}
        <div className="glass-pane flex flex-1 flex-col justify-center p-5 md:p-6">
          <h3
            className="text-2xl font-medium leading-tight tracking-[-0.02em]"
            style={{ color: "var(--glass-text)" }}
          >
            {item.title}
          </h3>
        </div>
      </div>
    </button>
  );
}
