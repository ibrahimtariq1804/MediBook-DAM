"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CalendarPlus } from "lucide-react";
import { getInitials, primaryBtnClass } from "@/lib/ui-styles";

const LogoutDialog = dynamic(() => import("@/components/ui/LogoutDialog"), {
  ssr: false,
  loading: () => null,
});

const AUTH_ROUTES = ["/login", "/register"];

export function AppShell() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [logoutOpen, setLogoutOpen] = useState(false);

  const isAdmin = session?.user?.role === "admin";
  const hideNav = AUTH_ROUTES.includes(pathname);

  const linkClass = (href: string) => {
    const active =
      pathname === href ||
      (href !== "/" && pathname.startsWith(`${href}/`)) ||
      (href === "/dashboard" && pathname === "/dashboard");
    return `font-[family-name:var(--font-syne)] text-[13px] font-medium transition-colors ${
      active ? "text-[#a89cfc]" : "text-white/45 hover:text-white/75"
    }`;
  };

  const userName = session?.user?.name ?? "User";
  const userEmail = session?.user?.email ?? "";

  return (
    <>
      <header className="fixed top-0 right-0 left-0 z-40 border-b border-white/[0.06] bg-[#0a0a0f]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-8">
            <Link
              href="/"
              className="font-[family-name:var(--font-syne)] text-[20px] font-bold tracking-tight text-white"
            >
              Medi<span className="text-[#7c6dfa]">Book</span>
            </Link>

            {session && !hideNav && (
              <nav className="hidden items-center gap-6 md:flex">
                <Link href="/dashboard" className={linkClass("/dashboard")}>
                  Dashboard
                </Link>
                <Link href="/dashboard" className={linkClass("/dashboard")}>
                  Appointments
                </Link>
                <Link href="/payments" className={linkClass("/payments")}>
                  Payments
                </Link>
                {isAdmin && (
                  <Link
                    href="/admin"
                    className={`rounded-lg px-3 py-1.5 font-[family-name:var(--font-syne)] text-[12px] font-semibold transition-colors ${
                      pathname.startsWith("/admin")
                        ? "bg-orange-400/15 text-orange-300"
                        : "bg-orange-400/10 text-orange-400/90 hover:bg-orange-400/15"
                    }`}
                  >
                    Admin
                  </Link>
                )}
              </nav>
            )}
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            {session ? (
              <>
                <Link
                  href="/book"
                  className={`${primaryBtnClass} hidden items-center gap-2 sm:inline-flex`}
                >
                  <CalendarPlus size={15} />
                  Book Now
                </Link>
                <button
                  type="button"
                  onClick={() => setLogoutOpen(true)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7c6dfa]/20 font-[family-name:var(--font-syne)] text-[12px] font-bold text-[#a89cfc] ring-1 ring-[#7c6dfa]/30 transition-all hover:bg-[#7c6dfa]/30"
                  aria-label="Account menu"
                >
                  {getInitials(userName)}
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="font-[family-name:var(--font-syne)] text-[13px] font-medium text-white/50 transition-colors hover:text-white/80"
                >
                  Sign In
                </Link>
                <Link href="/register" className={primaryBtnClass}>
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <LogoutDialog
        isOpen={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        userName={userName}
        userEmail={userEmail}
      />
    </>
  );
}
