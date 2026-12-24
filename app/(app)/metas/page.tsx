import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { getGoalsPageData } from "@/lib/data/goals";
import { AssistantCard } from "./assistant-card";
import { GoalEditor } from "./goal-editor";
import { GoalsTimeline } from "./goals-timeline";
import "./metas.css";

export const metadata: Metadata = { title: "Metas · RECOMP" };

export default function MetasPage() {
  return (
    <div className="stagger">
      <PageHeader
        title="Metas"
      />
      <Suspense fallback={<MetasSkeleton />}>
        <MetasContent />
      </Suspense>
    </div>
  );
}

async function MetasContent() {
  const d = await getGoalsPageData();
  return (
    <div className="metas">
      <AssistantCard rec={d.recommendation} active={d.active} today={d.today} week={d.currentWeek} />

      <section aria-labelledby="editor-h">
        <header className="section-head">
          <h2 id="editor-h">Editar metas</h2>
        </header>
        <div className="goal-editor-wrap">
          <GoalEditor
            key={d.active?.id ?? "nova"}
            active={d.active}
            today={d.today}
            weightKg={d.weightKg}
          />
        </div>
      </section>

      <section aria-labelledby="historico-metas-h">
        <header className="section-head">
          <h2 id="historico-metas-h">Histórico</h2>
        </header>
        <GoalsTimeline goals={d.history} activeId={d.active?.id ?? null} today={d.today} />
      </section>
    </div>
  );
}

function MetasSkeleton() {
  return (
    <div className="grid gap-8" aria-busy="true" aria-label="A carregar metas">
      <Skeleton height={260} radius={32} />
      <Skeleton height={420} radius={28} />
    </div>
  );
}
