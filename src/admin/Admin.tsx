import { useState } from "react";
import { Analytics } from "@vercel/analytics/react";
import type { Photo } from "../types";
import { Editor } from "./Editor";
import { Login } from "./Login";

/** The hidden /admin page: a passphrase first, then the photo editor. */
export default function Admin() {
  const [session, setSession] = useState<{ passphrase: string; photos: Photo[] } | null>(null);

  return (
    <>
      {session ? (
        <Editor passphrase={session.passphrase} savedPhotos={session.photos} />
      ) : (
        <Login onUnlock={(passphrase, photos) => setSession({ passphrase, photos })} />
      )}
      <Analytics />
    </>
  );
}
