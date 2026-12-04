"use client";
import {
  useActionState,
  useEffect,
  useState,
  useContext,
  createContext,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { Upload, LoaderCircle, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "./button";
import type { Feedback } from "@/lib/validation";
type Action = (s: Feedback, f: FormData) => Promise<Feedback>;
const UploadContext = createContext<(delta: number) => void>(() => {});
export function ActionForm({
  action,
  children,
  submit = "Save changes",
  className = "",
  hidden = {},
  variant = "primary",
}: {
  action: Action;
  children?: ReactNode;
  submit?: string;
  className?: string;
  hidden?: Record<string, string>;
  variant?: "primary" | "secondary" | "ghost" | "danger";
}) {
  const [state, send, pending] = useActionState(action, {
      ok: false,
      message: "",
    }),
    router = useRouter();

  const [uploads, setUploads] = useState(0);

  useEffect(() => {
    if (state.ok) {
      if (state.href) router.push(state.href);
      else router.refresh();
    }
  }, [state, router]);

  return (
    <UploadContext.Provider value={(delta) => setUploads((n) => n + delta)}>
      <form action={send} className={"action-form " + className}>
        {Object.entries(hidden).map(([k, v]) => (
          <input key={k} type="hidden" name={k} value={v} />
        ))}
        {children}

        <Button
          type="submit"
          variant={variant}
          disabled={pending || uploads > 0}
        >
          {pending && <LoaderCircle size={16} className="spin" />}
          {pending ? "Saving…" : submit}
        </Button>

        {state.message && (
          <p
            className={"feedback " + (state.ok ? "success" : "failure")}
            role="status"
          >
            {state.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            {state.message}
          </p>
        )}
      </form>
    </UploadContext.Provider>
  );
}
export function Field({
  name,
  label,
  type = "text",
  value = "",
  required = true,
  options,
  placeholder,
  min,
  max,
}: {
  name: string;
  label: string;
  type?: string;
  value?: string | number;
  required?: boolean;
  options?: (string | { value: string; label: string })[];
  placeholder?: string;
  min?: number;
  max?: number;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {options ? (
        <select name={name} defaultValue={value} required={required}>
          {!required && <option value="">None</option>}
          {options.map((o) =>
            typeof o === "string" ? (
              <option key={o}>{o}</option>
            ) : (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ),
          )}
        </select>
      ) : type === "textarea" ? (
        <textarea
          name={name}
          defaultValue={value}
          required={required}
          placeholder={placeholder}
          rows={3}
        />
      ) : (
        <input
          name={name}
          type={type}
          defaultValue={value}
          required={required}
          placeholder={placeholder}
          min={min}
          max={max}
        />
      )}
    </label>
  );
}
export function Check({
  name,
  children,
  value = false,
  required = false,
}: {
  name: string;
  children: ReactNode;
  value?: boolean;
  required?: boolean;
}) {
  return (
    <label className="check">
      <input
        type="checkbox"
        name={name}
        defaultChecked={value}
        required={required}
      />
      {children}
    </label>
  );
}
export function ImageUpload({
  name,
  label,
  purpose,
  value = "",
}: {
  name: string;
  label: string;
  purpose: "game" | "content" | "avatar" | "support";
  value?: string | null;
}) {
  const [url, setUrl] = useState(value ?? ""),
    [busy, setBusy] = useState(false),
    [err, setErr] = useState("");
  const track = useContext(UploadContext);

  return (
    <div className="field">
      <span>{label}</span>
      {url && (
        <div className="upload-preview">
          {purpose === "support" ? (
            <a href={url} target="_blank" rel="noreferrer">
              View attachment
            </a>
          ) : (
            <img src={url} alt={label + " preview"} />
          )}
          <button type="button" onClick={() => setUrl("")}>
            Remove
          </button>
        </div>
      )}

      <input type="hidden" name={name} value={url} />
      <label className="upload">
        <Upload size={16} />
        {busy ? "Uploading…" : "Choose image"}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={busy}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.currentTarget.value = "";
            if (!file) return;
            if (file.size > 3 * 1024 * 1024) {
              setErr("Maximum size is 3 MB.");
              return;
            }
            setErr("");
            setBusy(true);
            track(1);
            try {
              const body = new FormData();
              body.set("file", file);
              body.set("purpose", purpose);
              const res = await fetch("/api/upload", { method: "POST", body });
              const json = await res.json();
              if (!res.ok) throw Error(json.error);
              setUrl(json.url);
            } catch (e) {
              setErr(e instanceof Error ? e.message : "Upload failed.");
            } finally {
              setBusy(false);
              track(-1);
            }
          }}
        />
      </label>
      <small>JPG, PNG or WebP · up to 3 MB</small>
      {err && (
        <span role="alert" className="failure">
          {err}
        </span>
      )}
    </div>
  );
}
