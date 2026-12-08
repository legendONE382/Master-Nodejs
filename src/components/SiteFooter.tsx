import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--border)] py-8 text-sm text-[var(--muted)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-4">
        <p>Come &amp; Master Node.js</p>
        <p>
          Created by{" "}
          <a
            href="https://emma.is-a.dev"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline"
          >
            Emmanuel
          </a>
        </p>
        <div className="flex gap-4">
          <Link href="/login" className="hover:underline">
            Sign in
          </Link>
          <Link href="/register" className="hover:underline">
            Register
          </Link>
        </div>
      </div>
    </footer>
  );
}
