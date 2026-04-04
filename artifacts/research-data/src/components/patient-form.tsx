import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { useCreatePatient, useUpdatePatient, getListPatientsQueryKey, getGetPatientStatsQueryKey, getGetPatientQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

const patientSchema = z.object({
  patientId: z.string().min(1, "Patient ID is required"),
  patientName: z.string().min(1, "Patient Name is required"),
  age: z.coerce.number().nullable().optional(),
  sex: z.enum(["Male", "Female", "Other"]).nullable().optional(),
  dateOfVisit: z.string().nullable().optional(),
  chiefComplaint: z.string().nullable().optional(),
  vitalSigns: z.string().nullable().optional(),
  historyTrauma: z.string().nullable().optional(),
  mechanismOfInjuryAndLocalisation: z.string().nullable().optional(),
  signsAndSymptomsTrauma: z.string().nullable().optional(),
  historyMedical: z.string().nullable().optional(),
  signsAndSymptomsMedical: z.string().nullable().optional(),
  riskFactors: z.string().nullable().optional(),
  provisionalDiagnosis: z.string().nullable().optional(),
  radiologyImageFilePathOrLink: z.string().nullable().optional(),
  emergencyReport: z.string().nullable().optional(),
  aiPredictionOutput: z.string().nullable().optional(),
  finalConfirmedDiagnosisAr: z.string().nullable().optional(),
  finalConfirmedDiagnosis: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
});

type PatientFormValues = z.infer<typeof patientSchema>;

interface PatientFormProps {
  initialData?: any;
  isEdit?: boolean;
}

export function PatientForm({ initialData, isEdit }: PatientFormProps) {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const createPatient = useCreatePatient();
  const updatePatient = useUpdatePatient();

  const defaultValues: Partial<PatientFormValues> = {
    patientId: initialData?.patientId || "",
    patientName: initialData?.patientName || "",
    age: initialData?.age || null,
    sex: initialData?.sex || null,
    dateOfVisit: initialData?.dateOfVisit ? new Date(initialData.dateOfVisit).toISOString().split('T')[0] : "",
    chiefComplaint: initialData?.chiefComplaint || "",
    vitalSigns: initialData?.vitalSigns || "",
    historyTrauma: initialData?.historyTrauma || "",
    mechanismOfInjuryAndLocalisation: initialData?.mechanismOfInjuryAndLocalisation || "",
    signsAndSymptomsTrauma: initialData?.signsAndSymptomsTrauma || "",
    historyMedical: initialData?.historyMedical || "",
    signsAndSymptomsMedical: initialData?.signsAndSymptomsMedical || "",
    riskFactors: initialData?.riskFactors || "",
    provisionalDiagnosis: initialData?.provisionalDiagnosis || "",
    radiologyImageFilePathOrLink: initialData?.radiologyImageFilePathOrLink || "",
    emergencyReport: initialData?.emergencyReport || "",
    aiPredictionOutput: initialData?.aiPredictionOutput || "",
    finalConfirmedDiagnosisAr: initialData?.finalConfirmedDiagnosisAr || "",
    finalConfirmedDiagnosis: initialData?.finalConfirmedDiagnosis || "",
    notes: initialData?.notes || "",
  };

  const form = useForm<PatientFormValues>({
    resolver: zodResolver(patientSchema),
    defaultValues,
  });

  const onSubmit = async (data: PatientFormValues) => {
    try {
      if (isEdit && initialData?.id) {
        await updatePatient.mutateAsync({ id: initialData.id, data });
        toast({ title: "Success", description: "Patient record updated." });
        queryClient.invalidateQueries({ queryKey: getGetPatientQueryKey(initialData.id) });
      } else {
        const res = await createPatient.mutateAsync({ data });
        toast({ title: "Success", description: "Patient record created." });
        setLocation(`/patients/${res.id}`);
      }
      queryClient.invalidateQueries({ queryKey: getListPatientsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetPatientStatsQueryKey() });
      if (!isEdit) {
        setLocation("/patients");
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to save record.", variant: "destructive" });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        
        <div className="bg-card border rounded-lg p-6 space-y-4">
          <h2 className="text-xl font-semibold border-b pb-2 mb-4">Patient Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <FormField control={form.control} name="patientId" render={({ field }) => (
              <FormItem>
                <FormLabel>Patient ID</FormLabel>
                <FormControl><Input {...field} value={field.value || ""} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="patientName" render={({ field }) => (
              <FormItem>
                <FormLabel>Patient Name</FormLabel>
                <FormControl><Input {...field} value={field.value || ""} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="age" render={({ field }) => (
              <FormItem>
                <FormLabel>Age</FormLabel>
                <FormControl><Input type="number" {...field} value={field.value || ""} onChange={e => field.onChange(e.target.value ? Number(e.target.value) : null)} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="sex" render={({ field }) => (
              <FormItem>
                <FormLabel>Sex</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value || undefined}>
                  <FormControl>
                    <SelectTrigger><SelectValue placeholder="Select sex" /></SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="Male">Male</SelectItem>
                    <SelectItem value="Female">Female</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )} />
          </div>
        </div>

        <div className="bg-card border rounded-lg p-6 space-y-4">
          <h2 className="text-xl font-semibold border-b pb-2 mb-4">Clinical Presentation</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField control={form.control} name="dateOfVisit" render={({ field }) => (
              <FormItem>
                <FormLabel>Date of Visit</FormLabel>
                <FormControl><Input type="date" {...field} value={field.value || ""} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="vitalSigns" render={({ field }) => (
              <FormItem>
                <FormLabel>Vital Signs</FormLabel>
                <FormControl><Textarea {...field} value={field.value || ""} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="chiefComplaint" render={({ field }) => (
              <FormItem className="md:col-span-2">
                <FormLabel>Chief Complaint</FormLabel>
                <FormControl><Textarea {...field} value={field.value || ""} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
          </div>
        </div>

        <div className="bg-card border rounded-lg p-6 space-y-4">
          <h2 className="text-xl font-semibold border-b pb-2 mb-4">Trauma History</h2>
          <div className="grid grid-cols-1 gap-4">
            <FormField control={form.control} name="historyTrauma" render={({ field }) => (
              <FormItem>
                <FormLabel>History (Trauma)</FormLabel>
                <FormControl><Textarea {...field} value={field.value || ""} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="mechanismOfInjuryAndLocalisation" render={({ field }) => (
              <FormItem>
                <FormLabel>Mechanism of Injury & Localisation</FormLabel>
                <FormControl><Textarea {...field} value={field.value || ""} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="signsAndSymptomsTrauma" render={({ field }) => (
              <FormItem>
                <FormLabel>Signs & Symptoms (Trauma)</FormLabel>
                <FormControl><Textarea {...field} value={field.value || ""} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
          </div>
        </div>

        <div className="bg-card border rounded-lg p-6 space-y-4">
          <h2 className="text-xl font-semibold border-b pb-2 mb-4">Medical History</h2>
          <div className="grid grid-cols-1 gap-4">
            <FormField control={form.control} name="historyMedical" render={({ field }) => (
              <FormItem>
                <FormLabel>History (Medical)</FormLabel>
                <FormControl><Textarea {...field} value={field.value || ""} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="signsAndSymptomsMedical" render={({ field }) => (
              <FormItem>
                <FormLabel>Signs & Symptoms (Medical)</FormLabel>
                <FormControl><Textarea {...field} value={field.value || ""} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="riskFactors" render={({ field }) => (
              <FormItem>
                <FormLabel>Risk Factors</FormLabel>
                <FormControl><Textarea {...field} value={field.value || ""} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
          </div>
        </div>

        <div className="bg-card border rounded-lg p-6 space-y-4">
          <h2 className="text-xl font-semibold border-b pb-2 mb-4">Diagnosis & Findings</h2>
          <div className="grid grid-cols-1 gap-4">
            <FormField control={form.control} name="provisionalDiagnosis" render={({ field }) => (
              <FormItem>
                <FormLabel>Provisional Diagnosis</FormLabel>
                <FormControl><Textarea {...field} value={field.value || ""} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="emergencyReport" render={({ field }) => (
              <FormItem>
                <FormLabel>Emergency Report</FormLabel>
                <FormControl><Textarea {...field} value={field.value || ""} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
          </div>
        </div>

        <div className="bg-card border rounded-lg p-6 space-y-4">
          <h2 className="text-xl font-semibold border-b pb-2 mb-4">Radiology & AI</h2>
          <div className="grid grid-cols-1 gap-4">
            <FormField control={form.control} name="radiologyImageFilePathOrLink" render={({ field }) => (
              <FormItem>
                <FormLabel>Radiology Image / Link</FormLabel>
                <FormControl><Input {...field} value={field.value || ""} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="aiPredictionOutput" render={({ field }) => (
              <FormItem>
                <FormLabel>AI Prediction Output</FormLabel>
                <FormControl><Textarea {...field} value={field.value || ""} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
          </div>
        </div>

        <div className="bg-card border rounded-lg p-6 space-y-4">
          <h2 className="text-xl font-semibold border-b pb-2 mb-4">Final Diagnosis</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField control={form.control} name="finalConfirmedDiagnosis" render={({ field }) => (
              <FormItem>
                <FormLabel>Final Confirmed Diagnosis</FormLabel>
                <FormControl><Textarea {...field} value={field.value || ""} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="finalConfirmedDiagnosisAr" render={({ field }) => (
              <FormItem>
                <FormLabel>Final Confirmed Diagnosis (د عزمي)</FormLabel>
                <FormControl><Textarea {...field} value={field.value || ""} dir="rtl" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="notes" render={({ field }) => (
              <FormItem className="md:col-span-2">
                <FormLabel>Additional Notes</FormLabel>
                <FormControl><Textarea {...field} value={field.value || ""} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
          </div>
        </div>

        <div className="flex justify-end gap-4">
          <Button type="button" variant="outline" onClick={() => setLocation("/patients")}>Cancel</Button>
          <Button type="submit" disabled={createPatient.isPending || updatePatient.isPending}>
            {isEdit ? "Update Record" : "Save Record"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
