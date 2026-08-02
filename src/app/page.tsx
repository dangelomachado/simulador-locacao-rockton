"use client";

import { AppHeader } from "@/components/AppHeader";
import { SimulatorShell } from "@/components/SimulatorShell";

export default function Home() {
  return (
    <main className="min-h-screen bg-gray-50">
      <AppHeader tag="Leasing Simulator" />
      <SimulatorShell />
    </main>
  );
}
