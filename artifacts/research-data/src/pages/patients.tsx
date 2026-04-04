import { useListPatients } from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import { Link } from "wouter";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { format } from "date-fns";
import { Search, Plus, ImageOff } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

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

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Patient Directory</h1>
            <p className="text-muted-foreground mt-1">Manage and search clinical research records.</p>
          </div>
          <Link href="/patients/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              New Patient
            </Button>
          </Link>
        </div>

        <div className="flex items-center max-w-sm space-x-2">
          <Search className="w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search by ID or Name..." 
            value={search} 
            onChange={(e) => setSearch(e.target.value)} 
          />
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Radiology</TableHead>
                <TableHead>Patient ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Age</TableHead>
                <TableHead>Sex</TableHead>
                <TableHead>Date of Visit</TableHead>
                <TableHead>Provisional Diagnosis</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="w-12 h-12 rounded" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-8" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                  </TableRow>
                ))
              ) : data?.patients.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center h-24 text-muted-foreground">
                    No patients found.
                  </TableCell>
                </TableRow>
              ) : (
                data?.patients.map((patient) => (
                  <TableRow key={patient.id} className="cursor-pointer hover:bg-muted/50 transition-colors">
                    <TableCell>
                      <Link href={`/patients/${patient.id}`}>
                        <RadiologyThumb value={patient.radiologyImageFilePathOrLink} />
                      </Link>
                    </TableCell>
                    <TableCell className="font-medium">
                      <Link href={`/patients/${patient.id}`} className="block w-full h-full text-primary hover:underline">
                        {patient.patientId}
                      </Link>
                    </TableCell>
                    <TableCell>{patient.patientName}</TableCell>
                    <TableCell>{patient.age ?? "-"}</TableCell>
                    <TableCell>{patient.sex ?? "-"}</TableCell>
                    <TableCell>{patient.dateOfVisit ? format(new Date(patient.dateOfVisit), "MMM d, yyyy") : "-"}</TableCell>
                    <TableCell className="max-w-[200px] truncate">{patient.provisionalDiagnosis ?? "-"}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </Layout>
  );
}
