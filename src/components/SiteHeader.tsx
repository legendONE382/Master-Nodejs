"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X, LogOut } from "lucide-react";
import { apiFetch } from "@/lib/client";
import type { Role } from "@/lib/types";

interface HeaderUser {
  name: string;
  role: Role;
}

export function SiteHeader({ user, variant = "pro" }: { user: HeaderUser | null; variant?: "pro" | "game" }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const links = user
    ? [
        { href: "/academy", label: "Academy" },
        { href: "/game", label: "Game Academy" },
        { href: "/academy/capstone", label: "Capstone" },
        ...(user.role !== "student" ? [{ href: "/instructor", label: "Teaching" }] : []),
        ...(user.role === "admin" ? [{ href: "/admin", label: "Admin" }] : []),
        { href: "/profile", label: "Profile" },
      ]
    : [
        { href: "/#curriculum", label: "Curriculum" },
        { href: "/#game", label: "Game Academy" },
        { href: "/#schools", label: "Schools" },
      ];

  async function logout() {
    await apiFetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    router.push("/login");
    router.refresh();
  }

  const isGame = variant === "game";

  return (
    <header
      className={`sticky top-0 z-40 border-b border-[var(--border)] ${
        isGame ? "bg-[var(--bg)]/95" : "bg-[var(--bg)]/95"
      } backdrop-blur`}
    >
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center gap-4">
        <Link href={user ? "/academy" : "/"} className="flex items-center gap-2 font-display text-lg font-semibold">
          <span
            aria-hidden
            className="w-6 h-6 rounded-[var(--radius)] bg-[var(--accent)] text-[var(--accent-ink)] flex items-center justify-center font-mono text-xs font-bold"
          >
            {isGame ? "▶" : "N"}
          </span>
          <span className="hidden sm:inline">Come &amp; Master Node.js</span>
          <span className="sm:hidden">C&amp;M</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 ml-auto">
          {links.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`px-3 py-1.5 rounded-[var(--radius)] text-sm font-medium ${
                  active ? "bg-[var(--surface-2)] text-[var(--ink)]" : "text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          {user ? (
            <button type="button" onClick={logout} className="btn btn-ghost btn-sm ml-2" aria-label="Sign out">
              <LogOut className="w-4 h-4" />
              <span className="hidden lg:inline">Sign out</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 ml-2">
              <Link href="/login" className="btn btn-ghost btn-sm">
                Sign in
              </Link>
              <Link href="/register" className="btn btn-primary btn-sm">
                Start learning
              </Link>
            </div>
          )}
        </nav>

        <button
          type="button"
          className="md:hidden ml-auto btn btn-ghost btn-sm"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {open && (
        <nav className="md:hidden border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 space-y-1">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="block px-3 py-2 rounded-[var(--radius)] text-sm font-medium hover:bg-[var(--surface-2)]"
            >
              {link.label}
            </Link>
          ))}
          {user ? (
            <button type="button" onClick={logout} className="w-full text-left px-3 py-2 text-sm font-medium text-[var(--danger)]">
              Sign out ({user.name})
            </button>
          ) : (
            <div className="flex gap-2 pt-2">
              <Link href="/login" className="btn btn-secondary flex-1" onClick={() => setOpen(false)}>
                Sign in
              </Link>
              <Link href="/register" className="btn btn-primary flex-1" onClick={() => setOpen(false)}>
                Start learning
              </Link>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}
