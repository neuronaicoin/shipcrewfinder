"use client";
import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { editPost, type FormState } from "@/lib/actions/feed";
import PhotoField from "./photo-field";
import MentionField from "./mention-field";
import { Ico } from "./icons";

export default function EditPost({ id, body, image }: { id: string; body: string; image?: string | null }) {
  const [open, setOpen] = useState(false);
  const [len, setLen] = useState(body.length);
  const [removed, setRemoved] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(editPost, {});
  const router = useRouter();
  useEffect(() => {
    if (state.ok) {
      setOpen(false);
      router.refresh();
    }
  }, [state.ok, state.at, router]);
  if (!open)
    return (
      <button type="button" className="x-ac x-editb" onClick={() => setOpen(true)} aria-label="Edit post" title="Edit post">
        {Ico.edit}
      </button>
    );
  return (
    <form action={action} className="x-editf">
      <input type="hidden" name="id" value={id} />
      {removed && <input type="hidden" name="removeImage" value="1" />}
      <MentionField name="body" defaultValue={body} maxLength={150} rows={3} multiline autoFocus onLength={setLen} ariaLabel="Edit post text" />
      <div className="x-crow">
        <PhotoField initial={removed ? null : image} onRemoveInitial={() => setRemoved(true)} />
        <span className={"x-count" + (len > 135 ? " warn" : "")}>{len}/150</span>
        <button type="button" className="x-btn sm ln" onClick={() => setOpen(false)}>
          Cancel
        </button>
        <button className="x-btn sm gd" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
      {state.error && <span className="x-err" role="alert">{state.error}</span>}
    </form>
  );
}
