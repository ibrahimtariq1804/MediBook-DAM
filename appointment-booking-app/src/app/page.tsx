import Link from "next/link";
import { Calendar, Clock, Shield } from "lucide-react";
import { cardClass, ghostBtnClass, primaryBtnClass } from "@/lib/ui-styles";

const FEATURES = [
  {
    icon: Calendar,
    title: "Easy Booking",
    description:
      "Pick a service, choose your doctor, and reserve a slot in minutes with our guided wizard.",
  },
  {
    icon: Clock,
    title: "Real-Time Slots",
    description:
      "See live availability and avoid double-booking thanks to optimized database concurrency.",
  },
  {
    icon: Shield,
    title: "Secure Payments",
    description:
      "Pay with cash, card, or online — track history and pending balances from one dashboard.",
  },
];

export default function Home() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0a0a0f] pt-16">
      <div
        className="pointer-events-none absolute -top-32 left-1/4 h-[420px] w-[420px] rounded-full bg-[#7c6dfa]/20 blur-[120px]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute top-1/3 right-0 h-[360px] w-[360px] rounded-full bg-[#2dd4bf]/10 blur-[100px]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute bottom-0 left-0 h-[300px] w-[300px] rounded-full bg-[#fb7185]/8 blur-[90px]"
        aria-hidden
      />

      <main className="relative mx-auto max-w-6xl px-5 pb-24 pt-20 sm:px-8 sm:pt-28">
        <section className="mx-auto max-w-3xl text-center animate-in">
          <p className="mb-4 inline-block rounded-full border border-[#7c6dfa]/25 bg-[#7c6dfa]/10 px-4 py-1.5 font-[family-name:var(--font-syne)] text-[11px] font-semibold uppercase tracking-widest text-[#a89cfc]">
            DAM Project · Database Performance
          </p>
          <h1 className="font-[family-name:var(--font-syne)] text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl md:text-6xl">
            <span className="bg-gradient-to-r from-[#7c6dfa] via-[#a89cfc] to-[#2dd4bf] bg-clip-text text-transparent">
              Healthcare appointments
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-white/45">
            MediBook connects patients with clinics through a fast, dark-first booking
            experience — scheduling, payments, and admin tools in one place.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link href="/login" className={`${primaryBtnClass} px-8 py-3 text-[14px]`}>
              Get Started
            </Link>
            <Link
              href="/register"
              className={`${ghostBtnClass} px-8 py-3 text-[14px]`}
            >
              Create Account
            </Link>
          </div>
        </section>

        <section className="mt-24 grid gap-6 sm:grid-cols-3">
          {FEATURES.map((feature, i) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className={`${cardClass} p-7 anim-d${i + 2} animate-in`}
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#7c6dfa]/15">
                  <Icon className="text-[#a89cfc]" size={22} />
                </div>
                <h3 className="mb-2 font-[family-name:var(--font-syne)] text-[16px] font-bold text-white">
                  {feature.title}
                </h3>
                <p className="text-[13px] leading-relaxed text-white/40">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}
