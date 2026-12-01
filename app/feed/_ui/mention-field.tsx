"use client";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { searchPeople, type Person } from "@/lib/actions/feed-mentions";
import { rankLabel } from "@/lib/feed/constants";
import Av from "./avatar";

// Text field with @tagging: type @ and a few letters, pick a person or company from the list.
// Picked people are sent in a hidden "mentions" field so they get a notification.
type Props = {
  name: string;
  multiline?: boolean;
  rows?: number;
  maxLength?: number;
  placeholder?: string;
  defaultValue?: string;
  required?: boolean;
  autoFocus?: boolean;
  ariaLabel?: string;
  onLength?: (n: number) => void;
  resetKey?: number;
};

const MentionField = forwardRef<HTMLTextAreaElement | HTMLInputElement | null, Props>(function MentionField(p, outer) {
  const ref = useRef<HTMLTextAreaElement & HTMLInputElement>(null);
  useImperativeHandle(outer, () => ref.current as HTMLTextAreaElement);
  const [list, setList] = useState<Person[]>([]);
  const [tagged, setTagged] = useState<Person[]>([]);
  const [range, setRange] = useState<[number, number] | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [lastKey, setLastKey] = useState(p.resetKey);
  if (p.resetKey !== lastKey) {
    setLastKey(p.resetKey);
    setTagged([]);
    setList([]);
  }
  useEffect(() => () => clearTimeout(timer.current), []);

  const onInput = (e: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) => {
    const el = e.target;
    p.onLength?.(el.value.length);
    const caret = el.selectionStart ?? el.value.length;
    const before = el.value.slice(0, caret);
    const m = before.match(/(^|\s)@([\p{L}\p{N}._-]{2,30})$/u);
    clearTimeout(timer.current);
    if (!m) {
      setList([]);
      setRange(null);
      return;
    }
    const start = caret - m[2].length - 1;
    setRange([start, caret]);
    timer.current = setTimeout(async () => setList(await searchPeople(m[2])), 220);
  };

  const pick = (person: Person) => {
    const el = ref.current;
    if (!el || !range) return;
    const v = el.value;
    const insert = "@" + person.name + " ";
    const next = (v.slice(0, range[0]) + insert + v.slice(range[1])).slice(0, p.maxLength || 10000);
    el.value = next;
    p.onLength?.(next.length);
    const pos = Math.min(next.length, range[0] + insert.length);
    el.focus();
    el.setSelectionRange(pos, pos);
    setTagged((t) => (t.some((x) => x.id === person.id) ? t : [...t, person].slice(0, 5)));
    setList([]);
    setRange(null);
  };

  const common = {
    name: p.name,
    maxLength: p.maxLength,
    placeholder: p.placeholder,
    defaultValue: p.defaultValue,
    required: p.required,
    autoFocus: p.autoFocus,
    "aria-label": p.ariaLabel,
    autoComplete: "off",
    onChange: onInput,
    onBlur: () => setTimeout(() => setList([]), 180),
  };
  return (
    <div className="x-mf">
      {p.multiline ? <textarea ref={ref} rows={p.rows || 2} {...common} /> : <input ref={ref} {...common} />}
      <input type="hidden" name="mentions" value={tagged.map((t) => t.id).join(",")} />
      {list.length > 0 && (
        <div className="x-mlist" role="listbox">
          {list.map((x) => (
            <button key={x.id} type="button" role="option" aria-selected={false} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(x)}>
              <Av name={x.name} src={x.avatar} cls={x.kind === "company" ? "n" : ""} />
              <span>
                <b>{x.name}</b>
                <small>{x.kind === "company" ? "Company" : rankLabel(x.rank) || "Seafarer"}</small>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
});

export default MentionField;
