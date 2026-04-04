import { Layout } from "@/components/layout";
import { useGetPatient, getGetPatientQueryKey, useDeletePatient, getListPatientsQueryKey, getGetPatientStatsQueryKey } from "@workspace/api-client-react";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Edit, Trash2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle, 
  AlertDialogTrigger 
} from "@/components/ui/alert-dialog";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

function Field({ label, value }: { label: string, value: string | number | null | undefined }) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <div className="mb-4">
      <div className="text-sm font-medium text-muted-foreground">{label}</div>
      <div className="mt-1 text-sm">{value}</div>
    </div>
  );
}

export default function PatientDetail() {
  const { id } = useParams();
  const patientId = Number(id);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const { data: patient, isLoading } = useGetPatient(patientId, {
    query: { enabled: !!patientId, queryKey: getGetPatientQueryKey(patientId) }
  });

  const deletePatient = useDeletePatient();

  const handleDelete = async () => {
    try {
      await deletePatient.mutateAsync({ id: patientId });
      toast({ title: "Success", description: "Patient record deleted." });
      queryClient.invalidateQueries({ queryKey: getListPatientsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetPatientStatsQueryKey() });
      setLocation("/patients");
    } catch (e) {
      toast({ title: "Error", description: "Failed to delete record.", variant: "destructive" });
    }
  };

  return (
    <Layout>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Patient Record</h1>
            <p className="text-muted-foreground mt-1">{patient?.patientId}</p>
          </div>
          
          {patient && (
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setLocation(`/patients/${patient.id}/edit`)}>
                <Edit className="w-4 h-4 mr-2" /> Edit
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive">
                    <Trash2 className="w-4 h-4 mr-2" /> Delete
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently delete the patient record. This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">Delete</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-8">
            <Skeleton className="h-[200px] w-full" />
            <Skeleton className="h-[200px] w-full" />
          </div>
        ) : patient ? (
          <div className="space-y-6">
            <div className="bg-card border rounded-lg p-6">
              <h2 className="text-lg font-semibold border-b pb-2 mb-4">Patient Information</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Field label="Patient ID" value={patient.patientId} />
                <Field label="Name" value={patient.patientName} />
                <Field label="Age" value={patient.age} />
                <Field label="Sex" value={patient.sex} />
                <Field label="Date of Visit" value={patient.dateOfVisit ? format(new Date(patient.dateOfVisit), "MMM d, yyyy") : null} />
              </div>
            </div>

            <div className="bg-card border rounded-lg p-6">
              <h2 className="text-lg font-semibold border-b pb-2 mb-4">Clinical Presentation</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Field label="Chief Complaint" value={patient.chiefComplaint} />
                <Field label="Vital Signs" value={patient.vitalSigns} />
              </div>
            </div>

            <div className="bg-card border rounded-lg p-6">
              <h2 className="text-lg font-semibold border-b pb-2 mb-4">Trauma History</h2>
              <Field label="History" value={patient.historyTrauma} />
              <Field label="Mechanism of Injury & Localisation" value={patient.mechanismOfInjuryAndLocalisation} />
              <Field label="Signs & Symptoms" value={patient.signsAndSymptomsTrauma} />
            </div>

            <div className="bg-card border rounded-lg p-6">
              <h2 className="text-lg font-semibold border-b pb-2 mb-4">Medical History</h2>
              <Field label="History" value={patient.historyMedical} />
              <Field label="Signs & Symptoms" value={patient.signsAndSymptomsMedical} />
              <Field label="Risk Factors" value={patient.riskFactors} />
            </div>

            <div className="bg-card border rounded-lg p-6">
              <h2 className="text-lg font-semibold border-b pb-2 mb-4">Diagnosis & Findings</h2>
              <Field label="Provisional Diagnosis" value={patient.provisionalDiagnosis} />
              <Field label="Emergency Report" value={patient.emergencyReport} />
            </div>

            <div className="bg-card border rounded-lg p-6">
              <h2 className="text-lg font-semibold border-b pb-2 mb-4">Radiology & AI</h2>
              {patient.radiologyImageFilePathOrLink ? (
                <div className="mb-4">
                  <div className="text-sm font-medium text-muted-foreground mb-2">Radiology Image</div>
                  {patient.radiologyImageFilePathOrLink.startsWith("/objects/") ? (
                    <div className="border rounded-lg overflow-hidden bg-muted/30 max-w-lg">
                      <img
                        src={`/api/storage${patient.radiologyImageFilePathOrLink}`}
                        alt="Radiology image"
                        className="w-full max-h-96 object-contain"
                        data-testid="img-radiology-detail"
                      />
                    </div>
                  ) : (
                    <a
                      href={patient.radiologyImageFilePathOrLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-primary underline break-all"
                      data-testid="link-radiology"
                    >
                      {patient.radiologyImageFilePathOrLink}
                    </a>
                  )}
                </div>
              ) : null}
              <Field label="AI Prediction Output" value={patient.aiPredictionOutput} />
            </div>

            <div className="bg-card border rounded-lg p-6">
              <h2 className="text-lg font-semibold border-b pb-2 mb-4">Final Diagnosis</h2>
              <Field label="Final Confirmed Diagnosis" value={patient.finalConfirmedDiagnosis} />
              <Field label="Final Confirmed Diagnosis (د عزمي)" value={patient.finalConfirmedDiagnosisAr} />
              <Field label="Notes" value={patient.notes} />
            </div>
          </div>
        ) : (
          <div>Patient not found.</div>
        )}
      </div>
    </Layout>
  );
}
