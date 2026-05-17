"use client";

import { useEffect, useState } from "react";
import { signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { ghostBtnClass, getInitials } from "@/lib/ui-styles";

export interface LogoutDialogProps {
  isOpen: boolean;
  onClose: () => void;
  userName: string;
  userEmail: string;
}

export default function LogoutDialog({
  isOpen,
  onClose,
  userName,
  userEmail,
}: LogoutDialogProps) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut({ redirect: false });
      onClose();
      router.replace("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xs rounded-2xl border border-white/[0.09] bg-[#13131a] p-6 animate-scale-in"
        onClick={(e: React.MouseEvent) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#7c6dfa]/20 font-[family-name:var(--font-syne)] text-[15px] font-bold text-[#a89cfc]">
            {getInitials(userName)}
          </div>
          <div>
            <p className="font-[family-name:var(--font-syne)] text-[14px] font-semibold text-white">
              {userName}
            </p>
            <p className="mt-0.5 text-[11px] text-white/40">{userEmail}</p>
          </div>
        </div>
        <div className="my-4 border-t border-white/[0.06]" />
        <p className="mb-5 text-[13px] leading-relaxed text-white/45">
          Are you sure you want to sign out? Any unsaved progress will be lost.
        </p>
        <div className="flex gap-3">
          <button type="button" className={`${ghostBtnClass} flex-1`} onClick={onClose}>
            Stay
          </button>
          <button
            type="button"
            disabled={signingOut}
            className="flex-1 rounded-xl bg-[#7c6dfa] py-2.5 font-[family-name:var(--font-syne)] text-[13px] font-semibold text-white transition-all hover:bg-[#9283fb] disabled:cursor-wait disabled:opacity-70"
            onClick={() => void handleSignOut()}
          >
            {signingOut ? "Signing out…" : "Sign Out"}
          </button>
        </div>
      </div>
    </div>
  );
}
