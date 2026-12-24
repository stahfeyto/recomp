import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { getEvolutionData } from "@/lib/data/evolution";
import { Evolution } from "./evolution";
import "./evolucao.css";

export const metadata: Metadata = { title: "Evolução · RECOMP" };

export default function EvolucaoPage() {
  return (
    <div className="stagger">
      <PageHeader
        title="Evolução"
      />
      <Suspense fallback={<EvolucaoSkeleton />}>
        <EvolucaoContent />
      </Suspense>
    </div>
  );
}

async function EvolucaoContent() {
  const data = await getEvolutionData();
  return <Evolution data={data} />;
}

function EvolucaoSkeleton() {
  return (
    <div className="evo" aria-busy="true" aria-label="A carregar gráficos">
      <Skeleton width={340} height={46} radius={23} />
      <Skeleton height={380} radius={28} />
      <div className="evo-pair">
        <Skeleton height={300} radius={28} />
        <Skeleton height={300} radius={28} />
      </div>
    </div>
  );
}
