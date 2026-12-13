"use client";

import { useState, useCallback } from "react";
import IntroAnimation from "@/components/layout/IntroAnimation";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Layers3,
  Wallet,
  ChartNoAxesCombined,
  ShieldCheck,
  Zap,
  Activity,
  Menu,
} from "lucide-react";

const features = [
  {
    icon: Wallet,
    title: "Unified Portfolio",
    description:
      "Monitor your digital assets and wallet balances from one intelligent dashboard.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Market Intelligence",
    description:
      "Understand market movements with portfolio analytics and historical market data.",
  },
  {
    icon: ShieldCheck,
    title: "Wallet Control",
    description:
      "Connect your Web3 wallet and maintain control of your digital assets.",
  },
];

export default function Home() {
  const [introComplete, setIntroComplete] = useState(false);

  const handleIntroComplete = useCallback(() => {
    setIntroComplete(true);
  }, []);

  if (!introComplete) {
    return <IntroAnimation onComplete={handleIntroComplete} />;
  }
  return (
    <main className="min-h-screen overflow-hidden bg-[#07111D] text-white">

      {/* Navigation */}
      <nav className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">

        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-400 text-[#07111D]">
            <Layers3 size={23} />
          </div>
          <span className="text-xl font-bold tracking-tight">
            DeFi<span className="text-teal-400">Flow</span>
          </span>
        </Link>

        <div className="hidden items-center gap-9 md:flex">
          <a href="#features" className="text-sm text-slate-400 transition hover:text-white">
            Features
          </a>
          <a href="#about" className="text-sm text-slate-400 transition hover:text-white">
            About
          </a>
          <Link href="/login" className="text-sm text-slate-400 transition hover:text-white">
            Login
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/register"
            className="hidden rounded-lg bg-teal-400 px-5 py-3 text-sm font-semibold text-[#07111D] transition hover:bg-teal-300 sm:block"
          >
            Get Started <ArrowUpRight className="ml-1 inline" size={16} />
          </Link>

          <Link href="/login" className="rounded-lg border border-white/10 p-2 md:hidden">
            <Menu size={21} />
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative mx-auto flex max-w-7xl flex-col items-center px-6 pb-24 pt-20 text-center lg:px-10 lg:pb-32 lg:pt-28">

        {/* Background glow */}
        <div className="pointer-events-none absolute left-1/2 top-20 h-80 w-80 -translate-x-1/2 rounded-full bg-teal-400/10 blur-[120px]" />

        <div className="relative mb-8 flex items-center gap-2 rounded-full border border-teal-400/20 bg-teal-400/5 px-4 py-2">
          <span className="h-2 w-2 animate-pulse rounded-full bg-teal-400" />
          <span className="text-xs font-medium tracking-wide text-teal-300">
            A NEW PERSPECTIVE ON DECENTRALIZED FINANCE
          </span>
        </div>

        {/* Animated logo */}
        <div className="logo-reveal relative mb-9 flex h-24 w-24 items-center justify-center rounded-[28px] border border-teal-300/20 bg-gradient-to-br from-teal-300/20 to-teal-900/10 shadow-[0_0_80px_rgba(45,212,191,0.15)]">
          <Layers3 size={48} strokeWidth={1.5} className="text-teal-300" />
        </div>

        <h1 className="relative max-w-5xl text-4xl font-semibold leading-tight tracking-tight sm:text-6xl lg:text-7xl">
          Your financial world.
          <span className="block bg-gradient-to-r from-teal-200 via-teal-400 to-emerald-500 bg-clip-text text-transparent">
            Decentralized.
          </span>
        </h1>

        <p className="relative mt-7 max-w-2xl text-base leading-8 text-slate-400 sm:text-lg">
          Take control of your digital assets with intelligent portfolio
          analytics, market insights and seamless Web3 wallet integration.
          Everything you need, in one place.
        </p>

        <div className="relative mt-10 flex w-full flex-col justify-center gap-4 sm:w-auto sm:flex-row">
          <Link
            href="/register"
            className="rounded-xl bg-teal-400 px-7 py-4 text-sm font-bold text-[#07111D] transition hover:-translate-y-1 hover:bg-teal-300"
          >
            Explore DeFiFlow <ArrowRight className="ml-2 inline" size={17} />
          </Link>

          <Link
            href="/login"
            className="rounded-xl border border-white/10 bg-white/[0.03] px-7 py-4 text-sm font-semibold text-white transition hover:bg-white/[0.08]"
          >
            Sign In
          </Link>
        </div>

        <div className="relative mt-16 flex flex-wrap justify-center gap-x-8 gap-y-3 text-xs text-slate-500">
          <span className="flex items-center gap-2">
            <ShieldCheck size={15} className="text-teal-400" />
            Wallet-first architecture
          </span>
          <span className="flex items-center gap-2">
            <Activity size={15} className="text-teal-400" />
            Market analytics
          </span>
          <span className="flex items-center gap-2">
            <Zap size={15} className="text-teal-400" />
            Web3 integration
          </span>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-t border-white/[0.06] bg-[#0A1623] px-6 py-24 lg:px-10">
        <div className="mx-auto max-w-7xl">

          <div className="mx-auto mb-14 max-w-2xl text-center">
            <p className="text-xs font-semibold tracking-[0.2em] text-teal-400">
              BUILT FOR YOUR FINANCIAL JOURNEY
            </p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
              Everything connected.
              <span className="block text-slate-400">Everything in control.</span>
            </h2>
            <p className="mt-5 text-sm leading-7 text-slate-400">
              Powerful tools designed to make managing your decentralized
              financial world more intuitive.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <div
                  key={feature.title}
                  className="group rounded-2xl border border-white/[0.07] bg-white/[0.02] p-8 transition duration-300 hover:-translate-y-2 hover:border-teal-400/30 hover:bg-teal-400/[0.03]"
                >
                  <div className="mb-7 flex h-12 w-12 items-center justify-center rounded-xl border border-teal-400/20 bg-teal-400/10 text-teal-400">
                    <Icon size={23} />
                  </div>

                  <h3 className="text-lg font-semibold">
                    {feature.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-slate-400">
                    {feature.description}
                  </p>

                  <div className="mt-7 flex items-center gap-2 text-sm font-medium text-teal-400">
                    Discover more <ArrowUpRight size={16} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* About / CTA */}
      <section id="about" className="px-6 py-24 lg:px-10">
        <div className="mx-auto max-w-5xl overflow-hidden rounded-3xl border border-teal-400/15 bg-gradient-to-br from-[#102B35] to-[#0B1725] px-7 py-16 text-center sm:px-14">
          <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-400/10 text-teal-300">
            <Layers3 size={29} />
          </div>

          <h2 className="text-3xl font-semibold sm:text-4xl">
            Take the next step in Web3.
          </h2>

          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-slate-400">
            Bring your portfolio, market insights and connected wallets
            together with DeFiFlow.
          </p>

          <Link
            href="/register"
            className="mt-9 inline-flex items-center rounded-xl bg-teal-400 px-7 py-4 text-sm font-bold text-[#07111D] transition hover:bg-teal-300"
          >
            Create Your Account <ArrowRight className="ml-2" size={17} />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.06] px-6 py-8 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-2">
            <Layers3 size={19} className="text-teal-400" />
            <span className="font-semibold">
              DeFi<span className="text-teal-400">Flow</span>
            </span>
          </div>

          <p className="text-xs text-slate-500">
            © 2026 DeFiFlow. All rights reserved.
          </p>

          <Link href="/login" className="text-xs text-slate-400 hover:text-teal-400">
            Access Dashboard
          </Link>
        </div>
      </footer>

    </main>
  );
}
