"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { addComment, sendChat, type FormState } from "@/lib/actions/feed";
import MentionField from "./mention-field";

export function CommentForm({ post }: { post: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addComment, {});
  const ref = useRef<HTMLFormElement>(null);
  const router = useRouter();
  useEffect(() => {
    if (state.ok) {
      ref.current?.reset();
      router.refresh();
    }
  }, [state.ok, state.at, router]);
  useEffect(() => {
    if (location.hash !== "#reply") return;
    const t = setTimeout(() => {
      const el = ref.current?.querySelector<HTMLInputElement>('input[name="body"]');
      el?.focus();
      el?.scrollIntoView({ block: "center" });
    }, 250);
    return () => clearTimeout(t);
  }, []);
  return (
    <form ref={ref} action={action} className="x-send" id="reply">
      <input type="hidden" name="post" value={post} />
      <MentionField name="body" placeholder="Write a comment · @ to tag" ariaLabel="Comment" maxLength={600} required resetKey={state.at} />
      <button className="x-btn gd" disabled={pending}>{pending ? "…" : "Reply"}</button>
      {state.error && <span className="x-err" role="alert">{state.error}</span>}
    </form>
  );
}

export function ChatForm({ conv }: { conv: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(sendChat, {});
  const ref = useRef<HTMLFormElement>(null);
  const router = useRouter();
  useEffect(() => {
    if (state.ok) {
      ref.current?.reset();
      router.refresh();
      setTimeout(() => window.scrollTo({ top: document.body.scrollHeight }), 120);
    }
  }, [state.ok, state.at, router]);
  useEffect(() => {
    window.scrollTo({ top: document.body.scrollHeight });
    const t = setInterval(() => router.refresh(), 10000);
    return () => clearInterval(t);
  }, [router]);
  return (
    <form ref={ref} action={action} className="x-send">
      <input type="hidden" name="conv" value={conv} />
      <input name="body" placeholder="Write a message" aria-label="Message" maxLength={2000} autoComplete="off" required />
      <button className="x-btn gd" disabled={pending}>{pending ? "…" : "Send"}</button>
      {state.error && <span className="x-err" role="alert">{state.error}</span>}
    </form>
  );
}
