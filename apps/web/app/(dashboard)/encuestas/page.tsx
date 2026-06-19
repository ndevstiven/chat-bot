import { ModulePage } from "@/features/modules/module-page";
import { genericColumns, genericRows } from "@/lib/module-factory";

export default function SurveysPage() {
  return <ModulePage eyebrow="Calidad" title="Encuestas CSAT y NPS posteriores a la atencion." description="Mide satisfaccion por agente, canal, categoria de ticket y resolucion." tableTitle="Encuestas" tableDescription="Reglas de envio y resultados." rows={genericRows} columns={genericColumns} primaryAction="Nueva encuesta" />;
}
