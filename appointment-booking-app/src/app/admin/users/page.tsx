"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, Trash2 } from "lucide-react";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { ToastProvider, useToast } from "@/components/ui/Toast";
import { cardClass, ghostBtnClass, inputClass } from "@/lib/ui-styles";
import type { AdminUserRow, AdminUsersResponse } from "@/types/admin";

function roleBadgeClass(role: string): string {
  const base =
    "inline-block rounded-full px-3 py-0.5 text-[11px] font-medium capitalize border";
  switch (role) {
    case "admin":
      return `${base} bg-amber-400/10 text-amber-400 border-amber-400/20`;
    case "staff":
      return `${base} bg-violet-400/10 text-violet-400 border-violet-400/20`;
    default:
      return `${base} bg-teal-400/10 text-teal-400 border-teal-400/20`;
  }
}

function TableSkeleton() {
  return (
    <div className="space-y-3 p-6">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="skeleton h-11 w-full" />
      ))}
    </div>
  );
}

function AdminUsersContent() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { toast } = useToast();

  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<AdminUserRow | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/users");
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to load users");
      }
      setUsers((data as AdminUsersResponse).users);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === "loading") return;
    if (!session) {
      router.replace("/login");
      return;
    }
    if (session.user?.role !== "admin") {
      router.replace("/dashboard");
      return;
    }
    void loadUsers();
  }, [session, status, router, loadUsers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [users, search]);

  const handleDeleteConfirm = () => {
    setDeleteTarget(null);
    toast({
      type: "warning",
      title: "Cannot delete user",
      message: "User deletion is not supported yet.",
    });
  };

  if (status === "loading") {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-white/50">
        Loading...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0f]">
      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="mb-8 flex flex-wrap items-center gap-4 animate-in">
          <Link href="/admin" className={ghostBtnClass}>
            ← Back to Admin
          </Link>
          <div>
            <h1 className="font-[family-name:var(--font-syne)] text-2xl font-bold text-[#e8e6f0]">
              Users
            </h1>
            <p className="mt-1 text-[13px] text-white/45">
              Manage registered patients and staff accounts
            </p>
          </div>
        </div>

        <div className="relative mb-6 max-w-md animate-in anim-d2">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30"
          />
          <input
            type="search"
            placeholder="Search by name, email, or role..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${inputClass} pl-10`}
          />
        </div>

        {error ? (
          <div
            className={`${cardClass} mb-6 border-rose-400/20 bg-rose-400/5 p-5 anim-d3 animate-in`}
          >
            <p className="font-[family-name:var(--font-syne)] text-[14px] font-semibold text-rose-400">
              Failed to load users
            </p>
            <p className="mt-1 text-[13px] text-white/45">{error}</p>
            <button
              type="button"
              onClick={() => void loadUsers()}
              className={`${ghostBtnClass} mt-4 border-rose-400/30 text-rose-400`}
            >
              Retry
            </button>
          </div>
        ) : null}

        <section className={`${cardClass} overflow-hidden anim-d4 animate-in`}>
          <div className="border-b border-white/[0.07] px-6 py-4">
            <h2 className="font-[family-name:var(--font-syne)] text-[16px] font-semibold text-[#e8e6f0]">
              All Users
            </h2>
            <p className="mt-0.5 text-[12px] text-white/40">
              {loading
                ? "Loading…"
                : `${filtered.length} of ${users.length} user${users.length === 1 ? "" : "s"}`}
            </p>
          </div>

          {loading ? (
            <TableSkeleton />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-white/[0.07] text-[11px] uppercase tracking-wide text-white/40">
                    <th className="px-6 py-3 font-medium">Name</th>
                    <th className="px-6 py-3 font-medium">Email</th>
                    <th className="px-6 py-3 font-medium">Role</th>
                    <th className="px-6 py-3 font-medium">Appointments</th>
                    <th className="px-6 py-3 font-medium">Joined</th>
                    <th className="px-6 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-10 text-center text-white/40">
                        No users found
                      </td>
                    </tr>
                  ) : (
                    filtered.map((user) => (
                      <tr
                        key={user.userId}
                        className="transition-colors hover:bg-white/[0.03]"
                      >
                        <td className="px-6 py-4 font-medium text-[#e8e6f0]">
                          {user.fullName}
                        </td>
                        <td className="px-6 py-4 text-white/70">{user.email}</td>
                        <td className="px-6 py-4">
                          <span className={roleBadgeClass(user.role)}>{user.role}</span>
                        </td>
                        <td className="px-6 py-4 text-white/70">
                          {user.appointmentCount}
                        </td>
                        <td className="px-6 py-4 text-white/70">{user.joinedDate}</td>
                        <td className="px-6 py-4">
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(user)}
                            className="rounded-lg border border-rose-400/25 bg-rose-400/10 p-1.5 text-rose-400 transition-all hover:bg-rose-400/20"
                            aria-label={`Delete user ${user.fullName}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        type="danger"
        title="Delete user?"
        description={
          deleteTarget ? (
            <span>
              Are you sure you want to delete{" "}
              <strong className="text-white/70">{deleteTarget.fullName}</strong> (
              {deleteTarget.email})? This action cannot be undone.
            </span>
          ) : (
            ""
          )
        }
        confirmLabel="Delete user"
      />
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <ToastProvider>
      <AdminUsersContent />
    </ToastProvider>
  );
}
