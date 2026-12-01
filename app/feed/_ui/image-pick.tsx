"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { uploadProfileImage } from "@/lib/actions/feed-profile";

// Pick a picture from the phone's gallery or camera; it is resized on the phone before upload.
async function shrink(file: File, kind: "avatar" | "banner"): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = bad;
      i.src = url;
    });
    const [W, H] = kind === "avatar" ? [480, 480] : [1500, 500];
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d")!;
    // cover-crop to the target shape
    const s = Math.max(W / img.width, H / img.height);
    const w = img.width * s, h = img.height * s;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, W, H);
    g.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
    return await new Promise<Blob>((ok) => c.toBlob((b) => ok(b!), "image/jpeg", 0.84));
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function ImagePick({ kind, label, className }: { kind: "avatar" | "banner"; label: string; className?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const router = useRouter();
  const onPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setErr("");
    setBusy(true);
    try {
      const blob = await shrink(f, kind);
      const fd = new FormData();
      fd.set("kind", kind);
      fd.set("file", new File([blob], kind + ".jpg", { type: "image/jpeg" }));
      const r = await uploadProfileImage(fd);
      if (r.error) setErr(r.error);
      else router.refresh();
    } catch {
      setErr("This picture could not be read. Try another one.");
    }
    setBusy(false);
  };
  return (
    <>
      <button type="button" className={className || "x-pick-btn"} onClick={() => ref.current?.click()} disabled={busy} aria-label={label}>
        {busy ? "Uploading…" : label}
      </button>
      <input ref={ref} type="file" accept="image/*" hidden onChange={onPick} />
      {err && <span className="x-err" role="alert" style={{ position: "absolute", left: 16, bottom: -24, fontSize: 13 }}>{err}</span>}
    </>
  );
}
