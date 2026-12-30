"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/", label: "Paranın değeri" },
  { href: "/karne", label: "Karne" },
  { href: "/kredi", label: "Kredi" },
  { href: "/yontem", label: "Yöntem" },
];

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="wrap flex flex-wrap items-center justify-between gap-x-8 pt-4 sm:pt-5">
      <Link href="/" className="font-display py-2 text-xl font-bold">
        Enflasyon Karnesi
      </Link>
      <nav aria-label="Sayfalar" className="-mx-2 flex flex-wrap">
        {navItems.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
            className="px-2 py-2.5 text-muted-foreground decoration-(--tag) decoration-4 underline-offset-8 transition-colors hover:text-foreground aria-[current]:font-semibold aria-[current]:text-foreground aria-[current]:underline sm:px-3"
          >
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
