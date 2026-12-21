/** A photo as it's saved, and as admin edits it. */
export type Photo = {
  src: string;
  title: string;
  caption: string;
  /** Text for screen readers. Defaults to the title. */
  alt?: string;
  location?: string;
  /** The categories it shows under. None means "Uncategorized". */
  portfolios?: string[];
  /** Filled in by the server on save (api/_tone.ts): the dominant colour as #rrggbb. */
  colour?: string;
  /** Filled in by the server on save: 16 hex digits that are similar for similar photos. */
  hash?: string;
};
