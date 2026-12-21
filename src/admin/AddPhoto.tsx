import { useState } from "react";
import type { Photo } from "../types";
import { ErrorText, inputClass, parsePortfolios, PrimaryButton, Section } from "./ui";

const EMPTY = { src: "", title: "", caption: "", portfolios: "" };

/** The form that adds one photo to the end of the list. */
export function AddPhoto({ onAdd }: { onAdd: (photo: Photo) => void }) {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState<string | null>(null);

  const field = (name: keyof typeof EMPTY) => ({
    value: form[name],
    onChange: (e: { target: { value: string } }) => setForm({ ...form, [name]: e.target.value }),
  });
  const src = form.src.trim();

  const add = () => {
    const title = form.title.trim();
    if (!src) return setError("An image URL is required.");
    if (!title) return setError("A title is required.");
    const portfolios = parsePortfolios(form.portfolios);
    onAdd({ src, title, caption: form.caption.trim(), ...(portfolios.length ? { portfolios } : {}) });
    setError(null);
    setForm(EMPTY);
  };

  return (
    <Section title="Add a photo">
      <div className="grid gap-3">
        <input className={inputClass} placeholder="Image URL (https://… or /photos/file.jpg)" {...field("src")} />
        <input className={inputClass} placeholder="Title" {...field("title")} />
        <textarea
          className={`${inputClass} min-h-24 resize-y`}
          placeholder="Caption (optional)"
          {...field("caption")}
        />
        <textarea
          className={`${inputClass} min-h-20 resize-y`}
          placeholder="Portfolios, one per line (optional)"
          {...field("portfolios")}
        />
        {src && (
          <img
            src={src}
            alt="Preview"
            className="max-h-48 w-full rounded-xl object-cover"
            onError={(e) => (e.currentTarget.style.display = "none")}
            onLoad={(e) => (e.currentTarget.style.display = "block")}
          />
        )}
        <ErrorText>{error}</ErrorText>
        <PrimaryButton className="justify-self-start" onClick={add}>
          Add photo
        </PrimaryButton>
      </div>
    </Section>
  );
}
