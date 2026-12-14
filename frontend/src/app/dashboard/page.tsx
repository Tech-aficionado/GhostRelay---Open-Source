"use client";

import { useState, useEffect, useCallback } from "react";
import AliasItem from "@/components/AliasItem";
import CreateAliasModal from "@/components/CreateAliasModal";
import DestinationsPanel from "@/components/DestinationsPanel";
import AppSpotlightModal, { shouldShowAppSpotlight } from "@/components/AppSpotlightModal";
import Toast from "@/components/Toast";
import { useDashboard } from "@/lib/DashboardContext";
import {
  getToken,
  clearAuth,
} from "@/lib/auth";
import * as api from "@/lib/api";
import type { Alias } from "@/lib/types";

export type { Alias } from "@/lib/types";

const MAX_ALIASES = 20;
const DOMAIN = "ghostrelay.me";

function generateId(): string {
  return Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
}

function generateRandomAlias(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export default function DashboardPage() {
  const { user, isDemo, showToast } = useDashboard();
  const [aliases, setAliases] = useState<Alias[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [destinationsAlias, setDestinationsAlias] = useState<{ id: string; address: string } | null>(null);
  const [spotlightAddress, setSpotlightAddress] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const currentLimit = MAX_ALIASES;

  const forceReLogin = useCallback(() => {
    clearAuth();
    window.location.href = "/dashboard";
  }, []);

  // Load aliases when user is set
  useEffect(() => {
    if (!user) return;

    if (isDemo) {
      const savedAliases = localStorage.getItem("ghostrelay_aliases_" + user.email);
      if (savedAliases) {
        setAliases(JSON.parse(savedAliases));
      }
      setLoading(false);
    } else {
      const token = getToken();
      if (token) {
        api
          .listAliases(token)
          .then((data) => {
            setAliases(data.aliases);
          })
          .catch((err) => {
            if (err instanceof api.ApiError && err.status === 401) {
              forceReLogin();
              return;
            }
            console.warn("API fetch failed, falling back to local:", err);
            const savedAliases = localStorage.getItem("ghostrelay_aliases_" + user.email);
            if (savedAliases) {
              setAliases(JSON.parse(savedAliases));
            }
          })
          .finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    }
  }, [user, isDemo, forceReLogin]);

  // Save aliases to localStorage
  useEffect(() => {
    if (user && aliases.length >= 0) {
      localStorage.setItem(
        "ghostrelay_aliases_" + user.email,
        JSON.stringify(aliases)
      );
    }
  }, [aliases, user]);

  // After a new alias: show the app spotlight (it confirms the address itself),
  // or a plain toast if the user opted out of the spotlight.
  const announceCreated = (address: string) => {
    if (shouldShowAppSpotlight()) {
      setSpotlightAddress(address);
    } else {
      showToast(`Alias created: ${address}`, "success");
    }
  };

  const handleCreateAlias = async (label: string, customAlias?: string, notes?: string, category?: string, expiresInDays?: number, maxEmails?: number) => {
    if (aliases.length >= currentLimit) {
      showToast(`Maximum limit reached (${currentLimit} aliases).`, "error");
      return;
    }
    await createAliasDirectly(label, customAlias, notes, category, expiresInDays, maxEmails);
  };

  const createAliasDirectly = async (label: string, customAlias?: string, notes?: string, category?: string, expiresInDays?: number, maxEmails?: number) => {
    if (!isDemo) {
      const token = getToken();
      if (token) {
        try {
          const data = await api.createAlias(label, token, customAlias, notes, category, expiresInDays, maxEmails);
          setAliases((prev) => [data.alias, ...prev]);
          setShowCreateModal(false);
          announceCreated(data.alias.address);
          return;
        } catch (err) {
          if (err instanceof api.ApiError) {
            if (err.status === 401) {
              forceReLogin();
              return;
            }
            showToast(
              err.status >= 500
                ? `Couldn't create the alias. Please try again.${err.ref ? ` Code ${err.ref}.` : ""}`
                : err.message,
              "error"
            );
          } else {
            showToast("Failed to create alias", "error");
          }
          return;
        }
      }
    }

    // Demo mode fallback
    const address = customAlias
      ? `${customAlias}@${DOMAIN}`
      : `${generateRandomAlias()}@${DOMAIN}`;
    const newAlias: Alias = {
      id: generateId(),
      address,
      label,
      notes: notes || "",
      category: category || "",
      active: true,
      forwarded: 0,
      createdAt: new Date().toISOString(),
      expiresAt: expiresInDays ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000).toISOString() : null,
      maxEmails: maxEmails || null,
      isTemporary: Boolean(expiresInDays || maxEmails),
    };

    setAliases((prev) => [newAlias, ...prev]);
    setShowCreateModal(false);
    announceCreated(address);
  };

  const handleToggleAlias = async (id: string) => {
    const alias = aliases.find((a) => a.id === id);
    if (!alias) return;

    const newActive = !alias.active;
    setAliases((prev) =>
      prev.map((a) => (a.id === id ? { ...a, active: newActive } : a))
    );

    if (!isDemo) {
      const token = getToken();
      if (token) {
        try {
          await api.toggleAlias(id, newActive, token);
        } catch {
          setAliases((prev) =>
            prev.map((a) => (a.id === id ? { ...a, active: !newActive } : a))
          );
          showToast("Failed to update alias", "error");
          return;
        }
      }
    }
    showToast(newActive ? "Alias enabled" : "Alias disabled", "success");
  };

  const handleDeleteAlias = async (id: string) => {
    if (!confirm("Delete this alias? Emails sent to it will no longer be forwarded.")) return;

    const prevAliases = aliases;
    setAliases((prev) => prev.filter((a) => a.id !== id));

    if (!isDemo) {
      const token = getToken();
      if (token) {
        try {
          await api.deleteAlias(id, token);
        } catch {
          setAliases(prevAliases);
          showToast("Failed to delete alias", "error");
          return;
        }
      }
    }
    showToast("Alias deleted", "success");
  };

  const handleCopyAlias = (address: string) => {
    navigator.clipboard
      .writeText(address)
      .then(() => showToast("Copied to clipboard!", "success"))
      .catch(() => showToast("Failed to copy", "error"));
  };

  const handleUpdateNotes = async (id: string, notes: string) => {
    setAliases((prev) =>
      prev.map((a) => (a.id === id ? { ...a, notes } : a))
    );
    if (!isDemo) {
      const token = getToken();
      if (token) {
        try {
          await api.updateAliasNotes(id, notes, token);
        } catch {
          showToast("Failed to save notes", "error");
        }
      }
    }
  };

  const handleUpdateCategory = async (id: string, category: string) => {
    setAliases((prev) =>
      prev.map((a) => (a.id === id ? { ...a, category } : a))
    );
    if (!isDemo) {
      const token = getToken();
      if (token) {
        try {
          await api.updateAliasCategory(id, category, token);
        } catch {
          showToast("Failed to update category", "error");
        }
      }
    }
  };

  const handleExportPDF = async () => {
    if (aliases.length === 0) {
      showToast("No aliases to export", "error");
      return;
    }

    const { default: jsPDF } = await import("jspdf");
    const { default: autoTable } = await import("jspdf-autotable");

    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text("GhostRelay - Aliases Export", 14, 20);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 28);

    const headers = ["Address", "Label", "Notes", "Status", "Forwarded", "Created"];
    const rows = aliases.map((a) => [
      a.address,
      a.label,
      a.notes || "",
      a.active ? "Active" : "Inactive",
      String(a.forwarded),
      new Date(a.createdAt).toLocaleDateString(),
    ]);

    autoTable(doc, {
      head: [headers],
      body: rows,
      startY: 34,
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [99, 102, 241] },
    });

    doc.save(`ghostrelay-aliases-${new Date().toISOString().split("T")[0]}.pdf`);
    showToast("Aliases exported as PDF", "success");
  };

  // Filter aliases
  const filteredAliases = aliases.filter((alias) => {
    const matchesSearch =
      !searchQuery ||
      alias.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
      alias.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (alias.notes && alias.notes.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && alias.active) ||
      (statusFilter === "inactive" && !alias.active);

    const matchesCategory =
      categoryFilter === "all" || alias.category === categoryFilter;

    return matchesSearch && matchesStatus && matchesCategory;
  });

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-8 h-8 border-2 border-[var(--relay-primary)] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const activeCount = aliases.filter((a) => a.active).length;
  const totalForwarded = aliases.reduce((sum, a) => sum + a.forwarded, 0);

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[var(--relay-text)] tracking-tight">Your Aliases</h1>
          <p className="text-[var(--relay-text-dim)] text-sm mt-1">
            {aliases.length} / {currentLimit} aliases created
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={handleExportPDF}
            className="inline-flex items-center gap-2 border border-[var(--relay-border)] hover:border-[var(--relay-primary)]/30 text-[var(--relay-text-muted)] hover:text-[var(--relay-primary)] font-medium px-4 py-2.5 rounded-xl transition-smooth text-sm"
            title="Export aliases as PDF"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>
            Export
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 bg-[var(--relay-primary)] hover:bg-[var(--relay-primary-hover)] text-white font-semibold px-5 py-2.5 rounded-xl transition-smooth btn-glow text-sm"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
            New Alias
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4 mb-6">
        {/* Total + usage */}
        <div className="glass-card p-3.5 sm:p-5 rounded-2xl">
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <span className="text-[10px] sm:text-xs text-[var(--relay-text-dim)] uppercase tracking-wider font-medium">Total</span>
            <div className="w-7 h-7 rounded-lg bg-[var(--relay-primary)]/10 flex items-center justify-center text-[var(--relay-primary)] shrink-0">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-[var(--relay-text)]">{aliases.length}</div>
          <div className="mt-2 sm:mt-3 h-1 w-full bg-[var(--relay-border)] rounded-full overflow-hidden">
            <div
              className="h-full relay-gradient rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, (aliases.length / currentLimit) * 100)}%` }}
            />
          </div>
          <div className="text-[10px] text-[var(--relay-text-dim)] mt-1.5">{currentLimit - aliases.length} left</div>
        </div>

        {/* Active */}
        <div className="glass-card p-3.5 sm:p-5 rounded-2xl">
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <span className="text-[10px] sm:text-xs text-[var(--relay-text-dim)] uppercase tracking-wider font-medium">Active</span>
            <div className="w-7 h-7 rounded-lg bg-[var(--relay-success)]/10 flex items-center justify-center text-[var(--relay-success)] shrink-0">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-[var(--relay-success)]">{activeCount}</div>
          <div className="text-[10px] text-[var(--relay-text-dim)] mt-2 sm:mt-4">{aliases.length - activeCount} disabled</div>
        </div>

        {/* Forwarded */}
        <div className="glass-card p-3.5 sm:p-5 rounded-2xl">
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <span className="text-[10px] sm:text-xs text-[var(--relay-text-dim)] uppercase tracking-wider font-medium">Relayed</span>
            <div className="w-7 h-7 rounded-lg bg-[var(--relay-accent)]/10 flex items-center justify-center text-[var(--relay-accent)] shrink-0">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-[var(--relay-accent)]">{totalForwarded}</div>
          <div className="text-[10px] text-[var(--relay-text-dim)] mt-2 sm:mt-4">emails forwarded</div>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col gap-3 mb-4">
        <div className="relative">
          <svg
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--relay-text-dim)]"
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8"/>
            <line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search aliases..."
            aria-label="Search aliases"
            className="w-full pl-10 pr-4 py-3 bg-[var(--relay-card)] border border-[var(--relay-border)] rounded-xl text-[var(--relay-text)] text-sm focus:border-[var(--relay-primary)] focus:ring-2 focus:ring-[var(--relay-primary)]/10 transition-smooth placeholder:text-[var(--relay-text-dim)]"
          />
        </div>
        <div className="flex gap-0.5 bg-[var(--relay-card)] border border-[var(--relay-border)] rounded-xl p-1 self-start">
          <button
            onClick={() => setStatusFilter("all")}
            className={`px-3.5 py-2 rounded-md text-sm font-medium transition-smooth ${
              statusFilter === "all"
                ? "bg-[var(--relay-primary)]/10 text-[var(--relay-primary)]"
                : "text-[var(--relay-text-dim)] hover:text-[var(--relay-text-muted)]"
            }`}
          >
            All
          </button>
          <button
            onClick={() => setStatusFilter("active")}
            className={`px-3.5 py-2 rounded-md text-sm font-medium transition-smooth ${
              statusFilter === "active"
                ? "bg-[var(--relay-success)]/10 text-[var(--relay-success)]"
                : "text-[var(--relay-text-dim)] hover:text-[var(--relay-text-muted)]"
            }`}
          >
            Active
          </button>
          <button
            onClick={() => setStatusFilter("inactive")}
            className={`px-3.5 py-2 rounded-md text-sm font-medium transition-smooth ${
              statusFilter === "inactive"
                ? "bg-[var(--relay-danger)]/10 text-[var(--relay-danger)]"
                : "text-[var(--relay-text-dim)] hover:text-[var(--relay-text-muted)]"
            }`}
          >
            Inactive
          </button>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap sm:overflow-visible">
        {[
          { value: "all", label: "All" },
          { value: "shopping", label: "🛒 Shopping" },
          { value: "social", label: "💬 Social" },
          { value: "finance", label: "💰 Finance" },
          { value: "work", label: "💼 Work" },
          { value: "travel", label: "✈️ Travel" },
          { value: "other", label: "📁 Other" },
        ].map((cat) => (
          <button
            key={cat.value}
            onClick={() => setCategoryFilter(cat.value)}
            className={`px-3 py-2 rounded-full text-xs font-medium transition-smooth border whitespace-nowrap flex-shrink-0 ${
              categoryFilter === cat.value
                ? "bg-[var(--relay-primary)]/8 border-[var(--relay-primary)]/20 text-[var(--relay-primary)]"
                : "border-[var(--relay-border)] text-[var(--relay-text-dim)] hover:text-[var(--relay-text-muted)] hover:border-[var(--relay-text-dim)]"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Alias List */}
      <div className="flex flex-col gap-3">
        {aliases.length === 0 ? (
          <div className="text-center py-20 glass-card rounded-2xl">
            <div className="w-14 h-14 relay-gradient rounded-xl flex items-center justify-center text-white text-xl font-bold mx-auto mb-5 shadow-lg shadow-teal-500/20 animate-float">
              G
            </div>
            <h3 className="text-[var(--relay-text)] font-semibold text-base mb-2">
              No aliases yet
            </h3>
            <p className="text-[var(--relay-text-muted)] text-sm mb-6 max-w-xs mx-auto">
              Create your first email alias to start protecting your privacy.
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="bg-[var(--relay-primary)] hover:bg-[var(--relay-primary-hover)] text-white font-semibold px-5 py-2.5 rounded-lg transition-smooth btn-glow text-sm"
            >
              Create First Alias
            </button>
          </div>
        ) : filteredAliases.length === 0 ? (
          <div className="text-center py-14 glass-card rounded-xl">
            <p className="text-[var(--relay-text-muted)] text-sm">
              No aliases match your search or filter.
            </p>
          </div>
        ) : (
          filteredAliases.map((alias) => (
            <AliasItem
              key={alias.id}
              alias={alias}
              onToggle={handleToggleAlias}
              onDelete={handleDeleteAlias}
              onCopy={handleCopyAlias}
              onUpdateNotes={handleUpdateNotes}
              onUpdateCategory={handleUpdateCategory}
              onManageDestinations={(id, address) => setDestinationsAlias({ id, address })}
              onToast={showToast}
            />
          ))
        )}
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <CreateAliasModal
          domain={DOMAIN}
          onCreate={handleCreateAlias}
          onClose={() => setShowCreateModal(false)}
        />
      )}

      {/* "Alias created" prompt with the maker's other apps */}
      {spotlightAddress && (
        <AppSpotlightModal
          address={spotlightAddress}
          onCopy={handleCopyAlias}
          onClose={() => setSpotlightAddress(null)}
        />
      )}

      {/* Destinations Panel (per-alias modal) */}
      {destinationsAlias && (
        <DestinationsPanel
          aliasId={destinationsAlias.id}
          aliasAddress={destinationsAlias.address}
          onClose={() => setDestinationsAlias(null)}
          onToast={showToast}
        />
      )}
    </div>
  );
}
