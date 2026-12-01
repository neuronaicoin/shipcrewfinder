"use client";
import { useRef, useState } from "react";
import { shrinkImage } from "@/lib/feed/shrink";
import { Ico } from "./icons";

// One photo for a post: picked from the gallery or camera, shrunk on the phone, then sent with the form.
export default function PhotoField({ name = "image", initial, onRemoveInitial, resetKey }: { name?: string; initial?: string | null; onRemoveInitial?: () => void; resetKey?: number }) {
  const pick = useRef<HTMLInputElement>(null);
  const real = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(initial || null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [lastKey, setLastKey] = useState(resetKey);
  if (resetKey !== lastKey) {
    setLastKey(resetKey);
    setPreview(null);
  }
  const onPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setErr("");
    setBusy(true);
    try {
      const small = await shrinkImage(f);
      const dt = new DataTransfer();
      dt.items.add(small);
      if (real.current) real.current.files = dt.files;
      setPreview(URL.createObjectURL(small));
    } catch {
      setErr("This picture could not be read.");
    }
    setBusy(false);
  };
  const clear = () => {
    if (real.current) real.current.value = "";
    setPreview(null);
    onRemoveInitial?.();
  };
  return (
    <div className="x-photo">
      <input ref={real} type="file" name={name} accept="image/jpeg" hidden />
      <input ref={pick} type="file" accept="image/*" hidden onChange={onPick} />
      {preview ? (
        <div className="x-pprev">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="" />
          <button type="button" onClick={clear} aria-label="Remove photo">
            ✕
          </button>
        </div>
      ) : (
        <button type="button" className="x-ac" onClick={() => pick.current?.click()} disabled={busy} aria-label="Add a photo" title="Add a photo">
          {Ico.image} <span style={{ fontSize: 14, fontWeight: 600 }}>{busy ? "Preparing…" : "Photo"}</span>
        </button>
      )}
      {err && <span className="x-err">{err}</span>}
    </div>
  );
}
