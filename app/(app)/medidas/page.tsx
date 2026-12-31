import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { getTrackingCounts } from "@/lib/data/habits";
import { getMeasurementsPageData } from "@/lib/data/measurements";
import { DailyWeightCard } from "./daily-weight";
import { MeasurementHistory } from "./history";
import { ResetTracking } from "./reset";
import "./medidas.css";

export const metadata: Metadata = { title: "Histórico · RECOMP" };

/**
 * Histórico de medidas e pesagens, com editar e apagar, e o "Recomeçar" (apagar
 * tudo). O registo diário está em /registar.
 */
export default function MedidasPage() {
  return (
    <div className="stagger">
      <PageHeader
        title="Histórico"
        actions={
          <ButtonLink href="/registar" variant="primary">
            <Plus /> Registar hoje
          </ButtonLink>
        }
      />
      <Suspense fallback={<MedidasSkeleton />}>
        <MedidasContent />
      </Suspense>
    </div>
  );
}

async function MedidasContent() {
  const [data, counts] = await Promise.all([getMeasurementsPageData(), getTrackingCounts()]);
  return (
    <>
      <div className="medidas">
        <section aria-labelledby="historico-h" className="medidas__list">
          <header className="section-head section-head--first section-head--row">
            <h2 id="historico-h">Medidas</h2>
            <span className="chip num">
              {data.measurements.length} {data.measurements.length === 1 ? "registo" : "registos"}
            </span>
          </header>
          <MeasurementHistory rows={data.measurements} today={data.today} />
        </section>

        <DailyWeightCard
          today={data.today}
          weekly={data.weekly}
          todayWeight={data.todayWeight}
          recent={data.dailyWeights}
        />
      </div>
      <ResetTracking counts={counts} />
    </>
  );
}

function MedidasSkeleton() {
  return (
    <div className="medidas" aria-busy="true" aria-label="A carregar o histórico">
      <div className="grid content-start gap-3">
        <Skeleton width={160} height={24} />
        <Skeleton height={150} radius={24} />
        <Skeleton height={150} radius={24} />
      </div>
      <Skeleton height={260} radius={28} />
    </div>
  );
}
