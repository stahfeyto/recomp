import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { getTrainingWeek } from "@/lib/data/training";
import { WeekView } from "./week-view";
import "./treino.css";

export const metadata: Metadata = { title: "Treino · RECOMP" };

export default function TreinoPage() {
  return (
    <div className="stagger">
      <PageHeader
        title="Treino"
      />
      <Suspense fallback={<TreinoSkeleton />}>
        <TreinoContent />
      </Suspense>
    </div>
  );
}

async function TreinoContent() {
  const { week, todayWeekday } = await getTrainingWeek();
  return <WeekView week={week} todayWeekday={todayWeekday} />;
}

function TreinoSkeleton() {
  return (
    <div className="week" aria-busy="true" aria-label="A carregar o plano">
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} height={300} radius={28} />
      ))}
    </div>
  );
}
