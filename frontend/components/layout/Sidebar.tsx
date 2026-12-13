
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  History,
  ChartNoAxesCombined,
  Settings,
  CircleHelp,
  Layers3,
  Zap,
  UserCircle,
  LogOut,
  ChevronUp,
} from "lucide-react";

import {
  getCurrentUser,
  logoutUser,
  type User,
} from "@/services/authService";

const navigation = [
  {
    title: "OVERVIEW",
    items: [
      { name: "Dashboard", href: "/", icon: LayoutDashboard },
      { name: "Swap", href: "/swap", icon: ArrowLeftRight },
      { name: "Portfolio", href: "/portfolio", icon: Wallet },
      { name: "Transactions", href: "/transactions", icon: History },
    ],
  },
  {
    title: "MANAGEMENT",
    items: [
      { name: "Analytics", href: "/analytics", icon: ChartNoAxesCombined },
      { name: "Settings", href: "/settings", icon: Settings },
    ],
  },
];

export default function Sidebar() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    getCurrentUser()
      .then(setUser)
      .catch(() => setUser(null));
  }, []);

  async function handleLogout() {
    setLoggingOut(true);

    try {
      await logoutUser();
      router.replace("/");
      router.refresh();
    } catch {
      setLoggingOut(false);
    }
  }

  const initials = user?.username
    ? user.username.slice(0, 2).toUpperCase()
    : "DF";

  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col border-r border-white/10 bg-[#0B1220] px-5 py-6 text-white">

      {/* Brand */}
      <div className="mb-10 flex items-center gap-3 px-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-400 text-[#0B1220]">
          <Layers3 size={23} />
        </div>

        <div>
          <h1 className="text-lg font-bold tracking-wide">
            DeFi<span className="text-teal-400">Flow</span>
          </h1>
          <p className="text-xs text-slate-500">
            Decentralized Finance
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-8">
        {navigation.map((section) => (
          <div key={section.title}>
            <p className="mb-3 px-3 text-[10px] font-semibold tracking-[0.18em] text-slate-500">
              {section.title}
            </p>

            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = item.href === "/";

                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
                      active
                        ? "bg-teal-400/10 text-teal-400"
                        : "text-slate-400 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <Icon size={19} strokeWidth={1.8} />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Profile Section */}
      <div className="relative mb-4">
        <button
          type="button"
          onClick={() => setProfileOpen(!profileOpen)}
          className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-left transition hover:bg-white/[0.07]"
          aria-expanded={profileOpen}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-400/15 text-sm font-bold text-teal-400">
            {user ? initials : <UserCircle size={23} />}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">
              {user?.username || "My Account"}
            </p>
            <p className="truncate text-xs text-slate-500">
              {user?.email || "Sign in to your account"}
            </p>
          </div>

          <ChevronUp
            size={17}
            className={`shrink-0 text-slate-400 transition ${
              profileOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {profileOpen && (
          <div className="absolute bottom-full left-0 z-50 mb-2 w-full overflow-hidden rounded-xl border border-white/10 bg-[#111C2E] p-2 shadow-2xl">

            {user ? (
              <>
                <div className="border-b border-white/10 px-3 py-3">
                  <p className="text-sm font-semibold text-white">
                    {user.username}
                  </p>
                  <p className="mt-1 truncate text-xs text-slate-400">
                    {user.email}
                  </p>
                  <p className="mt-2 text-[10px] font-medium uppercase tracking-wider text-teal-400">
                    {user.is_active ? "Active Account" : "Inactive Account"}
                  </p>
                </div>

                <Link
                  href="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="mt-1 flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-300 transition hover:bg-white/5 hover:text-white"
                >
                  <Settings size={17} />
                  Account Settings
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-red-400 transition hover:bg-red-400/10 disabled:opacity-50"
                >
                  <LogOut size={17} />
                  {loggingOut ? "Signing out..." : "Logout"}
                </button>
              </>
            ) : (
              <Link
                href="/login"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-teal-400 transition hover:bg-white/5"
              >
                <UserCircle size={18} />
                Sign In
              </Link>
            )}

          </div>
        )}
      </div>

      {/* Bottom Section */}
      <div className="space-y-2 border-t border-white/10 pt-5">
        <Link
          href="/help"
          className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400 hover:bg-white/5 hover:text-white"
        >
          <CircleHelp size={19} />
          Help Center
        </Link>

        <div className="rounded-xl border border-teal-400/20 bg-teal-400/5 p-3">
          <div className="mb-2 flex items-center gap-2 text-teal-400">
            <Zap size={16} />
            <span className="text-xs font-semibold">
              Platform Status
            </span>
          </div>
          <p className="text-xs text-slate-400">
            All systems operational
          </p>
        </div>
      </div>
    </aside>
  );
}
