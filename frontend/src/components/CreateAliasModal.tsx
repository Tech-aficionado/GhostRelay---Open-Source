"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { getToken } from "@/lib/auth";
import * as api from "@/lib/api";

interface CreateAliasModalProps {
  domain: string;
  onCreate: (label: string, customAlias?: string, notes?: string, category?: string, expiresInDays?: number, maxEmails?: number) => void;
  onClose: () => void;
}

function generateRandomAlias(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

const CUSTOM_ALIAS_REGEX = /^[a-z0-9._-]+$/;
const MIN_CUSTOM_ALIAS_LENGTH = 3;
const MAX_CUSTOM_ALIAS_LENGTH = 30;

const CATEGORIES = [
  { value: "", label: "None" },
  { value: "shopping", label: "Shopping" },
  { value: "social", label: "Social" },
  { value: "finance", label: "Finance" },
  { value: "work", label: "Work" },
  { value: "travel", label: "Travel" },
  { value: "other", label: "Other" },
];

export default function CreateAliasModal({
  domain,
  onCreate,
  onClose,
}: CreateAliasModalProps) {
  const [label, setLabel] = useState("");
  const [notes, setNotes] = useState("");
  const [category, setCategory] = useState("");
  const [useCustom, setUseCustom] = useState(false);
  const [customAlias, setCustomAlias] = useState("");
  const [customError, setCustomError] = useState("");
  const [availabilityStatus, setAvailabilityStatus] = useState<"idle" | "checking" | "available" | "taken">("idle");
  const [randomPreview, setRandomPreview] = useState(generateRandomAlias());
  const [showOptions, setShowOptions] = useState(false);
  const checkTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const customInputRef = useRef<HTMLInputElement>(null);

  const regenerate = useCallback(() => {
    setRandomPreview(generateRandomAlias());
  }, []);

  const validateCustomAlias = (value: string): string => {
    if (!value) return "";
    if (value.length < MIN_CUSTOM_ALIAS_LENGTH) {
      return `Must be at least ${MIN_CUSTOM_ALIAS_LENGTH} characters`;
    }
    if (value.length > MAX_CUSTOM_ALIAS_LENGTH) {
      return `Must be ${MAX_CUSTOM_ALIAS_LENGTH} characters or less`;
    }
    if (!CUSTOM_ALIAS_REGEX.test(value)) {
      return "Only lowercase letters, numbers, dots, hyphens, and underscores";
    }
    if (value.startsWith(".") || value.startsWith("-") || value.startsWith("_")) {
      return "Cannot start with a dot, hyphen, or underscore";
    }
    if (value.endsWith(".") || value.endsWith("-") || value.endsWith("_")) {
      return "Cannot end with a dot, hyphen, or underscore";
    }
    return "";
  };

  const checkAvailability = useCallback(async (alias: string) => {
    const token = getToken();
    if (!token || alias.length < MIN_CUSTOM_ALIAS_LENGTH) {
      setAvailabilityStatus("idle");
      return;
    }

    const error = validateCustomAlias(alias);
    if (error) {
      setAvailabilityStatus("idle");
      return;
    }

    setAvailabilityStatus("checking");
    try {
      const result = await api.checkAliasAvailability(alias, token);
      if (result.available) {
        setAvailabilityStatus("available");
      } else {
        setAvailabilityStatus("taken");
        setCustomError(result.reason || "Already taken");
      }
    } catch {
      setAvailabilityStatus("idle");
    }
  }, []);

  const handleCustomAliasChange = (value: string) => {
    const normalized = value.toLowerCase().trim();
    setCustomAlias(normalized);
    const error = validateCustomAlias(normalized);
    setCustomError(error);
    setAvailabilityStatus("idle");

    if (checkTimeoutRef.current) {
      clearTimeout(checkTimeoutRef.current);
    }

    if (!error && normalized.length >= MIN_CUSTOM_ALIAS_LENGTH) {
      checkTimeoutRef.current = setTimeout(() => {
        checkAvailability(normalized);
      }, 500);
    }
  };

  useEffect(() => {
    return () => {
      if (checkTimeoutRef.current) clearTimeout(checkTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (useCustom) customInputRef.current?.focus();
  }, [useCustom]);

  const [isTemporary, setIsTemporary] = useState(false);
  const [expiresInDays, setExpiresInDays] = useState<number | "">("");
  const [maxEmails, setMaxEmails] = useState<number | "">("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const expDays = isTemporary && expiresInDays ? Number(expiresInDays) : undefined;
    const maxE = isTemporary && maxEmails ? Number(maxEmails) : undefined;

    if (useCustom) {
      const error = validateCustomAlias(customAlias);
      if (error) {
        setCustomError(error);
        return;
      }
      if (availabilityStatus === "taken") return;
      onCreate(label, customAlias, notes || undefined, category || undefined, expDays, maxE);
    } else {
      onCreate(label, undefined, notes || undefined, category || undefined, expDays, maxE);
    }
  };

  const customBlocked = useCustom && (!!customError || !customAlias || availabilityStatus === "taken" || availabilityStatus === "checking");
  const addressBorder = availabilityStatus === "available"
    ? "border-[var(--relay-success)]"
    : availabilityStatus === "taken" || customError
      ? "border-[var(--relay-danger)]"
      : "border-[var(--relay-border)]";

  return (
    <div className="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center px-0 sm:px-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-alias-title"
        className="relative glass-card w-full max-w-md z-10 shadow-2xl rounded-t-3xl sm:rounded-2xl max-h-[88dvh] flex flex-col"
      >
        <div className="sm:hidden w-10 h-1 bg-[var(--relay-border)] rounded-full mx-auto mt-3" aria-hidden="true" />
        <div className="absolute top-0 left-0 right-0 h-[2px] relay-gradient rounded-t-3xl sm:rounded-t-2xl" />

        <form onSubmit={handleSubmit} className="flex flex-col min-h-0 flex-1">
          <div className="overflow-y-auto px-5 pt-4 sm:pt-6 pb-3">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2 id="create-alias-title" className="text-lg font-bold text-[var(--relay-text)]">Create alias</h2>
                <p className="text-xs text-[var(--relay-text-muted)] mt-0.5">Ready to use. Name and limits are optional.</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="w-8 h-8 rounded-lg text-[var(--relay-text-dim)] hover:text-[var(--relay-text)] hover:bg-[var(--relay-card-hover)]"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mx-auto" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-3" role="group" aria-label="Alias type">
              <button
                type="button"
                onClick={() => setUseCustom(false)}
                aria-pressed={!useCustom}
                className={`px-3 py-2.5 rounded-xl text-sm font-semibold border transition-smooth ${
                  !useCustom
                    ? "bg-[var(--relay-primary)]/10 border-[var(--relay-primary)]/40 text-[var(--relay-primary)]"
                    : "border-[var(--relay-border)] text-[var(--relay-text-muted)]"
                }`}
              >
                Random
              </button>
              <button
                type="button"
                onClick={() => setUseCustom(true)}
                aria-pressed={useCustom}
                className={`px-3 py-2.5 rounded-xl text-sm font-semibold border transition-smooth ${
                  useCustom
                    ? "bg-[var(--relay-primary)]/10 border-[var(--relay-primary)]/40 text-[var(--relay-primary)]"
                    : "border-[var(--relay-border)] text-[var(--relay-text-muted)]"
                }`}
              >
                Custom name
              </button>
            </div>

            {useCustom ? (
              <div className="mb-3">
                <label htmlFor="customAlias" className="block text-xs font-medium text-[var(--relay-text-muted)] mb-1.5">
                  Alias name
                </label>
                <div className={`flex items-center bg-[var(--relay-bg)] border rounded-xl overflow-hidden ${addressBorder}`}>
                  <input
                    ref={customInputRef}
                    type="text"
                    id="customAlias"
                    value={customAlias}
                    onChange={(e) => handleCustomAliasChange(e.target.value)}
                    placeholder="your-name"
                    className="flex-1 min-w-0 px-3.5 py-3 bg-transparent text-[var(--relay-text)] text-base focus:outline-none placeholder:text-[var(--relay-text-dim)]"
                    maxLength={MAX_CUSTOM_ALIAS_LENGTH}
                    autoComplete="off"
                    enterKeyHint="done"
                  />
                  <span className="pr-3 text-xs text-[var(--relay-text-dim)] whitespace-nowrap">@{domain}</span>
                </div>
                <p className={`text-[11px] mt-1.5 ${customError || availabilityStatus === "taken" ? "text-[var(--relay-danger)]" : "text-[var(--relay-text-dim)]"}`}>
                  {availabilityStatus === "checking"
                    ? "Checking…"
                    : availabilityStatus === "available" && !customError
                      ? "Available"
                      : customError || "3–30 characters. Letters, numbers, dots, hyphens."}
                </p>
              </div>
            ) : (
              <div className="mb-3 rounded-xl border border-[var(--relay-primary)]/25 bg-[var(--relay-bg)] px-3.5 py-3 flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] uppercase tracking-wide font-semibold text-[var(--relay-text-dim)]">Your new address</p>
                  <p className="font-mono text-[var(--relay-primary)] text-sm sm:text-base font-semibold truncate">
                    {randomPreview}@{domain}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={regenerate}
                  className="shrink-0 text-xs font-semibold border border-[var(--relay-border)] text-[var(--relay-text-muted)] hover:text-[var(--relay-primary)] hover:border-[var(--relay-primary)]/40 px-3 py-2 rounded-lg"
                >
                  Shuffle
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowOptions((open) => !open)}
              aria-expanded={showOptions}
              className="w-full flex items-center justify-between text-left text-sm font-medium text-[var(--relay-text-muted)] py-2"
            >
              <span>Label, category, limits</span>
              <span className="text-xs text-[var(--relay-text-dim)]">{showOptions ? "Hide" : "Optional"}</span>
            </button>

            {showOptions && (
              <div className="space-y-4 pt-1 pb-2">
                <div>
                  <label htmlFor="aliasLabel" className="block text-xs font-medium text-[var(--relay-text-muted)] mb-1.5">
                    Label
                  </label>
                  <input
                    type="text"
                    id="aliasLabel"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="Shopping, newsletter, job hunt"
                    className="w-full px-3.5 py-2.5 bg-[var(--relay-bg)] border border-[var(--relay-border)] rounded-xl text-[var(--relay-text)] text-sm focus:border-[var(--relay-primary)] focus:outline-none placeholder:text-[var(--relay-text-dim)]"
                  />
                </div>

                <div>
                  <p className="text-xs font-medium text-[var(--relay-text-muted)] mb-1.5">Category</p>
                  <div className="flex gap-1.5 flex-wrap">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat.value || "none"}
                        type="button"
                        onClick={() => setCategory(cat.value)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border ${
                          category === cat.value
                            ? "bg-[var(--relay-primary)]/10 border-[var(--relay-primary)]/30 text-[var(--relay-primary)]"
                            : "border-[var(--relay-border)] text-[var(--relay-text-muted)]"
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="aliasNotes" className="block text-xs font-medium text-[var(--relay-text-muted)] mb-1.5">
                    Note
                  </label>
                  <textarea
                    id="aliasNotes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Where you used this address"
                    maxLength={500}
                    rows={2}
                    className="w-full px-3.5 py-2.5 bg-[var(--relay-bg)] border border-[var(--relay-border)] rounded-xl text-[var(--relay-text)] text-sm focus:border-[var(--relay-primary)] focus:outline-none placeholder:text-[var(--relay-text-dim)] resize-none"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isTemporary}
                      onChange={(e) => setIsTemporary(e.target.checked)}
                      className="w-4 h-4 accent-[var(--relay-primary)]"
                    />
                    <span className="text-sm text-[var(--relay-text)]">Turn off automatically</span>
                  </label>
                  {isTemporary && (
                    <div className="flex gap-3 mt-3">
                      <div className="flex-1">
                        <label className="block text-[10px] text-[var(--relay-text-dim)] mb-1">Days</label>
                        <input
                          type="number"
                          min="1"
                          max="365"
                          inputMode="numeric"
                          value={expiresInDays}
                          onChange={(e) => setExpiresInDays(e.target.value ? Number(e.target.value) : "")}
                          placeholder="7"
                          className="w-full px-3 py-2 bg-[var(--relay-bg)] border border-[var(--relay-border)] rounded-xl text-[var(--relay-text)] text-sm"
                        />
                      </div>
                      <div className="flex-1">
                        <label className="block text-[10px] text-[var(--relay-text-dim)] mb-1">Max emails</label>
                        <input
                          type="number"
                          min="1"
                          max="10000"
                          inputMode="numeric"
                          value={maxEmails}
                          onChange={(e) => setMaxEmails(e.target.value ? Number(e.target.value) : "")}
                          placeholder="10"
                          className="w-full px-3 py-2 bg-[var(--relay-bg)] border border-[var(--relay-border)] rounded-xl text-[var(--relay-text)] text-sm"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="shrink-0 border-t border-[var(--relay-border)] px-5 py-4 bg-[var(--relay-card)] rounded-b-3xl sm:rounded-b-2xl">
            <button
              type="submit"
              disabled={customBlocked}
              className="w-full bg-[var(--relay-primary)] hover:bg-[var(--relay-primary-hover)] text-white font-semibold px-5 py-3.5 rounded-xl transition-smooth disabled:opacity-50 disabled:cursor-not-allowed text-sm"
            >
              {useCustom ? "Create custom alias" : "Create alias"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
