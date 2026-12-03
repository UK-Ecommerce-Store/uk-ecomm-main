"use client";

import {
  KeyRound,
  LogOut,
  Menu,
  PanelLeftClose,
  RefreshCw,
  Search,
  Store,
  Truck,
  X,
  type LucideIcon,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import { Brand } from "@/components/brand";
import { ProfileAvatar } from "@/components/profile-avatar";

export type AdminShellUser = { name: string; email: string; role: string };

export type AdminNavItem<T extends string> = {
  id: T;
  label: string;
  icon: LucideIcon;
  badge?: number;
  /** When set, the item is a link (used on pages outside the dashboard). */
  href?: string;
};

type AdminShellProps<T extends string> = {
  /** Groups are separated by a divider, like the reference sidebar. */
  groups: AdminNavItem<T>[][];
  active?: T;
  onSelect?: (id: T) => void;
  onRefresh?: () => void;
  refreshing?: boolean;
  user: AdminShellUser;
  /** Mobile top-bar title when no tab is active. */
  title?: string;
  /** Highlights the matching quick link (e.g. "/security"). */
  currentPath?: string;
  children: ReactNode;
};

const STORAGE_KEY = "admin-sidebar-collapsed";

const quickLinks = [
  { href: "/security", label: "Security & passkeys", icon: KeyRound },
  { href: "/shop", label: "Open store", icon: Store },
  { href: "/delivery", label: "Delivery dashboard", icon: Truck },
] as const;

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7fe092]";
const rowCls = `group relative isolate flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors duration-200 ${focusRing}`;
const idleCls = "text-white/60 hover:bg-white/[.05] hover:text-white";
const fade = (compact: boolean) =>
  `min-w-0 overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-300 motion-reduce:transition-none ${
    compact ? "max-w-0 opacity-0" : "max-w-[170px] opacity-100"
  }`;

