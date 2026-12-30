import { useState } from "react";
import { notifyError } from "@/hooks/use-toast";

const ADD = "__add__";

interface Props {
  value: string;
  onChange: (v: string) => void;
  options: readonly string[];
  placeholder?: string;
  /** Text of the last option; pass "" to hide it. */
  addLabel?: string;
  /** Saves the new name first (e.g. creates a group). Without it the name is just used. */
  onAdd?: (name: string) => Promise<string>;
  className?: string;
  required?: boolean;
}

/** Dropdown whose last option lets the user type a value that is not in the list. */
export function CreatableSelect({
  value,
  onChange,
  options,
  placeholder = "Select...",
  addLabel = "+ Other",
  onAdd,
  className = "w-full border-2 border-black px-3 py-2 text-sm font-medium outline-none bg-white",
  required,
}: Props) {
  const [draft, setDraft] = useState<string | null>(null);

  const confirm = async () => {
    const name = (draft || "").trim();
    if (!name) return setDraft(null);
    // Same name in another case: use the existing one instead of a duplicate.
    const existing = options.find(
      (o) => o.toLowerCase() === name.toLowerCase(),
    );
    try {
      onChange(existing || (onAdd ? await onAdd(name) : name));
      setDraft(null);
    } catch (e) {
      notifyError(e);
    }
  };

  if (draft !== null) {
    return (
      <div className="flex gap-2 min-w-0">
        <input
          autoFocus
          value={draft}
          maxLength={60}
          onChange={(e) => setDraft(e.target.value)}
          // Going straight to Save without pressing Add keeps the typed name.
          onBlur={confirm}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              confirm();
            }
            if (e.key === "Escape") setDraft(null);
          }}
          placeholder="Type name"
          className={`${className} min-w-0`}
        />
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={confirm}
          className="border-2 border-black px-3 text-sm font-bold shrink-0"
        >
          Add
        </button>
        <button
          type="button"
          aria-label="Cancel"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setDraft(null)}
          className="border-2 border-black px-3 text-sm font-bold shrink-0"
        >
          X
        </button>
      </div>
    );
  }

  return (
    <select
      value={value}
      required={required}
      onChange={(e) =>
        e.target.value === ADD ? setDraft("") : onChange(e.target.value)
      }
      className={className}
    >
      <option value="">{placeholder}</option>
      {value && !options.includes(value) && (
        <option value={value}>{value}</option>
      )}
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
      {addLabel && <option value={ADD}>{addLabel}</option>}
    </select>
  );
}
