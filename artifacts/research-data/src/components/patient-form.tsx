import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useState } from "react";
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
import { useUpload } from "@workspace/object-storage-web";
import { Upload, X, ImageIcon, Loader2, Clipboard } from "lucide-react";

const todayISO = () => new Date().toISOString().split("T")[0];

const patientSchema = z.object({
  collectionName: z.string().nullable().optional(),
  collectionDate: z.string().nullable().optional(),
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

function sanitizeFilename(name: string): string {
  return name.trim().replace(/[^a-zA-Z0-9_\-\.]/g, "_").replace(/_+/g, "_");
}

function RadiologyUploader({
  value,
  onChange,
  patientId,
  patientName,
}: {
  value: string | null | undefined;
  onChange: (val: string) => void;
  patientId?: string;
  patientName?: string;
}) {
  const { toast } = useToast();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isPasteFocused, setIsPasteFocused] = useState(false);

  const { uploadFile, isUploading } = useUpload({
    onSuccess: (response) => {
      onChange(response.objectPath);
      toast({ title: "Image uploaded", description: "Radiology image saved to storage." });
    },
    onError: (err) => {
      toast({ title: "Upload failed", description: err.message, variant: "destructive" });
    },
  });

  const processFile = async (file: File) => {
    const localUrl = URL.createObjectURL(file);
    setPreviewUrl(localUrl);
    const rawExt = file.type ? file.type.split("/").pop() : "png";
    const ext = rawExt === "jpeg" ? "jpg" : (rawExt || "png");
    const id = sanitizeFilename(patientId || "unknown");
    const name = sanitizeFilename(patientName || "patient");
    const renamedFile = new File([file], `${id}_${name}.${ext}`, { type: file.type });
    await uploadFile(renamedFile);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processFile(file);
  };

  const handlePaste = async (e: React.ClipboardEvent) => {
    const items = Array.from(e.clipboardData.items);
    const imageItem = items.find((item) => item.type.startsWith("image/"));
    if (!imageItem) return;
    e.preventDefault();
    const file = imageItem.getAsFile();
    if (!file) return;
    await processFile(file);
  };

  const isStoredPath = value?.startsWith("/objects/");
  const displayImageSrc = previewUrl || (isStoredPath ? `/api/storage${value}` : null);
  const isExternalLink = value && !isStoredPath && (value.startsWith("http://") || value.startsWith("https://"));

  const handleClear = () => {
    onChange("");
    setPreviewUrl(null);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <label
          className={`flex items-center gap-2 px-4 py-2 rounded-md border text-sm font-medium cursor-pointer transition-colors
            ${isUploading
              ? "opacity-60 cursor-not-allowed bg-muted"
              : "bg-background hover:bg-muted border-input"
            }`}
        >
          {isUploading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Upload className="w-4 h-4" />
          )}
          {isUploading ? "Uploading..." : "Upload Image File"}
          <input
            type="file"
            accept="image/*,.dcm,.dicom"
            className="sr-only"
            disabled={isUploading}
            onChange={handleFileChange}
            data-testid="input-radiology-file"
          />
        </label>

        <div
          tabIndex={0}
          onPaste={handlePaste}
          onFocus={() => setIsPasteFocused(true)}
          onBlur={() => setIsPasteFocused(false)}
          data-testid="paste-zone"
          className={`flex items-center gap-2 px-4 py-2 rounded-md border text-sm font-medium cursor-pointer select-none outline-none transition-all
            ${isUploading
              ? "opacity-60 cursor-not-allowed bg-muted border-input"
              : isPasteFocused
                ? "border-primary bg-primary/5 text-primary ring-2 ring-primary/20"
                : "border-dashed border-input bg-background hover:border-primary hover:bg-primary/5 hover:text-primary text-muted-foreground"
            }`}
          title="Click here then press Ctrl+V / Cmd+V to paste a screenshot"
        >
          <Clipboard className="w-4 h-4" />
          {isPasteFocused ? "Ready — press Ctrl+V / Cmd+V" : "Paste Screenshot"}
        </div>

        {value && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleClear}
            className="text-muted-foreground hover:text-destructive"
            data-testid="button-clear-radiology"
          >
            <X className="w-4 h-4 mr-1" /> Clear
          </Button>
        )}
      </div>

      {displayImageSrc && (
        <div className="relative border rounded-lg overflow-hidden bg-muted/30 max-w-sm">
          <img
            src={displayImageSrc}
            alt="Radiology image"
            className="w-full max-h-64 object-contain"
            data-testid="img-radiology-preview"
          />
          {isStoredPath && !previewUrl && (
            <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-xs px-2 py-1 flex items-center gap-1">
              <ImageIcon className="w-3 h-3" />
              Stored in database
            </div>
          )}
        </div>
      )}

      {isExternalLink && !displayImageSrc && (
        <div className="text-xs text-muted-foreground flex items-center gap-1 border rounded px-3 py-2 bg-muted/30">
          <ImageIcon className="w-3 h-3" />
          External link saved: <span className="text-primary truncate max-w-xs">{value}</span>
        </div>
      )}

      <div className="relative">
        <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
          <span className="text-xs text-muted-foreground">or paste URL</span>
        </div>
        <Input
          className="pl-24 text-sm"
          placeholder="https://..."
          value={isStoredPath ? "" : (value || "")}
          onChange={(e) => {
            setPreviewUrl(null);
            onChange(e.target.value);
          }}
          data-testid="input-radiology-url"
        />
      </div>
    </div>
  );
}

