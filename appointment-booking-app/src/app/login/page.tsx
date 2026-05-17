"use client";

import { signIn } from "next-auth/react";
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

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });

      if (res?.error) {
        toast({
          type: "error",
          title: "Sign in failed",
          message: "Invalid email or password. Try admin@booking.com / Admin@123",
        });
        return;
      }

      if (res?.ok) {
        toast({
          type: "success",
          title: "Welcome back",
          message: "Redirecting to your dashboard…",
        });
        router.push("/dashboard");
        return;
      }

      toast({
        type: "error",
        title: "Sign in failed",
        message: "Please try again.",
      });
    } catch {
      toast({
        type: "error",
        title: "Connection error",
        message: "Is SQL Server running?",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0a0a0f] p-4 pt-24">
      <div className="w-full max-w-md animate-scale-in rounded-2xl border border-white/[0.08] bg-[#13131a] p-8 shadow-2xl">
        <h1 className="mb-2 font-[family-name:var(--font-syne)] text-2xl font-bold text-white">
          Sign In
        </h1>
        <p className="mb-6 text-[13px] leading-relaxed text-white/40">
          Demo — Admin: admin@booking.com / Admin@123 · Customer: ibrahim@example.com /
          Customer@123
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className={labelClass}>
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="you@example.com"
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
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                placeholder="Enter your password"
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
          <button
            type="submit"
            disabled={loading}
            className={`${primaryBtnClass} w-full`}
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>
        <p className="mt-6 text-center text-[13px] text-white/40">
          Don&apos;t have an account?{" "}
          <Link
            href="/register"
            className="font-medium text-[#a89cfc] hover:text-[#c4b8fd]"
          >
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}
