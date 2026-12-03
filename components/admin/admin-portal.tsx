// components/admin/admin-portal.tsx
"use client";

import type { ReactNode } from "react";
import { AdminShell, type AdminShellUser } from "@/components/admin/admin-shell";
import { tabGroups, tabMeta } from "@/components/admin/admin-tabs";

/**
 * Admin sidebar for server-rendered pages outside the dashboard (e.g. /security).
 * Each section links to /admin?tab=<id>.
 */
export function AdminPortal({
  user,
  title,
  currentPath,
  children,
}: {
  user: AdminShellUser;
  title: string;
  currentPath?: string;
  children: ReactNode;
}) {
  const groups = tabGroups.map((group) =>
    group.map((id) => ({ id, ...tabMeta[id], href: `/admin?tab=${id}` })),
  );
  return (
    <AdminShell groups={groups} user={user} title={title} currentPath={currentPath}>
      {children}
    </AdminShell>
  );
}