export function PatientForm({ initialData, isEdit }: PatientFormProps) {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const createPatient = useCreatePatient();
  const updatePatient = useUpdatePatient();

  const defaultValues: Partial<PatientFormValues> = {
    collectionName: initialData?.collectionName || "",
    collectionDate: initialData?.collectionDate || todayISO(),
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

  const watchedPatientId = form.watch("patientId");
  const watchedPatientName = form.watch("patientName");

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

        <div className="bg-teal-50 border border-teal-200 rounded-lg p-6 space-y-4">
          <h2 className="text-xl font-semibold border-b border-teal-200 pb-2 mb-4 text-teal-800">Collection Info</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField control={form.control} name="collectionName" render={({ field }) => (
              <FormItem>
                <FormLabel>Collection Name</FormLabel>
                <FormControl><Input {...field} value={field.value || ""} placeholder="e.g. Trauma Study 2026" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="collectionDate" render={({ field }) => (
              <FormItem>
                <FormLabel>Date of Collection</FormLabel>
                <FormControl><Input type="date" {...field} value={field.value || ""} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
          </div>
        </div>

        <div className="bg-card border rounded-lg p-6 space-y-4">
          <h2 className="text-xl font-semibold border-b pb-2 mb-4">Patient Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <FormField control={form.control} name="patientId" render={({ field }) => (
              <FormItem>
                <FormLabel>Patient ID</FormLabel>
                <FormControl><Input {...field} value={field.value || ""} data-testid="input-patient-id" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="patientName" render={({ field }) => (
              <FormItem>
                <FormLabel>Patient Name</FormLabel>
                <FormControl><Input {...field} value={field.value || ""} data-testid="input-patient-name" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="age" render={({ field }) => (
              <FormItem>
                <FormLabel>Age</FormLabel>
                <FormControl><Input type="number" {...field} value={field.value || ""} onChange={e => field.onChange(e.target.value ? Number(e.target.value) : null)} data-testid="input-age" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="sex" render={({ field }) => (
              <FormItem>
                <FormLabel>Sex</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value || undefined}>
                  <FormControl>
                    <SelectTrigger data-testid="select-sex"><SelectValue placeholder="Select sex" /></SelectTrigger>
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
                <FormControl><Input type="date" {...field} value={field.value || ""} data-testid="input-date-of-visit" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="vitalSigns" render={({ field }) => (
              <FormItem>
                <FormLabel>Vital Signs</FormLabel>
                <FormControl><Textarea {...field} value={field.value || ""} data-testid="textarea-vital-signs" /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="chiefComplaint" render={({ field }) => (
              <FormItem className="md:col-span-2">
                <FormLabel>Chief Complaint</FormLabel>
                <FormControl><Textarea {...field} value={field.value || ""} data-testid="textarea-chief-complaint" /></FormControl>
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
                <FormLabel>Radiology Image</FormLabel>
                <FormControl>
                  <RadiologyUploader
                    value={field.value}
                    onChange={field.onChange}
                    patientId={watchedPatientId}
                    patientName={watchedPatientName}
                  />
                </FormControl>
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
          <Button type="button" variant="outline" onClick={() => setLocation("/patients")} data-testid="button-cancel">Cancel</Button>
          <Button type="submit" disabled={createPatient.isPending || updatePatient.isPending} data-testid="button-submit">
            {isEdit ? "Update Record" : "Save Record"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
