import { useState, type ButtonHTMLAttributes } from "react";
import { ArrowDown, ArrowUp, Check, Loader2, Pencil, Sparkles, Trash2 } from "lucide-react";
import { generateDetails } from "../photoApi";
import type { Photo } from "../types";
import { inputClass, SecondaryButton } from "./ui";

interface PhotoRowProps {
  photo: Photo;
  passphrase: string;
  isEditing: boolean;
  onToggleEditing: () => void;
  onEdit: (changes: Partial<Photo>) => void;
  /** Left out for the first photo. */
  onMoveUp?: () => void;
  /** Left out for the last photo. */
  onMoveDown?: () => void;
  onRemove: () => void;
}

/** One photo in the admin list: a summary, or its fields while it's being edited. */
export function PhotoRow(props: PhotoRowProps) {
  const { photo, isEditing, onToggleEditing, onMoveUp, onMoveDown, onRemove } = props;
  return (
    <li className="flex items-start gap-4 rounded-2xl border border-white/10 bg-white/3 p-3">
      <img
        src={photo.src}
        alt={photo.alt ?? photo.title}
        className="size-16 shrink-0 rounded-lg bg-white/6 object-cover"
      />
      {isEditing ? <Fields {...props} /> : <Summary photo={photo} />}
      <div className="flex items-center gap-1">
        {isEditing ? (
          <IconButton label="Done editing" onClick={onToggleEditing} className="bg-white text-black hover:scale-105">
            <Check className="size-4" />
          </IconButton>
        ) : (
          <IconButton label="Edit" onClick={onToggleEditing}>
            <Pencil className="size-4" />
          </IconButton>
        )}
        <IconButton label="Move up" onClick={onMoveUp} disabled={!onMoveUp}>
          <ArrowUp className="size-4" />
        </IconButton>
        <IconButton label="Move down" onClick={onMoveDown} disabled={!onMoveDown}>
          <ArrowDown className="size-4" />
        </IconButton>
        <IconButton label="Remove" onClick={onRemove} className="bg-white/6 hover:bg-[rgba(212,24,61,0.5)]">
          <Trash2 className="size-4" />
        </IconButton>
      </div>
    </li>
  );
}

function Summary({ photo }: { photo: Photo }) {
  return (
    <div className="min-w-0 flex-1">
      <p className="truncate">{photo.title}</p>
      <p className="truncate text-sm text-white/50">{photo.caption || "No caption"}</p>
      <p className="mt-1 truncate text-xs text-white/40">
        {photo.location ? `📍 ${photo.location} · ` : ""}
        {photo.portfolios?.length ? photo.portfolios.join(" · ") : "Uncategorized"}
      </p>
    </div>
  );
}

function Fields({ photo, passphrase, onEdit }: PhotoRowProps) {
  const [generating, setGenerating] = useState(false);

  const generate = async () => {
    if (!photo.src) return;
    setGenerating(true);
    try {
      const details = await generateDetails(photo.src, passphrase);
      // Keep the current text wherever the AI left something blank.
      if (details) onEdit(Object.fromEntries(Object.entries(details).filter(([, value]) => value)));
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="grid min-w-0 flex-1 gap-2">
      <input className={inputClass} placeholder="Image URL" value={photo.src} onChange={(e) => onEdit({ src: e.target.value })} />
      <input className={inputClass} placeholder="Title" value={photo.title} onChange={(e) => onEdit({ title: e.target.value })} />
      <textarea className={`${inputClass} min-h-20 resize-y`} placeholder="Caption" value={photo.caption} onChange={(e) => onEdit({ caption: e.target.value })} />
      <input className={inputClass} placeholder="Location (e.g. Kyoto, Japan)" value={photo.location ?? ""} onChange={(e) => onEdit({ location: e.target.value || undefined })} />
      <input className={inputClass} placeholder="Alt text (optional)" value={photo.alt ?? ""} onChange={(e) => onEdit({ alt: e.target.value || undefined })} />
      <textarea
        className={`${inputClass} min-h-20 resize-y`}
        placeholder="Portfolios, one per line"
        value={(photo.portfolios ?? []).join("\n")}
        onChange={(e) => onEdit({ portfolios: e.target.value ? e.target.value.split("\n") : undefined })}
      />
      <SecondaryButton className="justify-self-start" onClick={generate} disabled={generating}>
        {generating ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
        {generating ? "Generating…" : "Generate with Gemma"}
      </SecondaryButton>
    </div>
  );
}

function IconButton({
  label,
  className = "bg-white/6 hover:bg-white/14",
  ...props
}: { label: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      aria-label={label}
      className={`grid size-9 place-items-center rounded-full transition disabled:opacity-30 ${className}`}
      {...props}
    />
  );
}
