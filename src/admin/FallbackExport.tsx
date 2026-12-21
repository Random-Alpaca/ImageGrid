import { useState } from "react";
import { Check, Copy } from "lucide-react";
import type { Photo } from "../types";
import { Code, SecondaryButton, Section } from "./ui";

const toPhotosFile = (photos: Photo[]) => `import type { Photo } from "./types";

// The photos to show if the backend is unavailable. You normally manage photos
// at /admin, and its "Copy photos.ts" button gives you a new version of this file.
export const photos: Photo[] = ${JSON.stringify(photos, null, 2)};
`;

/** Shows the list as the contents of src/photos.ts, ready to paste over that file. */
export function FallbackExport({ photos }: { photos: Photo[] }) {
  const [copied, setCopied] = useState(false);
  const file = toPhotosFile(photos);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(file);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the code is visible below to copy by hand */
    }
  };

  return (
    <Section
      title="Static fallback (optional)"
      description={
        <>
          The live site uses the backend. If you also want to update the built-in fallback list,
          copy this into <Code>src/photos.ts</Code> and redeploy.
        </>
      }
    >
      <SecondaryButton onClick={copy}>
        {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        {copied ? "Copied!" : "Copy photos.ts"}
      </SecondaryButton>
      <pre className="mt-4 max-h-60 overflow-auto rounded-xl border border-white/10 bg-black/60 p-4 text-xs leading-5 text-white/70">
        {file}
      </pre>
    </Section>
  );
}
