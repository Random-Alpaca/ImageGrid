import { useState } from "react";
import { Loader2, Lock } from "lucide-react";
import { fetchPhotosForEditing, verifyPassphrase } from "../photoApi";
import type { Photo } from "../types";
import { ErrorText, inputClass } from "./ui";

interface LoginProps {
  onUnlock: (passphrase: string, photos: Photo[]) => void;
}

/** Asks for the passphrase, then loads the photos to edit. */
export function Login({ onUnlock }: LoginProps) {
  const [passphrase, setPassphrase] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const unlock = async () => {
    if (!passphrase) return setError("Enter the passphrase.");
    setChecking(true);
    setError(null);
    if (await verifyPassphrase(passphrase)) {
      // Open the editor only with the real, current list in it.
      try {
        return onUnlock(passphrase, await fetchPhotosForEditing());
      } catch {
        setError("Your photos couldn't be loaded, so editing is off for now. Try again in a moment.");
      }
    } else {
      setError("Incorrect passphrase (or the backend isn't deployed yet).");
    }
    setChecking(false);
  };

  return (
    <main className="grid min-h-screen place-items-center bg-black px-5 text-white">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full bg-white/8">
            <Lock className="size-5" />
          </span>
          <div>
            <h1 className="text-xl tracking-tight">Manage photos</h1>
            <p className="text-sm text-white/50">Enter your passphrase</p>
          </div>
        </div>
        <input
          type="password"
          className={inputClass}
          placeholder="Passphrase"
          value={passphrase}
          onChange={(e) => setPassphrase(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && unlock()}
          autoFocus
        />
        <ErrorText>{error}</ErrorText>
        <button
          onClick={unlock}
          disabled={checking}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-medium text-black transition hover:scale-[1.02] disabled:opacity-60"
        >
          {checking && <Loader2 className="size-4 animate-spin" />}
          {checking ? "Checking…" : "Unlock"}
        </button>
        <a
          href="/"
          className="mt-6 block text-center text-sm text-white/50 underline-offset-4 hover:underline"
        >
          ← Back to portfolio
        </a>
      </div>
    </main>
  );
}
