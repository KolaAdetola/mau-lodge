"use client";

import { useState } from "react";
import { ActionForm } from "@/components/admin/ActionForm";
import { saveFaq } from "@/lib/admin/actions";

type Item = { q: string; a: string };

/** Add, edit, reorder and remove FAQ entries, then save them all at once. */
export function FaqEditor({ initial }: { initial: Item[] }) {
  const [items, setItems] = useState<Item[]>(initial.length ? initial : [{ q: "", a: "" }]);

  const update = (i: number, patch: Partial<Item>) => setItems((list) => list.map((it, k) => (k === i ? { ...it, ...patch } : it)));
  const move = (i: number, by: number) =>
    setItems((list) => {
      const j = i + by;
      if (j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  return (
    <ActionForm action={saveFaq} submit="Save FAQ">
      <input type="hidden" name="items" value={JSON.stringify(items)} />
      {items.map((item, i) => (
        <fieldset key={i} className="m-0 rounded-[10px] border border-line p-3">
          <legend className="a-muted px-1">Question {i + 1}</legend>
          <label htmlFor={`faq-q-${i}`} className="a-label">Question</label>
          <input id={`faq-q-${i}`} value={item.q} onChange={(e) => update(i, { q: e.target.value })} placeholder="e.g. Can visitors stay overnight?" className="a-input" />
          <label htmlFor={`faq-a-${i}`} className="a-label mt-3">Answer</label>
          <textarea id={`faq-a-${i}`} value={item.a} onChange={(e) => update(i, { a: e.target.value })} rows={3} className="a-input" />
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="a-btn !min-h-11" aria-label={`Move question ${i + 1} up`}>Up</button>
            <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} className="a-btn !min-h-11" aria-label={`Move question ${i + 1} down`}>Down</button>
            <button type="button" onClick={() => setItems((list) => list.filter((_, k) => k !== i))} className="a-btn a-btn-danger !min-h-11" aria-label={`Remove question ${i + 1}`}>Remove</button>
          </div>
        </fieldset>
      ))}
      <div>
        <button type="button" onClick={() => setItems((list) => [...list, { q: "", a: "" }])} className="a-btn">Add a question</button>
      </div>
      <p className="a-muted m-0">Changes aren’t live until you press Save FAQ. Entries with an empty question or answer are skipped.</p>
    </ActionForm>
  );
}
