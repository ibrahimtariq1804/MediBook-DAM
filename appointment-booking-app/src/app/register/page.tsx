"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { useToast } from "@/components/ui/Toast";
import {
  inputClass,
  labelClass,
  primaryBtnClass,
} from "@/lib/ui-styles";

function splitFullName(fullName: string): { firstName: string; lastName: string } | null {
  const trimmed = fullName.trim().replace(/\s+/g, " ");
  const space = trimmed.indexOf(" ");
  if (space <= 0) return null;
  return {
    firstName: trimmed.slice(0, space),
    lastName: trimmed.slice(space + 1).trim(),
  };
}

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const names = splitFullName(form.fullName);
    if (!names || !names.lastName) {
      toast({
        type: "warning",
        title: "Full name required",
        message: "Enter your first and last name (e.g. Ali Khan).",
      });
      return;
    }

    if (form.password !== form.confirmPassword) {
      toast({
        type: "warning",
        title: "Passwords do not match",
        message: "Please re-enter your password.",
      });
      return;
    }

    if (form.password.length < 8) {
      toast({
        type: "warning",
        title: "Password too short",
        message: "Password must be at least 8 characters.",
      });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.email.trim().toLowerCase(),
          password: form.password,
          firstName: names.firstName,
          lastName: names.lastName,
          phone: form.phone.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const errMsg = data.detail
          ? `${data.error}: ${data.detail}`
          : data.error || "Registration failed";
        toast({
          type: "error",
          title: "Registration failed",
          message: errMsg,
        });
        return;
      }
      toast({
        type: "success",
        title: "Account created",
        message: "You can sign in with your new credentials.",
      });
      router.push("/login?registered=1");
    } catch {
      toast({
        type: "error",
        title: "Connection error",
        message: "Could not reach the server. Try again.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0a0a0f] p-4 pt-24">
      <div className="w-full max-w-md animate-scale-in rounded-2xl border border-white/[0.08] bg-[#13131a] p-8 shadow-2xl">
        <h1 className="mb-6 font-[family-name:var(--font-syne)] text-2xl font-bold text-white">
          Create Account
        </h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="fullName" className={labelClass}>
              Full Name
            </label>
            <input
              id="fullName"
              type="text"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              required
              autoComplete="name"
              placeholder="First Last"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="email" className={labelClass}>
              Email
            </label>
            <input
              id="email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
              autoComplete="email"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="phone" className={labelClass}>
              Phone (optional)
            </label>
            <input
              id="phone"
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              autoComplete="tel"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="password" className={labelClass}>
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
                minLength={8}
                autoComplete="new-password"
                className={`${inputClass} pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-white/30 hover:text-white/60"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="confirmPassword" className={labelClass}>
              Confirm Password
            </label>
            <div className="relative">
              <input
                id="confirmPassword"
                type={showConfirm ? "text" : "password"}
                value={form.confirmPassword}
                onChange={(e) =>
                  setForm({ ...form, confirmPassword: e.target.value })
                }
                required
                autoComplete="new-password"
                className={`${inputClass} pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-white/30 hover:text-white/60"
                aria-label={showConfirm ? "Hide password" : "Show password"}
              >
                {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className={`${primaryBtnClass} w-full`}
          >
            {loading ? "Creating account..." : "Register"}
          </button>
        </form>
        <p className="mt-6 text-center text-[13px] text-white/40">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-[#a89cfc] hover:text-[#c4b8fd]"
          >
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
