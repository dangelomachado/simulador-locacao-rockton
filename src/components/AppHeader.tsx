"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/", label: "Simulador Financeiro" },
  { href: "/projeto", label: "Projetista 3D" },
];

interface AppHeaderProps {
  tag: string;
}

export function AppHeader({ tag }: AppHeaderProps) {
  const pathname = usePathname();

  return (
    <header className="bg-[#1e293b] text-white px-6 py-3 flex items-center justify-between gap-4 shadow-md">
      <div className="flex items-center gap-3">
        <h1 className="text-lg font-bold tracking-tight">Rockton</h1>
        <span className="hidden sm:inline text-[10px] bg-white/10 border border-white/20 rounded-full px-2.5 py-0.5 text-blue-200 font-medium">
          {tag}
        </span>
      </div>

      <nav className="flex items-center gap-1">
        {NAV.map((item) => {
          const ativo = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                ativo ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-white/10"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
