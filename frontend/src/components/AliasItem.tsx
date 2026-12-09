"use client";

import { useState } from "react";
import { Alias } from "@/lib/types";
import BlocklistPanel from "./BlocklistPanel";

interface AliasItemProps {
  alias: Alias;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onCopy: (address: string) => void;
  onUpdateNotes: (id: string, notes: string) => void;
  onUpdateCategory: (id: string, category: string) => void;
  onManageDestinations: (id: string, address: string) => void;
  onToast: (message: string, type: "success" | "error") => void;
}

const CATEGORIES = [
  { value: "", label: "None", emoji: "", color: "" },
  { value: "shopping", label: "Shopping", emoji: "🛒", color: "text-emerald-400 bg-emerald-400/8 border-emerald-400/20" },
  { value: "social", label: "Social", emoji: "💬", color: "text-blue-400 bg-blue-400/8 border-blue-400/20" },
  { value: "finance", label: "Finance", emoji: "💰", color: "text-amber-400 bg-amber-400/8 border-amber-400/20" },
  { value: "work", label: "Work", emoji: "💼", color: "text-purple-400 bg-purple-400/8 border-purple-400/20" },
  { value: "travel", label: "Travel", emoji: "✈️", color: "text-cyan-400 bg-cyan-400/8 border-cyan-400/20" },
  { value: "other", label: "Other", emoji: "📁", color: "text-gray-400 bg-gray-400/8 border-gray-400/20" },
];

function getCategoryBadge(category: string) {
  const cat = CATEGORIES.find((c) => c.value === category);
  if (!cat || !cat.value) return null;
  return cat;
}

