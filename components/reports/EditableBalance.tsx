"use client";

import { useEffect, useRef, useState } from "react";
import { PencilLine, RotateCcw } from "lucide-react";

import { fmtZAR } from "@/lib/money";
import { cn } from "@/lib/utils";

interface EditableBalanceProps {
  /** Auto-derived value. */
  auto: number;
  /** Optional user override. Pass undefined when not overridden. */
  override?: number;
  /** Called with the new value, or undefined to revert to auto. */
  onChange: (value: number | undefined) => void;
  /** "right" inside table cells; "inline" when used in summary cards. */
  align?: "left" | "right";
  /** Visual size hint. */
  size?: "sm" | "md" | "lg";
  /** Disable editing entirely (read-only). */
  readOnly?: boolean;
}

const round2 = (v: number) => Math.round(v * 100) / 100;

export function EditableBalance({
  auto,
  override,
  onChange,
  align = "right",
  size = "sm",
  readOnly = false,
}: EditableBalanceProps) {
  const isOverridden =
    override !== undefined && Math.abs(override - auto) >= 0.01;
  const value = override ?? auto;

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  function startEdit() {
    if (readOnly) return;
    setDraft(String(round2(value)));
    setEditing(true);
  }

  function commit() {
    const parsed = parseFloat(draft);
    if (Number.isNaN(parsed)) {
      setEditing(false);
      return;
    }
    const next = Math.max(0, round2(parsed));
    if (Math.abs(next - auto) < 0.01) {
      onChange(undefined);
    } else {
      onChange(next);
    }
    setEditing(false);
  }

  function cancel() {
    setEditing(false);
  }

  if (editing) {
    return (
      <div
        className={cn(
          "inline-flex items-center gap-1 rounded-xl bg-white border border-primary/40 ring-2 ring-primary/20 px-2 py-1",
          align === "right" && "justify-end",
        )}
      >
        <span className="text-muted-foreground text-xs">R</span>
        <input
          ref={inputRef}
          type="number"
          step="0.01"
          inputMode="decimal"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commit();
            }
            if (e.key === "Escape") {
              e.preventDefault();
              cancel();
            }
          }}
          className={cn(
            "border-0 bg-transparent outline-none tabular-nums w-24 text-right",
            size === "lg" && "text-lg font-semibold w-32",
            size === "md" && "text-base w-28",
            size === "sm" && "text-sm",
          )}
        />
      </div>
    );
  }

  return (
    <span
      className={cn(
        "group inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 transition-colors",
        align === "right" && "justify-end",
        !readOnly && "cursor-text hover:bg-white/70",
        isOverridden && "bg-amber-200/40 hover:bg-amber-200/55",
      )}
      onClick={startEdit}
      role={readOnly ? undefined : "button"}
      tabIndex={readOnly ? -1 : 0}
      onKeyDown={(e) => {
        if (readOnly) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          startEdit();
        }
      }}
      title={
        isOverridden
          ? `Auto: ${fmtZAR(auto)} — you set ${fmtZAR(value)}`
          : readOnly
            ? undefined
            : "Click to edit"
      }
    >
      <span
        className={cn(
          "tabular-nums",
          size === "lg" && "text-lg font-semibold",
          size === "md" && "text-base font-semibold",
          size === "sm" && "text-sm",
          isOverridden && "text-amber-900 font-semibold",
        )}
      >
        {fmtZAR(value)}
      </span>
      {isOverridden && (
        <span
          className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0"
          aria-hidden
        />
      )}
      {!readOnly && !isOverridden && (
        <PencilLine
          className="h-3 w-3 text-muted-foreground/70 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
          aria-hidden
        />
      )}
      {isOverridden && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onChange(undefined);
          }}
          className="opacity-0 group-hover:opacity-100 transition-opacity h-4 w-4 rounded hover:bg-amber-300/60 flex items-center justify-center shrink-0"
          aria-label="Revert to auto"
          title="Revert to auto"
        >
          <RotateCcw className="h-2.5 w-2.5 text-amber-900" />
        </button>
      )}
    </span>
  );
}
