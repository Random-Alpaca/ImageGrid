import { useState } from "react";
import type { Photo } from "../types";
import { Code, ErrorText, inputClass, PrimaryButton, SecondaryButton, Section } from "./ui";

interface BulkImportProps {
  onAppend: (photos: Photo[]) => void;
  onReplace: (photos: Photo[]) => void;
}

/** Adds many photos at once from pasted JSON. */
export function BulkImport({ onAppend, onReplace }: BulkImportProps) {
  const [text, setText] = useState("");
  const { photos, error } = parsePhotos(text);

  const importWith = (action: (photos: Photo[]) => void) => () => {
    if (!photos) return;
    action(photos);
    setText("");
  };

  return (
    <Section
      title="Bulk import"
      description={
        <>
          Paste a JSON array of photos. Each item needs <Code>src</Code> and <Code>title</Code>;{" "}
          <Code>caption</Code>, <Code>alt</Code>, and <Code>portfolios</Code> (array of strings) are
          optional.
        </>
      }
    >
      <textarea
        className={`${inputClass} min-h-36 resize-y font-mono text-xs`}
        placeholder={`[\n  { "src": "https://…", "title": "…", "caption": "…" },\n  …\n]`}
        value={text}
        onChange={(e) => setText(e.target.value)}
        spellCheck={false}
      />
      <ErrorText>{error}</ErrorText>
      {photos && (
        <p className="mt-2 text-sm text-[#9fd9a4]">
          {photos.length} photo{photos.length === 1 ? "" : "s"} ready to import.
        </p>
      )}
      <div className="mt-4 flex gap-3">
        <PrimaryButton onClick={importWith(onAppend)} disabled={!photos}>
          Append to list
        </PrimaryButton>
        <SecondaryButton onClick={importWith(onReplace)} disabled={!photos}>
          Replace all
        </SecondaryButton>
      </div>
    </Section>
  );
}

/** Reads `[…]` or `{ "photos": […] }`. Gives the photos, or an error that says what to fix. */
function parsePhotos(text: string): { photos?: Photo[]; error?: string } {
  if (!text.trim()) return {};

  let json;
  try {
    json = JSON.parse(text);
  } catch {
    return { error: "Invalid JSON — check for missing quotes or trailing commas." };
  }
  const items = Array.isArray(json) ? json : json?.photos;
  if (!Array.isArray(items)) {
    return { error: 'Expected a JSON array [ {…}, … ] or an object with a "photos" key.' };
  }

  const isString = (value: unknown) => typeof value === "string";
  for (const [i, item] of items.entries()) {
    for (const field of ["src", "title"]) {
      if (!item?.[field] || !isString(item[field]))
        return { error: `Item ${i + 1}: missing or invalid "${field}" (string required).` };
    }
  }
  return {
    photos: items.map(({ src, title, caption, alt, portfolios }) => ({
      src,
      title,
      caption: isString(caption) ? caption : "",
      ...(isString(alt) ? { alt } : {}),
      ...(Array.isArray(portfolios) ? { portfolios: portfolios.filter(isString) } : {}),
    })),
  };
}
