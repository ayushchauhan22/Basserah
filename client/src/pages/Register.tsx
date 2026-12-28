import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/contexts/AuthContext";
import { UserPlus, ArrowLeft, RefreshCw } from "lucide-react";


export default function Register() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { login, user } = useAuth();

  useEffect(() => {
    if (user) {
      setLocation("/");
    }
  }, [user, setLocation]);

  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [sessionId, setSessionId] = useState<string>('');

  // Whether the server can e-mail a code. If not, sign-up finishes directly and the email stays optional.
  const { data: options } = useQuery<{ emailCode: boolean }>({ queryKey: ["/api/auth/signup-options"] });
  const emailCode = options?.emailCode ?? false;

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    role: "tenant" as 'owner' | 'tenant',
  });

  const [code, setCode] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});

  const sendOTPMutation = useMutation({
    mutationFn: async (data: { name: string; email: string; phone: string; password: string; role: string }) => {
      // Use our custom OTP API
      const response = await apiRequest("POST", "/api/auth/send-otp", {
        name: data.name,
        email: data.email,
        phone: data.phone,
        password: data.password,
        role: data.role,
      });
      return await response.json();
    },
    onSuccess: (data: any) => {
      // The server skips the code step when it has no way to send codes
      if (data.token) {
        login(data.token, data.user);
        toast({ title: "Account created!", description: "Welcome to Baseraa." });
        setLocation("/");
        return;
      }
      setSessionId(data.sessionId);
      setStep('otp');
      window.scrollTo(0, 0);
      toast({
        title: "Code sent!",
        description: `Please check ${formData.email} for the verification code.`,
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Sign-up failed",
        description: error.message || "Something went wrong. Please try again.",
      });
    },
  });

  const verifyOTPMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/auth/verify-otp", { sessionId, code });
      return await response.json();
    },
    onSuccess: (data: any) => {
      login(data.token, data.user);
      toast({
        title: "Account created!",
        description: "Welcome to Baseraa. Your account has been verified.",
      });
      setLocation("/");
    },
    onError: (error: any) => {
      setCode("");
      toast({
        variant: "destructive",
        title: "Verification failed",
        description: error.message || "Invalid code. Please try again.",
      });
    },
  });

  const resendOTPMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/auth/resend-otp", { sessionId }),
    onSuccess: () => {
      toast({ title: "Code sent!", description: `New code sent to ${formData.email}.` });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Failed to send a new code",
        description: error.message || "Something went wrong. Please try again.",
      });
    },
  });

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name) {
      newErrors.name = "Name is required";
    }

    if (!formData.email && emailCode) {
      newErrors.email = "Email is required, we send your code there";
    } else if (formData.email && !/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    if (!formData.phone) {
      newErrors.phone = "Phone number is required";
    } else if (!/^\+?[1-9]\d{1,14}$/.test(formData.phone.replace(/\s+/g, ''))) {
      newErrors.phone = "Please enter a valid phone number";
    }

    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = "Please confirm your password";
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      sendOTPMutation.mutate({
        name: formData.name,
        email: formData.email || "",
        phone: formData.phone,
        password: formData.password,
        role: formData.role,
      });
    }
  };

  const handleOTPSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length === 6) {
      verifyOTPMutation.mutate();
    }
  };

  const handleBackToForm = () => {
    setStep('form');
    setSessionId('');
    setCode("");
  };

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background py-12 px-4 sm:px-6 lg:px-8">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="space-y-1 text-center">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <UserPlus className="w-8 h-8 text-primary" />
            </div>
          </div>
          <CardTitle className="text-2xl font-serif">
            {step === 'form' ? 'Create Account' : 'Verify Your Account'}
          </CardTitle>
          <CardDescription>
            {step === 'form'
              ? 'Join Baseraa and find your perfect home'
              : `Enter the code we sent to ${formData.email}. It works for 5 minutes.`
            }
          </CardDescription>
        </CardHeader>
        <CardContent>
          {step === 'form' ? (
            <form onSubmit={handleFormSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                type="text"
                placeholder="John Doe"
                value={formData.name}
                onChange={(e) => handleChange("name", e.target.value)}
                data-testid="input-name"
                className={errors.name ? "border-destructive" : ""}
              />
              {errors.name && (
                <p className="text-sm text-destructive" data-testid="error-name">
                  {errors.name}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">{emailCode ? "Email" : "Email (Optional)"}</Label>
              <Input
                id="email"
                type="email"
                placeholder="john@example.com"
                value={formData.email}
                onChange={(e) => handleChange("email", e.target.value)}
                data-testid="input-email"
                className={errors.email ? "border-destructive" : ""}
              />
              {errors.email && (
                <p className="text-sm text-destructive" data-testid="error-email">
                  {errors.email}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="+1234567890"
                value={formData.phone}
                onChange={(e) => handleChange("phone", e.target.value)}
                data-testid="input-phone"
                className={errors.phone ? "border-destructive" : ""}
              />
              {errors.phone && (
                <p className="text-sm text-destructive" data-testid="error-phone">
                  {errors.phone}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="At least 6 characters"
                value={formData.password}
                onChange={(e) => handleChange("password", e.target.value)}
                data-testid="input-password"
                className={errors.password ? "border-destructive" : ""}
              />
              {errors.password && (
                <p className="text-sm text-destructive" data-testid="error-password">
                  {errors.password}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm Password</Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="Re-enter your password"
                value={formData.confirmPassword}
                onChange={(e) => handleChange("confirmPassword", e.target.value)}
                data-testid="input-confirm-password"
                className={errors.confirmPassword ? "border-destructive" : ""}
              />
              {errors.confirmPassword && (
                <p className="text-sm text-destructive" data-testid="error-confirm-password">
                  {errors.confirmPassword}
                </p>
              )}
            </div>

            <div className="space-y-3">
              <Label>I am a:</Label>
              <RadioGroup
                value={formData.role}
                onValueChange={(value: 'owner' | 'tenant') => setFormData(prev => ({ ...prev, role: value }))}
                className="flex gap-6"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="tenant" id="tenant" />
                  <Label htmlFor="tenant">Tenant (looking for rooms)</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="owner" id="owner" />
                  <Label htmlFor="owner">Room Owner (adding rooms)</Label>
                </div>
              </RadioGroup>
            </div>

            <div id="recaptcha-container"></div> {/*  Required by Firebase  */}
            
            <Button
              type="submit"
              className="w-full"
              disabled={sendOTPMutation.isPending}
              data-testid="button-submit"
            >
              {sendOTPMutation.isPending ? "Please wait..." : emailCode ? "Send Verification Code" : "Create Account"}
            </Button>
          </form>
          ) : (
            <form onSubmit={handleOTPSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="code">Verification Code</Label>
                <InputOTP id="code" maxLength={6} value={code} onChange={setCode} autoFocus>
                  <InputOTPGroup>
                    {[0, 1, 2, 3, 4, 5].map((index) => (
                      <InputOTPSlot key={index} index={index} />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => resendOTPMutation.mutate()}
                    disabled={resendOTPMutation.isPending}
                    className="text-xs"
                  >
                    <RefreshCw className="w-3 h-3 mr-1" />
                    Send a new code
                  </Button>
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleBackToForm}
                  className="flex-1"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back
                </Button>
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={verifyOTPMutation.isPending || code.length < 6}
                >
                  {verifyOTPMutation.isPending ? "Verifying..." : "Verify & Create Account"}
                </Button>
              </div>
            </form>
          )}

          <div className="mt-6 text-center text-sm">
            <span className="text-muted-foreground">Already have an account? </span>
            <button
              onClick={() => setLocation("/login")}
              className="text-primary font-semibold hover:underline"
              data-testid="link-login"
            >
              Sign in
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
