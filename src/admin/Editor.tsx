import { useState } from "react";
import { ExternalLink, Loader2, Save } from "lucide-react";
import { savePhotos } from "../photoApi";
import type { Photo } from "../types";
import { AddPhoto } from "./AddPhoto";
import { BulkImport } from "./BulkImport";
import { FallbackExport } from "./FallbackExport";
import { PhotoRow } from "./PhotoRow";
import { parsePortfolios, PrimaryButton } from "./ui";

interface EditorProps {
  passphrase: string;
  savedPhotos: Photo[];
}

/** Edits a copy of the photo list. Nothing is published until "Save to site". */
export function Editor({ passphrase, savedPhotos }: EditorProps) {
  const [photos, setPhotos] = useState(savedPhotos);
  const [editing, setEditing] = useState<number | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const update = (next: Photo[]) => {
    setPhotos(next);
    setDirty(true);
    setSaveMessage(null);
  };

  const editPhoto = (index: number, changes: Partial<Photo>) =>
    update(photos.map((photo, i) => (i === index ? { ...photo, ...changes } : photo)));

  const removePhoto = (index: number) => update(photos.filter((_, i) => i !== index));

  const swapPhotos = (a: number, b: number) => {
    const next = [...photos];
    [next[a], next[b]] = [next[b], next[a]];
    update(next);
  };

  const save = async () => {
    setSaving(true);
    setSaveMessage(null);
    // Portfolio lines are kept as typed while editing, so tidy them here.
    const tidy = photos.map((photo) =>
      photo.portfolios
        ? { ...photo, portfolios: parsePortfolios(photo.portfolios.join("\n")) }
        : photo,
    );
    const result = await savePhotos(tidy, passphrase);
    setSaving(false);
    if (result.ok) setDirty(false);
    setSaveMessage({
      ok: result.ok,
      text: result.ok ? "Saved — your live portfolio is updated." : result.error || "Save failed.",
    });
  };

  return (
    <main className="min-h-screen bg-black px-5 py-10 text-white md:px-8">
      <div className="mx-auto w-full max-w-3xl">
        <header className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl tracking-tight">Manage photos</h1>
            <p className="mt-1 text-sm text-white/55">
              {photos.length} photo{photos.length === 1 ? "" : "s"}
              {dirty && <span className="text-[#e7c987]"> · unsaved changes</span>}
            </p>
          </div>
          <a
            href="/"
            className="flex items-center gap-2 rounded-full bg-[#efe2c6] px-4 py-2 text-sm text-[#17130f] transition hover:scale-105"
          >
            View portfolio <ExternalLink className="size-4" />
          </a>
        </header>

        <AddPhoto onAdd={(photo) => update([...photos, photo])} />
        <BulkImport onAppend={(added) => update([...photos, ...added])} onReplace={update} />

        <section className="mb-8">
          <h2 className="mb-4 text-lg">Current photos</h2>
          {photos.length === 0 && <p className="text-sm text-white/50">No photos yet. Add one above.</p>}
          <ul className="grid gap-3">
            {photos.map((photo, index) => (
              <PhotoRow
                key={index}
                photo={photo}
                passphrase={passphrase}
                isEditing={editing === index}
                onToggleEditing={() => setEditing(editing === index ? null : index)}
                onEdit={(changes) => editPhoto(index, changes)}
                onMoveUp={index > 0 ? () => swapPhotos(index, index - 1) : undefined}
                onMoveDown={index < photos.length - 1 ? () => swapPhotos(index, index + 1) : undefined}
                onRemove={() => removePhoto(index)}
              />
            ))}
          </ul>
        </section>

        <section className="sticky bottom-4 z-10 mb-8 flex items-center justify-between gap-4 rounded-2xl border border-white/14 bg-[rgba(10,10,12,0.85)] p-4 backdrop-blur-xl">
          <p className="text-sm">
            {saveMessage ? (
              <span className={saveMessage.ok ? "text-[#9fd9a4]" : "text-[#f0a3a3]"}>{saveMessage.text}</span>
            ) : dirty ? (
              <span className="text-white/60">You have unsaved changes.</span>
            ) : (
              <span className="text-white/40">Everything is saved.</span>
            )}
          </p>
          <PrimaryButton onClick={save} disabled={saving || !dirty}>
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            {saving ? "Saving…" : "Save to site"}
          </PrimaryButton>
        </section>

        <FallbackExport photos={photos} />
      </div>
    </main>
  );
}
