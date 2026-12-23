"use client";

import Link from "next/link";
import { Layers, Search } from "lucide-react";
import { Button } from "@/presentation/components/ui/button";

const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "Product guide", href: "#guide" },
  { label: "Templates", href: "#templates" },
  { label: "Pricing", href: "#pricing" },
  { label: "Enterprise", href: "#enterprise" },
];

export function LandingNavbar() {
  return (
    <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-[#dcdfe4] bg-white pr-6">
      <div className="flex h-full items-center">
        <Link
          href="/"
          className="flex h-full w-14 items-center justify-center bg-[#0c66e4] text-white"
          aria-label="HYBRA Home"
        >
          <Layers className="h-5 w-5 stroke-[2.5]" />
        </Link>

        <Link href="/" className="ml-6 flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-[4px] bg-[#0c66e4] text-white">
            <Layers className="h-3.5 w-3.5 stroke-[2.5]" />
          </span>
          <span className="text-base font-bold tracking-tight text-[#172b4d]">
            HYBRA
          </span>
        </Link>

        <nav className="ml-8 hidden items-center gap-6 md:flex">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="text-xs font-medium text-[#172b4d] transition-colors hover:text-[#0c66e4]"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-4">
        <Button
          asChild
          size="sm"
          className="h-8 rounded-full px-4 text-xs font-semibold"
        >
          <Link href="/onboarding">Get it free</Link>
        </Button>

        <button
          type="button"
          aria-label="Search"
          className="flex h-8 w-8 items-center justify-center rounded-full text-[#172b4d] hover:bg-[#f1f2f4] cursor-pointer"
        >
          <Search className="h-4 w-4" />
        </button>

        <div className="h-5 w-px bg-[#dcdfe4]" />

        <Link
          href="/login"
          className="text-xs font-semibold text-[#0c66e4] hover:underline"
        >
          Sign in
        </Link>
      </div>
    </header>
  );
}