/** 16px stroke icon. */
function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export default function AliasItem({ alias, onToggle, onDelete, onCopy, onUpdateNotes, onUpdateCategory, onManageDestinations, onToast }: AliasItemProps) {
  const [showNotes, setShowNotes] = useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [showBlocklist, setShowBlocklist] = useState(false);
  const [notesValue, setNotesValue] = useState(alias.notes || "");
  const [isSaving, setIsSaving] = useState(false);

  const formattedDate = new Date(alias.createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const handleSaveNotes = () => {
    setIsSaving(true);
    onUpdateNotes(alias.id, notesValue);
    setTimeout(() => setIsSaving(false), 300);
  };

  const categoryBadge = getCategoryBadge(alias.category);
  // Paused aliases dim their details but keep the controls fully readable,
  // so the switch to turn them back on is easy to see.
  const dim = alias.active ? "" : "opacity-50";

  return (
    <>
      {/* glass-card's backdrop blur makes each card its own stacking context, so raise the
          card while its category menu is open or the next card paints over the menu. */}
      <div className={`glass-card relative px-4 sm:px-5 py-4 rounded-2xl transition-smooth ${showCategoryPicker ? "z-30" : ""}`}>
        <div className="flex flex-wrap lg:flex-nowrap items-start lg:items-center gap-x-3.5 gap-y-3">
          {/* Avatar */}
          <div className={`order-1 hidden sm:flex w-10 h-10 shrink-0 icon-tile ${dim}`}>
            <Icon><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></Icon>
          </div>

          {/* Details */}
          <div className={`order-2 flex-1 min-w-0 ${dim}`}>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-[var(--relay-primary)] text-sm sm:text-[15px] truncate font-medium max-w-full">
                {alias.address}
              </span>
              <span
                className={`badge-pill border ${
                  alias.active
                    ? "text-[var(--relay-success)] bg-[var(--relay-success)]/10 border-[var(--relay-success)]/25"
                    : "text-[var(--relay-text-dim)] bg-[var(--relay-card-hover)] border-[var(--relay-border)]"
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${alias.active ? "bg-[var(--relay-success)]" : "bg-[var(--relay-text-dim)]"}`}></span>
                {alias.active ? "Active" : "Paused"}
              </span>
              {categoryBadge && (
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${categoryBadge.color}`}>
                  {categoryBadge.emoji} {categoryBadge.label}
                </span>
              )}
            </div>
            <div className="text-[var(--relay-text)] text-sm mt-1 truncate">
              {alias.label || <span className="text-[var(--relay-text-dim)] italic">Unlabeled alias</span>}
            </div>
            <div className="text-[var(--relay-text-dim)] text-xs mt-1 flex items-center gap-2 flex-wrap">
              <span>{formattedDate}</span>
              <span className="w-1 h-1 rounded-full bg-[var(--relay-border)]"></span>
              <span>{alias.forwarded} forwarded</span>
              {alias.isTemporary && alias.expiresAt && (
                <>
                  <span className="w-1 h-1 rounded-full bg-[var(--relay-border)]"></span>
                  <span className="text-[var(--relay-warning)]">
                    Expires {new Date(alias.expiresAt).toLocaleDateString()}
                  </span>
                </>
              )}
              {alias.isTemporary && alias.maxEmails && (
                <>
                  <span className="w-1 h-1 rounded-full bg-[var(--relay-border)]"></span>
                  <span className="text-[var(--relay-warning)]">
                    {Math.max(0, alias.maxEmails - alias.forwarded)} left
                  </span>
                </>
              )}
            </div>
          </div>

          {/* On/off switch: top-right on phones, far right on wide screens */}
          <label
            className="order-3 lg:order-5 relative inline-flex items-center cursor-pointer shrink-0 mt-0.5 lg:mt-0"
            title={alias.active ? "Pause alias" : "Turn alias on"}
          >
            <input
              type="checkbox"
              checked={alias.active}
              onChange={() => onToggle(alias.id)}
              className="sr-only peer"
              aria-label={alias.active ? `Pause ${alias.address}` : `Turn on ${alias.address}`}
            />
            <div className="w-11 h-6 bg-[var(--relay-border)] rounded-full peer peer-checked:bg-[var(--relay-primary)] peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--relay-primary)] peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[var(--relay-bg)] after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:rounded-full after:h-[18px] after:w-[18px] after:transition-all peer-checked:after:translate-x-5 after:shadow-sm"></div>
          </label>

          {/* Actions */}
          <div className="order-4 basis-full lg:basis-auto flex items-center gap-1.5 pt-3 lg:pt-0 border-t lg:border-t-0 border-[var(--relay-border)] lg:pr-2 lg:mr-1 lg:border-r">
            <button
              onClick={() => onCopy(alias.address)}
              className="icon-btn"
              title="Copy address"
              aria-label={`Copy ${alias.address}`}
            >
              <Icon><rect x="9" y="9" width="13" height="13" rx="2" ry="2" /><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" /></Icon>
              <span className="hidden sm:inline">Copy</span>
            </button>

            {/* Category picker */}
            <div className="relative">
              <button
                onClick={() => setShowCategoryPicker(!showCategoryPicker)}
                className="icon-btn"
                data-active={Boolean(alias.category)}
                title="Set category"
                aria-label="Set category"
                aria-haspopup="menu"
                aria-expanded={showCategoryPicker}
              >
                <Icon><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z" /><line x1="7" y1="7" x2="7.01" y2="7" /></Icon>
              </button>
              {showCategoryPicker && (
                <div role="menu" className="absolute top-full left-0 lg:left-auto lg:right-0 mt-1.5 z-20 bg-[var(--relay-card)] border border-[var(--relay-border)] rounded-xl shadow-xl shadow-black/30 p-1.5 min-w-[150px]">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.value}
                      role="menuitem"
                      onClick={() => {
                        onUpdateCategory(alias.id, cat.value);
                        setShowCategoryPicker(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-smooth hover:bg-[var(--relay-card-hover)] ${
                        alias.category === cat.value ? "text-[var(--relay-primary)]" : "text-[var(--relay-text-muted)]"
                      }`}
                    >
                      {cat.emoji} {cat.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Notes toggle */}
            <button
              onClick={() => setShowNotes(!showNotes)}
              className="icon-btn"
              data-active={showNotes || Boolean(alias.notes)}
              title={alias.notes ? "View or edit notes" : "Add a note"}
              aria-label={alias.notes ? "View or edit notes" : "Add a note"}
              aria-expanded={showNotes}
            >
              <Icon><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></Icon>
            </button>

            {/* Destinations button */}
            <button
              onClick={() => onManageDestinations(alias.id, alias.address)}
              className="icon-btn"
              title="Forwarding destinations"
              aria-label="Manage forwarding destinations"
            >
              <Icon><polyline points="15 17 20 12 15 7" /><path d="M4 18v-2a4 4 0 014-4h12" /></Icon>
            </button>

            {/* Blocklist button */}
            <button
              onClick={() => setShowBlocklist(true)}
              className="icon-btn"
              title="Blocked senders"
              aria-label="Manage blocked senders"
            >
              <Icon><circle cx="12" cy="12" r="10" /><line x1="4.93" y1="4.93" x2="19.07" y2="19.07" /></Icon>
            </button>

            {/* Delete Button */}
            <button
              onClick={() => onDelete(alias.id)}
              className="icon-btn icon-btn-danger ml-auto lg:ml-1.5"
              title="Delete alias"
              aria-label={`Delete ${alias.address}`}
            >
              <Icon><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" /></Icon>
            </button>
          </div>
        </div>

        {/* Notes Section */}
        {showNotes && (
          <div className="mt-4 pt-3 border-t border-[var(--relay-border)]">
            <label className="block text-[10px] font-semibold text-[var(--relay-text-dim)] mb-1.5 uppercase tracking-wider">
              Notes
            </label>
            <textarea
              value={notesValue}
              onChange={(e) => setNotesValue(e.target.value)}
              onBlur={handleSaveNotes}
              placeholder="e.g. Signed up for Spotify trial, newsletter from TechCrunch..."
              maxLength={500}
              rows={2}
              className="w-full px-3 py-2 bg-[var(--relay-bg)] border border-[var(--relay-border)] rounded-xl text-[var(--relay-text)] text-sm focus:border-[var(--relay-primary)] focus:ring-2 focus:ring-[var(--relay-primary)]/10 transition-smooth placeholder:text-[var(--relay-text-dim)] resize-none"
            />
            <div className="flex justify-between items-center mt-1">
              <span className="text-[10px] text-[var(--relay-text-dim)]">
                {notesValue.length}/500
              </span>
              {isSaving && (
                <span className="text-[10px] text-[var(--relay-success)] font-medium">Saved</span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Blocklist Panel */}
      {showBlocklist && (
        <BlocklistPanel
          aliasId={alias.id}
          aliasAddress={alias.address}
          onClose={() => setShowBlocklist(false)}
          onToast={onToast}
        />
      )}
    </>
  );
}