export function AdminShell<T extends string>({
  groups,
  active,
  onSelect,
  onRefresh,
  refreshing = false,
  user,
  title,
  currentPath,
  children,
}: AdminShellProps<T>) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const desktopSearch = useRef<HTMLInputElement>(null);
  const mobileSearch = useRef<HTMLInputElement>(null);

  const spring = reduceMotion
    ? { duration: 0 }
    : ({ type: "spring", stiffness: 340, damping: 36 } as const);

  // Restore the collapsed state after hydration (avoids a server/client mismatch).
  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(STORAGE_KEY) === "1");
    } catch {
      /* storage unavailable */
    }
  }, []);

  function setCollapsedPersist(next: boolean) {
    setCollapsed(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    } catch {
      /* storage unavailable */
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    });
    router.replace("/login");
    router.refresh();
  }

  // Lock page scroll while the mobile drawer is open.
  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);

  // Esc closes the drawer; Ctrl/Cmd + K jumps to the section search.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMobileOpen(false);
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (window.matchMedia("(min-width: 1024px)").matches) {
          setCollapsed(false);
          requestAnimationFrame(() => desktopSearch.current?.focus());
        } else {
          setMobileOpen(true);
          window.setTimeout(() => mobileSearch.current?.focus(), 200);
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups
      .map((group) => group.filter((item) => item.label.toLowerCase().includes(q)))
      .filter((group) => group.length > 0);
  }, [groups, query]);

  const activeLabel =
    groups.flat().find((item) => item.id === active)?.label ?? title;

  function pick(id: T) {
    onSelect?.(id);
    setQuery("");
    setMobileOpen(false);
  }

  function renderBody(mode: "desktop" | "drawer", searchRef: Ref<HTMLInputElement>) {
    const compact = mode === "desktop" && collapsed;
    return (
      <>
        {/* Brand + collapse / close */}
        <div
          className={`flex h-16 shrink-0 items-center px-4 ${
            compact ? "justify-center" : "justify-between"
          }`}
        >
          {compact ? (
            <button
              type="button"
              onClick={() => setCollapsedPersist(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className={`grid size-9 place-items-center rounded-xl bg-[#7fe092] text-[#111512] transition-transform hover:scale-105 ${focusRing}`}
            >
              <Store size={18} />
            </button>
          ) : (
            <>
              <div className="w-fit rounded-lg bg-white px-3 py-2 text-[#151815]">
                <Brand compact />
              </div>
              {mode === "desktop" ? (
                <button
                  type="button"
                  onClick={() => setCollapsedPersist(true)}
                  aria-label="Collapse sidebar"
                  title="Collapse sidebar"
                  className={`grid size-8 shrink-0 place-items-center rounded-lg text-white/50 transition-colors hover:bg-white/10 hover:text-white ${focusRing}`}
                >
                  <PanelLeftClose size={18} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className={`grid size-8 shrink-0 place-items-center rounded-lg text-white/50 transition-colors hover:bg-white/10 hover:text-white ${focusRing}`}
                >
                  <X size={18} />
                </button>
              )}
            </>
          )}
        </div>

        {/* Search */}
        <label
          onClick={() => compact && setCollapsedPersist(false)}
          className={`mx-3 mb-2 flex h-10 shrink-0 cursor-text items-center rounded-full border border-white/10 text-white/50 transition-colors focus-within:border-white/30 ${
            compact ? "justify-center px-0" : "gap-2 px-3"
          }`}
        >
          <Search size={15} className="shrink-0" />
          <input
            ref={searchRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            tabIndex={compact ? -1 : 0}
            placeholder="Search"
            aria-label="Search sections"
            className={`min-w-0 bg-transparent text-[13px] text-white outline-none placeholder:text-white/35 transition-opacity duration-300 ${
              compact ? "w-0 opacity-0" : "flex-1 opacity-100"
            }`}
          />
          {!compact && mode === "desktop" ? (
            <kbd className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-white/50">
              Ctrl K
            </kbd>
          ) : null}
        </label>

        {/* Navigation */}
        <nav
          aria-label="Admin sections"
          className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {filtered.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-white/40">
              No section matches “{query}”.
            </p>
          ) : (
            filtered.map((group, index) => (
              <div key={index}>
                {index > 0 ? <div className="mx-2 my-3 h-px bg-white/10" /> : null}
                <ul className="space-y-1">
                  {group.map((item) => (
                    <li key={item.id}>
                      <NavButton
                        item={item}
                        active={item.id === active}
                        compact={compact}
                        pillId={`admin-nav-pill-${mode}`}
                        href={item.href}
                        onClick={() => pick(item.id)}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}

          {filtered.length > 0 ? <div className="mx-2 my-3 h-px bg-white/10" /> : null}
          <ul className="space-y-1">
            {quickLinks.map((link) => {
              const Icon = link.icon;
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    title={compact ? link.label : undefined}
                    aria-current={currentPath === link.href ? "page" : undefined}
                    className={`${rowCls} ${
                      currentPath === link.href ? "bg-white/[.08] text-white" : idleCls
                    }`}
                  >
                    <Icon
                      size={18}
                      className="shrink-0 transition-transform duration-200 group-hover:scale-110 motion-reduce:transform-none"
                    />
                    <span className={fade(compact)}>{link.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Footer: refresh + sign out share a row when expanded to save height */}
        <div className="shrink-0 space-y-1 border-t border-white/10 p-3">
          <div className={compact ? "space-y-1" : "flex gap-1"}>
            {onRefresh ? (
              <button
                type="button"
                onClick={onRefresh}
                disabled={refreshing}
                title="Refresh data"
                className={`${rowCls} ${idleCls} min-w-0 flex-1 disabled:opacity-60`}
              >
                <RefreshCw
                  size={18}
                  className={`shrink-0 ${refreshing ? "animate-spin" : ""}`}
                />
                <span className={fade(compact)}>Refresh</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={logout}
              title="Sign out"
              className={`${rowCls} min-w-0 flex-1 text-[#7fe092] hover:bg-white/[.05]`}
            >
              <LogOut size={18} className="shrink-0" />
              <span className={fade(compact)}>Sign out</span>
            </button>
          </div>
          <div
            className="flex items-center gap-3 rounded-xl bg-white/5 px-2 py-2"
            title={compact ? `${user.name} · ${user.email}` : undefined}
          >
            <span className="shrink-0">
              <ProfileAvatar name={user.name} />
            </span>
            <div className={fade(compact)}>
              <p className="truncate text-[13px] font-semibold text-white">{user.name}</p>
              <p className="mt-0.5 truncate text-[11px] text-white/45">{user.email}</p>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f5faf3] lg:flex-row">
      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 bg-[#111512] px-4 text-white lg:hidden">
        <motion.button
          whileTap={{ scale: 0.9 }}
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open menu"
          aria-expanded={mobileOpen}
          className={`grid size-9 place-items-center rounded-xl text-white transition-colors hover:bg-white/10 ${focusRing}`}
        >
          <Menu size={20} />
        </motion.button>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">{activeLabel}</span>
        <ProfileAvatar name={user.name} />
      </header>

      {/* Desktop sidebar */}
      <motion.aside
        aria-label="Sidebar"
        initial={false}
        animate={{ width: collapsed ? 76 : 264 }}
        transition={spring}
        className="sticky top-3 m-3 hidden h-[calc(100vh-1.5rem)] shrink-0 flex-col self-start overflow-hidden rounded-2xl bg-[#111512] text-white shadow-xl lg:flex"
      >
        {renderBody("desktop", desktopSearch)}
      </motion.aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen ? (
          <motion.button
            key="scrim"
            type="button"
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] lg:hidden"
          />
        ) : null}
        {mobileOpen ? (
          <motion.div
            key="drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={spring}
            className="fixed inset-y-0 left-0 z-50 flex w-[285px] max-w-[85vw] flex-col rounded-r-2xl bg-[#111512] text-white shadow-2xl lg:hidden"
          >
            {renderBody("drawer", mobileSearch)}
          </motion.div>
        ) : null}
      </AnimatePresence>

      <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:py-6 lg:pl-3 lg:pr-6">
        {children}
      </main>
    </div>
  );
}

function NavButton<T extends string>({
  item,
  active,
  compact,
  pillId,
  href,
  onClick,
}: {
  item: AdminNavItem<T>;
  active: boolean;
  compact: boolean;
  pillId: string;
  href?: string;
  onClick: () => void;
}) {
  const Icon = item.icon;
  const badge = item.badge && item.badge > 0 ? item.badge : 0;
  const className = `${rowCls} ${active ? "text-white" : idleCls}`;
  const title = compact ? item.label : undefined;
  const inner = (
    <>
      {/* Highlight slides between items */}
      {active ? (
        <motion.span
          layoutId={pillId}
          aria-hidden="true"
          transition={{ type: "spring", stiffness: 420, damping: 36 }}
          className="absolute inset-0 -z-10 rounded-xl bg-white/[.08]"
        >
          <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[#7fe092]" />
        </motion.span>
      ) : null}
      <Icon
        size={18}
        className={`shrink-0 transition-[transform,color] duration-200 group-hover:scale-110 motion-reduce:transform-none ${
          active ? "text-[#7fe092]" : ""
        }`}
      />
      <span className={`${fade(compact)} capitalize`}>{item.label || item.id}</span>
      {badge > 0 ? (
        compact ? (
          <span className="absolute right-2 top-1.5 size-2 rounded-full bg-[#ef4444] ring-2 ring-[#111512]" />
        ) : (
          <motion.span
            key={badge}
            initial={{ scale: 0.6 }}
            animate={{ scale: 1 }}
            className="ml-auto grid min-w-5 place-items-center rounded-full bg-[#ef4444] px-1.5 text-[10px] font-bold leading-5 text-white"
          >
            {badge > 99 ? "99+" : badge}
          </motion.span>
        )
      ) : null}
    </>
  );

  return href ? (
    <Link
      href={href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      title={title}
      className={className}
    >
      {inner}
    </Link>
  ) : (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      title={title}
      className={className}
    >
      {inner}
    </button>
  );
}