import Link from "next/link";
import type { ReactNode } from "react";

const PAGES = { profile: "Profile", jobs: "Jobs", settings: "Settings" };

/** The way around the app. `children` is what the page itself adds. */
export function Sidebar({ current, children }: { current: keyof typeof PAGES; children?: ReactNode }) {
  return (
    <div className="sidebar">
      <strong className="brand">Quarry</strong>
      <nav aria-label="Pages">
        {Object.entries(PAGES).map(([page, name]) => <Link key={page} href={`/${page}`} aria-current={page === current ? "page" : undefined}>{name}</Link>)}
      </nav>
      {children}
    </div>
  );
}
