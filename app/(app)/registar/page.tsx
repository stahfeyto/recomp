import { ChevronRight, History } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { StreakChip } from "@/components/ui/streak";
import { getHabitsToday } from "@/lib/data/habits";
import { getTodayData } from "@/lib/data/measurements";
import { MeasurementForm } from "../medidas/measurement-form";
import "../medidas/medidas.css";
import "./registar.css";
import { Habits } from "./habits";
import { TodayForm } from "./today-form";

export const metadata: Metadata = { title: "Registar · RECOMP" };

/**
 * Registar: dois mostradores (peso e cintura, botões ± e número grande), os
 * hábitos do dia (água, flexões e sono, que gravam sozinhos) e as medidas completas da semana em grupos
 * que abrem. No PC ficam lado a lado.
 */
export default function RegistarPage() {
  return (
    <div className="stagger registar">
      <PageHeader title="Registar hoje" />
      <Suspense fallback={<RegistarSkeleton />}>
        <RegistarContent />
      </Suspense>
    </div>
  );
}

async function RegistarContent() {
  const [data, habits] = await Promise.all([getTodayData(), getHabitsToday()]);
  return (
    <>
      <section className="dial" aria-labelledby="dial-title">
        <header className="section-head section-head--first section-head--row">
          <h2 id="dial-title">Peso e cintura</h2>
          <StreakChip days={data.streak} />
        </header>
        <TodayForm data={data} />
      </section>

      {habits.available && (
        <section className="habits" id="habitos" aria-labelledby="habits-title">
          <header className="section-head">
            <h2 id="habits-title">Hábitos</h2>
          </header>
          <Habits key={habits.today} data={habits} />
        </section>
      )}

      <section className="full" aria-labelledby="full-title">
        <header className="section-head">
          <h2 id="full-title">Medidas completas</h2>
        </header>
        <MeasurementForm today={data.today} lastValues={data.lastValues} />
      </section>

      <Link href="/medidas" className="registar__history">
        <span className="registar__history-icon" aria-hidden="true">
          <History />
        </span>
        Histórico e editar registos
        <ChevronRight className="registar__history-chevron" aria-hidden="true" />
      </Link>
    </>
  );
}

function RegistarSkeleton() {
  return (
    <div className="dial" aria-busy="true" aria-label="A carregar">
      <Skeleton width="40%" height={28} radius={8} />
      <div className="grid gap-4">
        <Skeleton height={176} radius={28} />
        <Skeleton height={176} radius={28} />
        <Skeleton height={56} radius={28} />
      </div>
    </div>
  );
}
