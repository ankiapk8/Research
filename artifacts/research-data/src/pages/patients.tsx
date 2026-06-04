import { useListPatients } from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import { Link } from "wouter";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useState, useMemo } from "react";
import { format } from "date-fns";
import { Search, Plus, ImageOff, FileSpreadsheet, Loader2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { exportToExcel } from "@/lib/export-utils";
import { useToast } from "@/hooks/use-toast";

function RadiologyThumb({ value }: { value: string | null | undefined }) {
  const isStoredPath = value?.startsWith("/objects/");
  const isExternalUrl = value && (value.startsWith("http://") || value.startsWith("https://"));
  const src = isStoredPath ? `/api/storage${value}` : isExternalUrl ? value : null;

  if (!src) {
    return <span className="text-muted-foreground/40"><ImageOff className="w-5 h-5" /></span>;
  }

  return (
    <img
      src={src}
      alt="Radiology"
      className="w-12 h-12 object-cover rounded border bg-muted"
      onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
    />
  );
}

export default function Patients() {
  const [search, setSearch] = useState("");
  const { data, isLoading } = useListPatients({ search });
  const { toast } = useToast();

  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [isExporting, setIsExporting] = useState(false);

  const patients = useMemo(() => data?.patients ?? [], [data]);

  const allIds = useMemo(() => patients.map((p) => p.id), [patients]);
  const allSelected = allIds.length > 0 && allIds.every((id) => selectedIds.has(id));
  const someSelected = allIds.some((id) => selectedIds.has(id));

  function toggleAll() {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(allIds));
    }
  }

  function toggleOne(id: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const selectedCount = selectedIds.size;
  const exportLabel = selectedCount > 0
    ? `Export ${selectedCount} selected`
    : `Export all (${patients.length})`;

  async function handleExport() {
    const toExport = selectedCount > 0
      ? patients.filter((p) => selectedIds.has(p.id))
      : patients;

    if (toExport.length === 0) {
      toast({ title: "Nothing to export", description: "No patient records found.", variant: "destructive" });
      return;
    }

    setIsExporting(true);
    try {
      await exportToExcel(toExport, "patients");
      toast({ title: "Export complete", description: `${toExport.length} record(s) exported to Excel.` });
    } catch (err) {
      toast({ title: "Export failed", description: (err as Error).message, variant: "destructive" });
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex justify-between items-center flex-wrap gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Patient Directory</h1>
            <p className="text-muted-foreground mt-1">Manage and search clinical research records.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={handleExport}
              disabled={isExporting || isLoading || patients.length === 0}
            >
              {isExporting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="mr-2 h-4 w-4 text-emerald-600" />
              )}
              {isExporting ? "Exporting…" : exportLabel}
            </Button>
            <Link href="/patients/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                New Patient
              </Button>
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center max-w-sm space-x-2 flex-1">
            <Search className="w-4 h-4 text-muted-foreground shrink-0" />
            <Input
              placeholder="Search by ID or Name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {selectedCount > 0 && (
            <span className="text-sm text-muted-foreground">
              {selectedCount} of {patients.length} selected
              <button
                className="ml-2 text-primary underline text-sm"
                onClick={() => setSelectedIds(new Set())}
              >
                Clear
              </button>
            </span>
          )}
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <Checkbox
                    checked={allSelected}
                    data-state={someSelected && !allSelected ? "indeterminate" : undefined}
                    onCheckedChange={toggleAll}
                    aria-label="Select all"
                  />
                </TableHead>
                <TableHead className="w-16">Radiology</TableHead>
                <TableHead>Patient ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Age</TableHead>
                <TableHead>Sex</TableHead>
                <TableHead>Date of Visit</TableHead>
                <TableHead>Provisional Diagnosis</TableHead>
                <TableHead className="w-20">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-4" /></TableCell>
                    <TableCell><Skeleton className="w-12 h-12 rounded" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-8" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  </TableRow>
                ))
              ) : patients.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center h-24 text-muted-foreground">
                    No patients found.
                  </TableCell>
                </TableRow>
              ) : (
                patients.map((patient) => {
                  const isSelected = selectedIds.has(patient.id);
                  return (
                    <TableRow
                      key={patient.id}
                      className={`hover:bg-muted/50 transition-colors ${isSelected ? "bg-primary/5" : ""}`}
                    >
                      <TableCell>
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => toggleOne(patient.id)}
                          aria-label={`Select ${patient.patientName}`}
                        />
                      </TableCell>
                      <TableCell>
                        <Link href={`/patients/${patient.id}`}>
                          <RadiologyThumb value={patient.radiologyImageFilePathOrLink} />
                        </Link>
                      </TableCell>
                      <TableCell className="font-medium">
                        <Link href={`/patients/${patient.id}`} className="text-primary hover:underline">
                          {patient.patientId}
                        </Link>
                      </TableCell>
                      <TableCell>{patient.patientName}</TableCell>
                      <TableCell>{patient.age ?? "-"}</TableCell>
                      <TableCell>{patient.sex ?? "-"}</TableCell>
                      <TableCell>
                        {patient.dateOfVisit ? format(new Date(patient.dateOfVisit), "MMM d, yyyy") : "-"}
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate">
                        {patient.provisionalDiagnosis ?? "-"}
                      </TableCell>
                      <TableCell>
                        <Link href={`/patients/${patient.id}/edit`}>
                          <Button variant="ghost" size="sm" className="text-xs h-7 px-2">
                            Edit
                          </Button>
                        </Link>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </Layout>
  );
}
