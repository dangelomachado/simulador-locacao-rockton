"use client";

import { AppHeader } from "@/components/AppHeader";
import { PlannerShell } from "@/components/planner/PlannerShell";

export default function ProjetoPage() {
  return (
    <main className="min-h-screen bg-gray-50">
      <AppHeader tag="Projetista 3D" />
      <PlannerShell />
    </main>
  );
}
