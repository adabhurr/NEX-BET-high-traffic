"use client";
import Link from "next/link";
import { useState, useRef } from "react";
import {
  GripVertical,
  ChevronUp,
  ChevronDown,
  Gamepad2,
  Trash2,
} from "lucide-react";
import { gameAction } from "@/app/actions/games";
import { ActionForm, Check } from "@/components/ui/forms";
type Row = {
  id: string;
  name: string;
  category: string;
  status: string;
  thumbnail: string | null;
};
export function Catalog({
  rows,
  orderable,
}: {
  rows: Row[];
  orderable: boolean;
}) {
  const [order, setOrder] = useState(rows.map((r) => r.id)),
    [selected, setSelected] = useState<string[]>([]),
    [mode, setMode] = useState("DISABLED"),
    [remove, setRemove] = useState<Row | null>(null),
    [drag, setDrag] = useState<string | null>(null);

  const dialog = useRef<HTMLDialogElement>(null);
  const byId = new Map(rows.map((r) => [r.id, r])),
    ids = order.filter((k) => byId.has(k));

  function move(source: string, to: string) {
    if (!orderable || source === to) return;
    setOrder((prev) => {
      const result = prev.filter((x) => x !== source);
      result.splice(prev.indexOf(to), 0, source);
      return result;
    });
  }

  return (
    <>
      <div className="catalog">
        {ids.map((key, i) => {
          const r = byId.get(key)!;
          return (
            <article
              className="catalog-row"
              key={key}
              onDragOver={(e) => {
                if (orderable) e.preventDefault();
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (drag) move(drag, key);
                setDrag(null);
              }}
            >
              <input
                type="checkbox"
                aria-label={"Select " + r.name}
                checked={selected.includes(key)}
                onChange={(e) =>
                  setSelected(
                    e.target.checked
                      ? [...selected, key]
                      : selected.filter((s) => s !== key),
                  )
                }
              />
              {orderable && (
                <span
                  draggable
                  onDragStart={() => setDrag(key)}
                  title="Drag to reorder"
                  className="drag"
                >
                  <GripVertical size={17} />
                </span>
              )}
              {r.thumbnail ? (
                <img src={r.thumbnail} alt="" />
              ) : (
                <Gamepad2 size={25} />
              )}
              <div className="catalog-name">
                <Link href={"/admin/games/" + key}>{r.name}</Link>
                <small>
                  {r.category} · {r.status}
                </small>
              </div>

              {orderable && (
                <span className="controls">
                  <button
                    aria-label={"Move " + r.name + " up"}
                    disabled={i === 0}
                    onClick={() => move(key, ids[i - 1])}
                  >
                    <ChevronUp size={16} />
                  </button>
                  <button
                    aria-label={"Move " + r.name + " down"}
                    disabled={i === ids.length - 1}
                    onClick={() => move(key, ids[i + 1])}
                  >
                    <ChevronDown size={16} />
                  </button>
                </span>
              )}

              <Link href={"/admin/games/" + key + "/preview"}>Preview</Link>
              <details className="row-menu">
                <summary>Manage</summary>
                <div>
                  <Link href={"/admin/games/" + key}>Edit listing</Link>
                  <ActionForm
                    action={gameAction}
                    hidden={{ op: "duplicate", id: key }}
                    submit="Duplicate"
                    variant="ghost"
                  />
                  <button
                    onClick={() => {
                      setRemove(r);
                      dialog.current?.showModal();
                    }}
                  >
                    <Trash2 size={14} />
                    Delete
                  </button>
                </div>
              </details>
            </article>
          );
        })}
      </div>

      {ids.length > 1 && orderable && (
        <ActionForm
          action={gameAction}
          hidden={{ op: "order" }}
          submit="Save display order"
          variant="secondary"
        >
          {ids.map((k) => (
            <input key={k} type="hidden" name="ids" value={k} />
          ))}
        </ActionForm>
      )}

      {!!selected.length && (
        <ActionForm
          action={gameAction}
          hidden={{ op: "bulk" }}
          submit={"Apply to " + selected.length + " selected"}
        >
          {selected.map((k) => (
            <input key={k} name="ids" type="hidden" value={k} />
          ))}
          <label>
            Bulk action{" "}
            <select
              name="status"
              value={mode}
              onChange={(e) => setMode(e.target.value)}
            >
              <option value="DISABLED">Disable</option>
              <option value="PUBLISHED">Publish</option>
            </select>
          </label>
          {mode === "PUBLISHED" && (
            <Check name="approved" required>
              All selected games are approved for non-cash play.
            </Check>
          )}
        </ActionForm>
      )}

      <dialog
        ref={dialog}
        className="glass dialog"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <h2>Delete {remove?.name}?</h2>
        <p>The listing will be removed. Existing play history is retained.</p>
        {remove && (
          <ActionForm
            action={gameAction}
            hidden={{ op: "delete", id: remove.id }}
            submit="Delete listing"
            variant="danger"
          >
            <Check name="confirm" required>
              Confirm permanent deletion
            </Check>
          </ActionForm>
        )}
        <button
          className="button secondary"
          onClick={() => dialog.current?.close()}
        >
          Cancel
        </button>
      </dialog>
    </>
  );
}
