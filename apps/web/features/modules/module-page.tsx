import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/shell-section";
import { ModuleTable, StatusBadge, type ModuleColumn } from "@/components/module/module-table";

export function ModulePage<T extends Record<string, string>>({
  eyebrow,
  title,
  description,
  tableTitle,
  tableDescription,
  rows,
  columns,
  primaryAction,
  secondaryAction = "Exportar"
}: {
  eyebrow: string;
  title: string;
  description: string;
  tableTitle: string;
  tableDescription: string;
  rows: T[];
  columns: ModuleColumn<T>[];
  primaryAction: string;
  secondaryAction?: string;
}) {
  return (
    <>
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        actions={
          <>
            <Button variant="outline">{secondaryAction}</Button>
            <Button>{primaryAction}</Button>
          </>
        }
      />
      <div className="mb-5 flex flex-wrap gap-2">
        <Badge variant="default">Tiempo real</Badge>
        <Badge variant="info">IA asistida</Badge>
        <Badge variant="secondary">Auditable</Badge>
      </div>
      <ModuleTable
        columns={columns}
        description={tableDescription}
        primaryAction={primaryAction}
        rows={rows}
        title={tableTitle}
      />
    </>
  );
}

export { StatusBadge };
