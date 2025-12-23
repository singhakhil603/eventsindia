import { useState, useRef } from "react";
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
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import Layout from "@/components/layout/Layout";
import { categories } from "@/lib/categories";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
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
}

const CreateEvent = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [publishImmediately, setPublishImmediately] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string>("");
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { user } = useAuth();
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
  });

  const updateFormData = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith("image/")) {
        toast({
          title: "Invalid file type",
          description: "Please select an image file (JPG, PNG, etc.)",
          variant: "destructive",
        });
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please select an image smaller than 5MB",
          variant: "destructive",
        });
        return;
      }

      setBannerFile(file);
      // Create preview URL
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
    if (!bannerFile || !user) return null;

    setIsUploadingBanner(true);
    try {
      const fileExt = bannerFile.name.split(".").pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("event-banners")
        .upload(fileName, bannerFile);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("event-banners")
        .getPublicUrl(fileName);

      return publicUrl;
    } catch (error: any) {
      console.error("Error uploading banner:", error);
      toast({
        title: "Upload Failed",
        description: "Failed to upload banner image. Event will be created without a banner.",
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

    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to create an event.",
        variant: "destructive",
      });
      navigate("/auth/login");
      return;
    }

    setIsSubmitting(true);

    try {
      // Get the user's profile ID
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (profileError) {
        console.error("Profile fetch error:", profileError);
        throw new Error("Error fetching your profile. Please try again.");
      }

      if (!profile) {
        // Profile doesn't exist, create it
        const { data: newProfile, error: createError } = await supabase
          .from("profiles")
          .insert({
            user_id: user.id,
            email: user.email,
            name: user.user_metadata?.name || user.email?.split("@")[0] || "User",
          })
          .select("id")
          .single();

        if (createError || !newProfile) {
          console.error("Profile creation error:", createError);
          throw new Error("Could not create your profile. Please try logging in again.");
        }

        Object.assign(profile || {}, newProfile);
      }

      const profileId = profile?.id || (profile as any)?.id;

      // Upload banner if selected
      const bannerUrl = await uploadBanner();

      // Combine date and time
      const startDateTime = new Date(`${formData.startDate}T${formData.startTime}`).toISOString();
      const endDateTime = formData.endDate && formData.endTime 
        ? new Date(`${formData.endDate}T${formData.endTime}`).toISOString() 
        : null;

      // Create the event
      const { data: event, error: eventError } = await supabase
        .from("events")
        .insert({
          title: formData.title.trim(),
          description: formData.description.trim(),
          category: formData.category,
          event_type: formData.eventType,
          location_type: formData.locationType,
          location: formData.location.trim() || null,
          meeting_link: formData.meetingLink.trim() || null,
          start_date: startDateTime,
          end_date: endDateTime,
          host_id: profileId,
          status: publishImmediately ? "published" as EventStatus : "draft" as EventStatus,
          banner_url: bannerUrl,
        })
        .select()
        .single();

      if (eventError) throw eventError;

      // Create the ticket
      const ticketPrice = formData.ticketType === "paid" ? parseFloat(formData.ticketPrice) : 0;
      const ticketQuantity = formData.ticketQuantity ? parseInt(formData.ticketQuantity) : null;

      const { error: ticketError } = await supabase
        .from("tickets")
        .insert({
          event_id: event.id,
          name: formData.ticketType === "free" ? "Free Admission" : "General Admission",
          ticket_type: formData.ticketType,
          price: ticketPrice,
          quantity: ticketQuantity,
          description: formData.ticketType === "free" 
            ? "Free entry to the event" 
            : `Paid ticket - ₹${ticketPrice}`,
        });

      if (ticketError) throw ticketError;

      toast({
        title: "Event Created!",
        description: publishImmediately 
          ? "Your event has been published successfully." 
          : "Your event has been saved as a draft.",
      });

      navigate(`/events/${event.id}`);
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

  return (
    <Layout>
      <div className="container max-w-4xl py-8">
        <Button variant="ghost" size="sm" asChild className="mb-6">
          <Link to="/">
            <ChevronLeft className="mr-1 h-4 w-4" />
            Back to Home
          </Link>
        </Button>

        <div className="mb-8">
          <h1 className="font-serif text-3xl font-bold text-foreground">Create a New Event</h1>
          <p className="mt-2 text-muted-foreground">
            Fill in the details to publish your event
          </p>
        </div>

        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className="flex flex-col items-center">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-colors ${
                      currentStep >= step.id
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
                    className={`mt-2 text-xs font-medium ${
                      currentStep >= step.id ? "text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {step.title}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={`mx-4 h-0.5 w-16 md:w-24 ${
                      currentStep > step.id ? "bg-primary" : "bg-border"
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
                      className={`flex cursor-pointer flex-col items-center gap-2 rounded-lg border p-4 transition-colors ${
                        formData.eventType === "single"
                          ? "border-primary bg-primary/5"
                          : "border-border"
                      }`}
                    >
                      <RadioGroupItem value="single" id="single" className="sr-only" />
                      <Calendar className="h-6 w-6 text-primary" />
                      <span className="text-sm font-medium">Single Event</span>
                    </Label>
                    <Label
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
                      <Ticket className="h-6 w-6 text-primary" />
                      <span className="text-sm font-medium">Subscription</span>
                    </Label>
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
                      className={`flex cursor-pointer flex-col items-center gap-2 rounded-lg border p-4 transition-colors ${
                        formData.locationType === "physical"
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
                      className={`flex cursor-pointer flex-col items-center gap-2 rounded-lg border p-4 transition-colors ${
                        formData.locationType === "virtual"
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
                      className={`flex cursor-pointer flex-col items-center gap-2 rounded-lg border p-4 transition-colors ${
                        formData.locationType === "hybrid"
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
                      placeholder="https://zoom.us/j/..."
                      value={formData.meetingLink}
                      onChange={(e) => updateFormData("meetingLink", e.target.value)}
                    />
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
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

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="endDate">End Date</Label>
                    <Input
                      id="endDate"
                      type="date"
                      value={formData.endDate}
                      onChange={(e) => updateFormData("endDate", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="endTime">End Time</Label>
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
                      className={`flex cursor-pointer flex-col items-center gap-2 rounded-lg border p-6 transition-colors ${
                        formData.ticketType === "free"
                          ? "border-primary bg-primary/5"
                          : "border-border"
                      }`}
                    >
                      <RadioGroupItem value="free" id="free" className="sr-only" />
                      <Ticket className="h-8 w-8 text-primary" />
                      <span className="text-lg font-medium">Free Event</span>
                      <span className="text-sm text-muted-foreground">No payment required</span>
                    </Label>
                    <Label
                      htmlFor="paid"
                      className={`flex cursor-pointer flex-col items-center gap-2 rounded-lg border p-6 transition-colors ${
                        formData.ticketType === "paid"
                          ? "border-primary bg-primary/5"
                          : "border-border"
                      }`}
                    >
                      <RadioGroupItem value="paid" id="paid" className="sr-only" />
                      <IndianRupee className="h-8 w-8 text-primary" />
                      <span className="text-lg font-medium">Paid Event</span>
                      <span className="text-sm text-muted-foreground">Set your ticket price</span>
                    </Label>
                  </RadioGroup>
                </div>

                {formData.ticketType === "paid" && (
                  <div className="space-y-4 rounded-lg border border-border bg-card p-4">
                    <div className="space-y-2">
                      <Label htmlFor="ticketPrice">Ticket Price (₹) *</Label>
                      <div className="relative">
                        <IndianRupee className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          id="ticketPrice"
                          type="number"
                          placeholder="499"
                          value={formData.ticketPrice}
                          onChange={(e) => updateFormData("ticketPrice", e.target.value)}
                          className={`pl-10 ${errors.ticketPrice ? "border-destructive" : ""}`}
                        />
                      </div>
                      {errors.ticketPrice && (
                        <p className="text-sm text-destructive">{errors.ticketPrice}</p>
                      )}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="ticketQuantity">Number of Tickets Available</Label>
                  <Input
                    id="ticketQuantity"
                    type="number"
                    placeholder="Unlimited (leave empty)"
                    value={formData.ticketQuantity}
                    onChange={(e) => updateFormData("ticketQuantity", e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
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
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  
                  {bannerPreview ? (
                    <div className="relative rounded-lg overflow-hidden">
                      <img
                        src={bannerPreview}
                        alt="Banner preview"
                        className="w-full h-64 object-cover"
                      />
                      <Button
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2"
                        onClick={removeBanner}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <div 
                      onClick={() => fileInputRef.current?.click()}
                      className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-border bg-muted/20 p-12 transition-colors hover:border-primary cursor-pointer"
                    >
                      <Upload className="mb-4 h-12 w-12 text-muted-foreground" />
                      <p className="mb-2 text-sm font-medium text-foreground">
                        Drop your image here, or click to browse
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Recommended size: 1920x1080px (16:9) • Max 5MB
                      </p>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="mt-4"
                        onClick={(e) => {
                          e.stopPropagation();
                          fileInputRef.current?.click();
                        }}
                      >
                        Choose File
                      </Button>
                    </div>
                  )}
                </div>

                <Card className="bg-accent/30">
                  <CardHeader>
                    <CardTitle className="text-lg">Event Preview</CardTitle>
                    <CardDescription>
                      Review your event details before publishing
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Title:</span>
                      <span className="font-medium">{formData.title || "Not set"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Category:</span>
                      <span className="font-medium">{formData.category || "Not set"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Type:</span>
                      <span className="font-medium capitalize">{formData.eventType}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Location:</span>
                      <span className="font-medium capitalize">{formData.locationType}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Date:</span>
                      <span className="font-medium">
                        {formData.startDate && formData.startTime 
                          ? new Date(`${formData.startDate}T${formData.startTime}`).toLocaleString()
                          : "Not set"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Tickets:</span>
                      <span className="font-medium">
                        {formData.ticketType === "free"
                          ? "Free"
                          : `₹${formData.ticketPrice || 0}`}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Banner:</span>
                      <span className="font-medium">
                        {bannerFile ? bannerFile.name : "No banner"}
                      </span>
                    </div>
                  </CardContent>
                </Card>

                <div className="flex items-start gap-2">
                  <Checkbox 
                    id="publish" 
                    checked={publishImmediately}
                    onCheckedChange={(checked) => setPublishImmediately(checked as boolean)}
                  />
                  <label htmlFor="publish" className="text-sm text-muted-foreground cursor-pointer">
                    Publish immediately after creation
                  </label>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Navigation Buttons */}
        <div className="mt-6 flex justify-between">
          <Button
            variant="outline"
            onClick={prevStep}
            disabled={currentStep === 1 || isSubmitting}
          >
            <ChevronLeft className="mr-1 h-4 w-4" />
            Previous
          </Button>

          {currentStep < steps.length ? (
            <Button onClick={nextStep}>
              Next
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={handleSubmit} disabled={isSubmitting || isUploadingBanner}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                  {isUploadingBanner ? "Uploading..." : "Creating..."}
                </>
              ) : (
                <>
                  <Check className="mr-1 h-4 w-4" />
                  Create Event
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default CreateEvent;
