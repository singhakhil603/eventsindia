import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Calendar,
  MapPin,
  Ticket,
  Image,
  ChevronLeft,
  ChevronRight,
  Check,
  Upload,
  Globe,
  Building,
  Repeat,
  IndianRupee,
  Loader2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { categories } from "@/lib/categories";
import { useToast } from "@/hooks/use-toast";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type EventType = Database["public"]["Enums"]["event_type"];
type LocationType = Database["public"]["Enums"]["location_type"];
type EventStatus = Database["public"]["Enums"]["event_status"];
type TicketType = Database["public"]["Enums"]["ticket_type"];

const steps = [
  { id: 1, title: "Basic Info", icon: Calendar },
  { id: 2, title: "Date & Location", icon: MapPin },
  { id: 3, title: "Tickets", icon: Ticket },
  { id: 4, title: "Media", icon: Image },
];

interface FormErrors {
  title?: string;
  description?: string;
  category?: string;
  location?: string;
  startDate?: string;
  startTime?: string;
  ticketPrice?: string;
  hostId?: string;
}

interface HostOption {
  id: string; // hosts.id
  profile_id: string;
  profiles: {
    name: string | null;
    email: string | null;
  } | null;
}

export default function AdminCreateEvent() {
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [publishImmediately, setPublishImmediately] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string>("");
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [hosts, setHosts] = useState<HostOption[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { isAdminAuthenticated, adminRole, hostId: adminHostId } = useAdminAuth();
  const navigate = useNavigate();

  // Form state
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "",
    eventType: "single" as EventType,
    locationType: "physical" as LocationType,
    location: "",
    meetingLink: "",
    startDate: "",
    startTime: "",
    endDate: "",
    endTime: "",
    ticketType: "free" as TicketType,
    ticketPrice: "",
    ticketQuantity: "",
    hostId: "",
  });

  useEffect(() => {
    if (!isAdminAuthenticated) {
      navigate("/admin");
      return;
    }

    // If host, set hostId automatically
    if (adminRole === "host" && adminHostId) {
      // For hosts, adminHostId is the profile.id. We need the hosts.id (host_ref)
      const fetchHostInfo = async () => {
        const { data } = await supabase
          .from("hosts")
          .select("id")
          .eq("profile_id", adminHostId)
          .maybeSingle();

        if (data) {
          setFormData(prev => ({ ...prev, hostId: data.id }));
        } else {
          // Fallback if no host entry found yet
          setFormData(prev => ({ ...prev, hostId: adminHostId }));
        }
      };
      fetchHostInfo();
    } else {
      // Fetch hosts for admin to select
      fetchHosts();
    }
  }, [isAdminAuthenticated, navigate, adminRole, adminHostId]);

  const fetchHosts = async () => {
    // Fetch hosts with joined profile data from hosts table
    const { data: hostsData } = await supabase
      .from("hosts")
      .select(`
        id, profile_id,
        profiles (name, email)
      `)
      .eq("status", "active");

    setHosts((hostsData as any) || []);
  };

  const updateFormData = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        toast({
          title: "Invalid file type",
          description: "Please select an image file (JPG, PNG, etc.)",
          variant: "destructive",
        });
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please select an image smaller than 5MB",
          variant: "destructive",
        });
        return;
      }

      setBannerFile(file);
      const previewUrl = URL.createObjectURL(file);
      setBannerPreview(previewUrl);
    }
  };

  const removeBanner = () => {
    setBannerFile(null);
    if (bannerPreview) {
      URL.revokeObjectURL(bannerPreview);
    }
    setBannerPreview("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const uploadBanner = async (): Promise<string | null> => {
    if (!bannerFile) return null;

    setIsUploadingBanner(true);
    try {
      // Get admin JWT from sessionStorage
      const adminToken = sessionStorage.getItem("adminToken");
      if (!adminToken) {
        throw new Error("Not authenticated");
      }

      const formData = new FormData();
      formData.append("file", bannerFile);

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/upload-banner`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${adminToken}`,
          },
          body: formData,
        }
      );

      const result = await response.json();
      if (!result.success) {
        throw new Error(result.error);
      }

      return result.url;
    } catch (error: any) {
      console.error("Error uploading banner:", error);
      toast({
        title: "Upload Failed",
        description: "Failed to upload banner image.",
        variant: "destructive",
      });
      return null;
    } finally {
      setIsUploadingBanner(false);
    }
  };

  const validateStep = (step: number): boolean => {
    const newErrors: FormErrors = {};

    if (step === 1) {
      if (!formData.title.trim()) {
        newErrors.title = "Event title is required";
      } else if (formData.title.trim().length < 3) {
        newErrors.title = "Title must be at least 3 characters";
      }
      if (!formData.description.trim()) {
        newErrors.description = "Description is required";
      } else if (formData.description.trim().length < 10) {
        newErrors.description = "Description must be at least 10 characters";
      }
      if (!formData.category) {
        newErrors.category = "Please select a category";
      }
      if (adminRole === "admin" && !formData.hostId) {
        newErrors.hostId = "Please select a host";
      }
    }

    if (step === 2) {
      if ((formData.locationType === "physical" || formData.locationType === "hybrid") && !formData.location.trim()) {
        newErrors.location = "Venue address is required for in-person events";
      }
      if (!formData.startDate) {
        newErrors.startDate = "Start date is required";
      }
      if (!formData.startTime) {
        newErrors.startTime = "Start time is required";
      }
    }

    if (step === 3) {
      if (formData.ticketType === "paid") {
        const price = parseFloat(formData.ticketPrice);
        if (!formData.ticketPrice || isNaN(price) || price <= 0) {
          newErrors.ticketPrice = "Please enter a valid ticket price";
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const nextStep = () => {
    if (validateStep(currentStep)) {
      if (currentStep < steps.length) {
        setCurrentStep(currentStep + 1);
      }
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async () => {
    if (!validateStep(currentStep)) return;

    const hostIdToUse = adminRole === "host" ? adminHostId : formData.hostId;
    if (!hostIdToUse) {
      toast({
        title: "Error",
        description: "No host selected.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const bannerUrl = await uploadBanner();
      const startDateTime = new Date(`${formData.startDate}T${formData.startTime}`).toISOString();
      const endDateTime = formData.endDate && formData.endTime
        ? new Date(`${formData.endDate}T${formData.endTime}`).toISOString()
        : null;

      // Get admin JWT from sessionStorage
      const adminToken = sessionStorage.getItem("adminToken");
      if (!adminToken) {
        throw new Error("Not authenticated");
      }

      const ticketPrice = formData.ticketType === "paid" ? parseFloat(formData.ticketPrice) : 0;
      const ticketQuantity = formData.ticketQuantity ? parseInt(formData.ticketQuantity) : null;

      // Use edge function to create event (bypasses RLS with service role)
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-event`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${adminToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            event: {
              title: formData.title.trim(),
              description: formData.description.trim(),
              category: formData.category,
              event_type: formData.eventType,
              location_type: formData.locationType,
              location: formData.location.trim() || null,
              meeting_link: formData.meetingLink.trim() || null,
              start_date: startDateTime,
              end_date: endDateTime,
              host_ref: hostIdToUse,
              status: publishImmediately ? "published" : "draft",
              banner_url: bannerUrl,
            },
            ticket: {
              name: formData.ticketType === "free" ? "Free Admission" : "General Admission",
              ticket_type: formData.ticketType,
              price: ticketPrice,
              quantity: ticketQuantity,
              description: formData.ticketType === "free"
                ? "Free entry to the event"
                : `Paid ticket - ₹${ticketPrice}`,
            },
          }),
        }
      );

      const result = await response.json();
      if (!result.success) {
        throw new Error(result.error);
      }

      toast({
        title: "Event Created!",
        description: publishImmediately
          ? "Your event has been published successfully."
          : "Your event has been saved as a draft.",
      });

      navigate("/admin/dashboard");
    } catch (error: any) {
      console.error("Error creating event:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to create event. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isAdminAuthenticated) return null;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <Button variant="ghost" size="sm" asChild>
            <Link to="/admin/dashboard">
              <ChevronLeft className="mr-1 h-4 w-4" />
              Back to Dashboard
            </Link>
          </Button>
        </div>
      </header>

      <main className="container mx-auto max-w-4xl px-4 py-8">
        <div className="mb-8">
          <h1 className="font-serif text-3xl font-bold text-foreground">Create a New Event</h1>
          <p className="mt-2 text-muted-foreground">
            Fill in the details to create an event
          </p>
        </div>

        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className="flex flex-col items-center">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-colors ${currentStep >= step.id
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground"
                      }`}
                  >
                    {currentStep > step.id ? (
                      <Check className="h-5 w-5" />
                    ) : (
                      <step.icon className="h-5 w-5" />
                    )}
                  </div>
                  <span
                    className={`mt-2 text-xs font-medium ${currentStep >= step.id ? "text-foreground" : "text-muted-foreground"
                      }`}
                  >
                    {step.title}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={`mx-4 h-0.5 w-16 md:w-24 ${currentStep > step.id ? "bg-primary" : "bg-border"
                      }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Step Content */}
        <Card>
          <CardContent className="p-6">
            {/* Step 1: Basic Info */}
            {currentStep === 1 && (
              <div className="space-y-6">
                {adminRole === "admin" && (
                  <div className="space-y-2">
                    <Label htmlFor="hostId">Event Host *</Label>
                    <Select
                      value={formData.hostId}
                      onValueChange={(value) => updateFormData("hostId", value)}
                    >
                      <SelectTrigger className={errors.hostId ? "border-destructive" : ""}>
                        <SelectValue placeholder="Select a host" />
                      </SelectTrigger>
                      <SelectContent>
                        {hosts.map((host) => (
                          <SelectItem key={host.id} value={host.id}>
                            {(host as any).profiles?.name || (host as any).profiles?.email || "Unknown Host"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.hostId && (
                      <p className="text-sm text-destructive">{errors.hostId}</p>
                    )}
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="title">Event Title *</Label>
                  <Input
                    id="title"
                    placeholder="Give your event a catchy title"
                    value={formData.title}
                    onChange={(e) => updateFormData("title", e.target.value)}
                    className={errors.title ? "border-destructive" : ""}
                  />
                  {errors.title && (
                    <p className="text-sm text-destructive">{errors.title}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description *</Label>
                  <Textarea
                    id="description"
                    placeholder="Tell attendees what your event is about..."
                    rows={5}
                    value={formData.description}
                    onChange={(e) => updateFormData("description", e.target.value)}
                    className={errors.description ? "border-destructive" : ""}
                  />
                  {errors.description && (
                    <p className="text-sm text-destructive">{errors.description}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">Category *</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) => updateFormData("category", value)}
                  >
                    <SelectTrigger className={errors.category ? "border-destructive" : ""}>
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat.slug} value={cat.slug}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.category && (
                    <p className="text-sm text-destructive">{errors.category}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Event Type</Label>
                  <RadioGroup
                    value={formData.eventType}
                    onValueChange={(value) => updateFormData("eventType", value)}
                    className="grid grid-cols-3 gap-4"
                  >
                    <Label
                      htmlFor="single"
                      className={`flex cursor-pointer flex-col items-center gap-2 rounded-lg border p-4 transition-colors ${formData.eventType === "single"
                        ? "border-primary bg-primary/5"
                        : "border-border"
                        }`}
                    >
                      <RadioGroupItem value="single" id="single" className="sr-only" />
                      <Calendar className="h-6 w-6 text-primary" />
                      <span className="text-sm font-medium">Single Event</span>
                    </Label>
                    {/* Recurring and Subscription disabled for now */}
                    {/* <Label
                      htmlFor="recurring"
                      className={`flex cursor-pointer flex-col items-center gap-2 rounded-lg border p-4 transition-colors ${
                        formData.eventType === "recurring"
                          ? "border-primary bg-primary/5"
                          : "border-border"
                      }`}
                    >
                      <RadioGroupItem value="recurring" id="recurring" className="sr-only" />
                      <Repeat className="h-6 w-6 text-primary" />
                      <span className="text-sm font-medium">Recurring</span>
                    </Label>
                    <Label
                      htmlFor="subscription"
                      className={`flex cursor-pointer flex-col items-center gap-2 rounded-lg border p-4 transition-colors ${
                        formData.eventType === "subscription"
                          ? "border-primary bg-primary/5"
                          : "border-border"
                      }`}
                    >
                      <RadioGroupItem value="subscription" id="subscription" className="sr-only" />
                      <IndianRupee className="h-6 w-6 text-primary" />
                      <span className="text-sm font-medium">Subscription</span>
                    </Label> */}
                  </RadioGroup>
                </div>
              </div>
            )}

            {/* Step 2: Date & Location */}
            {currentStep === 2 && (
              <div className="space-y-6">
                <div className="space-y-2">
                  <Label>Location Type</Label>
                  <RadioGroup
                    value={formData.locationType}
                    onValueChange={(value) => updateFormData("locationType", value)}
                    className="grid grid-cols-3 gap-4"
                  >
                    <Label
                      htmlFor="physical"
                      className={`flex cursor-pointer flex-col items-center gap-2 rounded-lg border p-4 transition-colors ${formData.locationType === "physical"
                        ? "border-primary bg-primary/5"
                        : "border-border"
                        }`}
                    >
                      <RadioGroupItem value="physical" id="physical" className="sr-only" />
                      <Building className="h-6 w-6 text-primary" />
                      <span className="text-sm font-medium">In-Person</span>
                    </Label>
                    <Label
                      htmlFor="virtual"
                      className={`flex cursor-pointer flex-col items-center gap-2 rounded-lg border p-4 transition-colors ${formData.locationType === "virtual"
                        ? "border-primary bg-primary/5"
                        : "border-border"
                        }`}
                    >
                      <RadioGroupItem value="virtual" id="virtual" className="sr-only" />
                      <Globe className="h-6 w-6 text-primary" />
                      <span className="text-sm font-medium">Online</span>
                    </Label>
                    <Label
                      htmlFor="hybrid"
                      className={`flex cursor-pointer flex-col items-center gap-2 rounded-lg border p-4 transition-colors ${formData.locationType === "hybrid"
                        ? "border-primary bg-primary/5"
                        : "border-border"
                        }`}
                    >
                      <RadioGroupItem value="hybrid" id="hybrid" className="sr-only" />
                      <MapPin className="h-6 w-6 text-primary" />
                      <span className="text-sm font-medium">Hybrid</span>
                    </Label>
                  </RadioGroup>
                </div>

                {(formData.locationType === "physical" || formData.locationType === "hybrid") && (
                  <div className="space-y-2">
                    <Label htmlFor="location">Venue Address *</Label>
                    <Input
                      id="location"
                      placeholder="Enter the venue address"
                      value={formData.location}
                      onChange={(e) => updateFormData("location", e.target.value)}
                      className={errors.location ? "border-destructive" : ""}
                    />
                    {errors.location && (
                      <p className="text-sm text-destructive">{errors.location}</p>
                    )}
                  </div>
                )}

                {(formData.locationType === "virtual" || formData.locationType === "hybrid") && (
                  <div className="space-y-2">
                    <Label htmlFor="meetingLink">Meeting Link</Label>
                    <Input
                      id="meetingLink"
                      placeholder="Enter the meeting link (Zoom, Google Meet, etc.)"
                      value={formData.meetingLink}
                      onChange={(e) => updateFormData("meetingLink", e.target.value)}
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="startDate">Start Date *</Label>
                    <Input
                      id="startDate"
                      type="date"
                      value={formData.startDate}
                      onChange={(e) => updateFormData("startDate", e.target.value)}
                      className={errors.startDate ? "border-destructive" : ""}
                    />
                    {errors.startDate && (
                      <p className="text-sm text-destructive">{errors.startDate}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="startTime">Start Time *</Label>
                    <Input
                      id="startTime"
                      type="time"
                      value={formData.startTime}
                      onChange={(e) => updateFormData("startTime", e.target.value)}
                      className={errors.startTime ? "border-destructive" : ""}
                    />
                    {errors.startTime && (
                      <p className="text-sm text-destructive">{errors.startTime}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="endDate">End Date (Optional)</Label>
                    <Input
                      id="endDate"
                      type="date"
                      value={formData.endDate}
                      onChange={(e) => updateFormData("endDate", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="endTime">End Time (Optional)</Label>
                    <Input
                      id="endTime"
                      type="time"
                      value={formData.endTime}
                      onChange={(e) => updateFormData("endTime", e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Tickets */}
            {currentStep === 3 && (
              <div className="space-y-6">
                <div className="space-y-2">
                  <Label>Ticket Type</Label>
                  <RadioGroup
                    value={formData.ticketType}
                    onValueChange={(value) => updateFormData("ticketType", value)}
                    className="grid grid-cols-2 gap-4"
                  >
                    <Label
                      htmlFor="free"
                      className={`flex cursor-pointer flex-col items-center gap-2 rounded-lg border p-6 transition-colors ${formData.ticketType === "free"
                        ? "border-primary bg-primary/5"
                        : "border-border"
                        }`}
                    >
                      <RadioGroupItem value="free" id="free" className="sr-only" />
                      <Ticket className="h-8 w-8 text-primary" />
                      <span className="text-lg font-medium">Free Event</span>
                      <span className="text-sm text-muted-foreground">No charge for attendees</span>
                    </Label>
                    <Label
                      htmlFor="paid"
                      className={`flex cursor-pointer flex-col items-center gap-2 rounded-lg border p-6 transition-colors ${formData.ticketType === "paid"
                        ? "border-primary bg-primary/5"
                        : "border-border"
                        }`}
                    >
                      <RadioGroupItem value="paid" id="paid" className="sr-only" />
                      <IndianRupee className="h-8 w-8 text-primary" />
                      <span className="text-lg font-medium">Paid Event</span>
                      <span className="text-sm text-muted-foreground">Charge for tickets</span>
                    </Label>
                  </RadioGroup>
                </div>

                {formData.ticketType === "paid" && (
                  <div className="space-y-2">
                    <Label htmlFor="ticketPrice">Ticket Price (₹) *</Label>
                    <div className="relative">
                      <IndianRupee className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="ticketPrice"
                        type="number"
                        placeholder="0"
                        value={formData.ticketPrice}
                        onChange={(e) => updateFormData("ticketPrice", e.target.value)}
                        className={`pl-10 ${errors.ticketPrice ? "border-destructive" : ""}`}
                      />
                    </div>
                    {errors.ticketPrice && (
                      <p className="text-sm text-destructive">{errors.ticketPrice}</p>
                    )}
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="ticketQuantity">Ticket Quantity (Optional)</Label>
                  <Input
                    id="ticketQuantity"
                    type="number"
                    placeholder="Leave empty for unlimited"
                    value={formData.ticketQuantity}
                    onChange={(e) => updateFormData("ticketQuantity", e.target.value)}
                  />
                  <p className="text-sm text-muted-foreground">
                    Leave empty for unlimited tickets
                  </p>
                </div>
              </div>
            )}

            {/* Step 4: Media */}
            {currentStep === 4 && (
              <div className="space-y-6">
                <div className="space-y-2">
                  <Label>Event Banner</Label>
                  <p className="text-sm text-muted-foreground">
                    Upload a banner image for your event (recommended: 1920x1080)
                  </p>

                  {bannerPreview ? (
                    <div className="relative">
                      <img
                        src={bannerPreview}
                        alt="Banner preview"
                        className="h-48 w-full rounded-lg object-cover"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute right-2 top-2"
                        onClick={removeBanner}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <div
                      className="flex h-48 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-border bg-muted/50 transition-colors hover:border-primary hover:bg-muted"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload className="mb-2 h-10 w-10 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">
                        Click to upload or drag and drop
                      </p>
                      <p className="text-xs text-muted-foreground">
                        PNG, JPG up to 5MB
                      </p>
                    </div>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileSelect}
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="publish"
                    checked={publishImmediately}
                    onCheckedChange={(checked) => setPublishImmediately(checked === true)}
                  />
                  <Label htmlFor="publish" className="cursor-pointer">
                    Publish event immediately
                  </Label>
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="mt-8 flex justify-between">
              <Button
                variant="outline"
                onClick={prevStep}
                disabled={currentStep === 1}
              >
                <ChevronLeft className="mr-2 h-4 w-4" />
                Previous
              </Button>

              {currentStep < steps.length ? (
                <Button onClick={nextStep}>
                  Next
                  <ChevronRight className="ml-2 h-4 w-4" />
                </Button>
              ) : (
                <Button onClick={handleSubmit} disabled={isSubmitting || isUploadingBanner}>
                  {isSubmitting || isUploadingBanner ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {isUploadingBanner ? "Uploading..." : "Creating..."}
                    </>
                  ) : (
                    <>
                      <Check className="mr-2 h-4 w-4" />
                      Create Event
                    </>
                  )}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
