import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export type ModuleColumn<T> = {
  key: keyof T | string;
  label: string;
  render?: (row: T) => ReactNode;
};

export function ModuleTable<T extends Record<string, string>>({
  title,
  description,
  rows,
  columns,
  primaryAction,
  filters = ["Estado", "Fecha", "Canal"]
}: {
  title: string;
  description: string;
  rows: T[];
  columns: ModuleColumn<T>[];
  primaryAction: string;
  filters?: string[];
}) {
  return (
    <Card>
      <CardHeader className="flex-col items-stretch gap-4 xl:flex-row xl:items-center">
        <div>
          <CardTitle>{title}</CardTitle>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {filters.map((filter) => (
            <Button key={filter} size="sm" variant="outline">{filter}</Button>
          ))}
          <Button size="sm">{primaryAction}</Button>
        </div>
      </CardHeader>
      <CardContent>
        <Input className="mb-4 max-w-md" placeholder="Buscar por cliente, ID, estado o responsable" />
        <div className="overflow-hidden rounded-2xl border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((column) => (
                  <TableHead key={String(column.key)}>{column.label}</TableHead>
                ))}
                <TableHead>Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row, index) => (
                <TableRow key={`${title}-${index}`}>
                  {columns.map((column) => (
                    <TableCell key={String(column.key)}>
                      {column.render ? column.render(row) : row[column.key as keyof T]}
                    </TableCell>
                  ))}
                  <TableCell>
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="outline">Ver</Button>
                      <Button size="sm" variant="ghost">Auditar</Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

export function StatusBadge({ value }: { value: string }) {
  const variant = value.includes("Vencido") || value.includes("Critica") || value.includes("Fallida")
    ? "danger"
    : value.includes("Pendiente") || value.includes("Programada") || value.includes("revision")
      ? "warning"
      : value.includes("Aprobada") || value.includes("Emitido") || value.includes("En ejecucion")
        ? "default"
        : "secondary";

  return <Badge variant={variant}>{value}</Badge>;
}
