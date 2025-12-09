import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Check, Star } from "lucide-react";
import { useLocation } from "wouter";

const plans = [
  {
    id: "basic",
    name: "Basic",
    price: 99,
    description: "Perfect for students and budget-conscious renters",
    features: [
      "Browse all rooms",
      "Basic search filters",
      "Email support",
      "1 active booking",
      "Room photos",
    ],
    popular: false,
  },
  {
    id: "premium",
    name: "Premium",
    price: 299,
    description: "Most popular for working professionals",
    features: [
      "Everything in Basic",
      "Priority support 24/7",
      "Advanced search filters",
      "Up to 3 active bookings",
      "Virtual room tours",
      "Price drop alerts",
      "Early access to new listings",
    ],
    popular: true,
  },
  {
    id: "elite",
    name: "Elite",
    price: 599,
    description: "Complete peace of mind with premium benefits",
    features: [
      "Everything in Premium",
      "Personal accommodation advisor",
      "Unlimited bookings",
      "Free room transfers",
      "Exclusive properties",
      "Monthly cleaning service",
      "Dedicated account manager",
      "Special discounts on rent",
    ],
    popular: false,
  },
];

export default function Subscription() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);

  const subscribeMutation = useMutation({
    mutationFn: async (planId: string) => {
      const token = localStorage.getItem("token");
      if (!token) {
        throw new Error("Please login to subscribe");
      }
      const plan = plans.find((p) => p.id === planId);
      if (!plan) {
        throw new Error("Invalid plan selected");
      }
      return await apiRequest("POST", "/api/subscriptions", {
        plan: plan.id,
        price: plan.price,
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // send Date object
      });
    },
    onSuccess: () => {
      toast({
        title: "Subscription successful!",
        description: "Your plan is now active. Enjoy premium benefits.",
      });
      setSelectedPlan(null);
    },
    onError: (error: any) => {
      if (error.message.includes("login")) {
        toast({
          variant: "destructive",
          title: "Authentication required",
          description: "Please login to subscribe to a plan.",
        });
        setLocation("/login");
      } else {
        toast({
          variant: "destructive",
          title: "Subscription failed",
          description: error.message || "Something went wrong. Please try again.",
        });
      }
    },
  });

  const handleSubscribe = (planId: string) => {
    setSelectedPlan(planId);
    subscribeMutation.mutate(planId);
  };

  return (
    <div className="min-h-screen bg-background py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-serif font-bold text-foreground mb-4">
            Choose Your Plan
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Select the perfect subscription plan that fits your needs and budget
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
          {plans.map((plan) => (
            <Card
              key={plan.id}
              className={`relative overflow-hidden transition-all ${
                plan.popular
                  ? "border-2 border-primary shadow-xl scale-105"
                  : "hover-elevate"
              }`}
            >
              {plan.popular && (
                <div className="absolute top-0 right-0 bg-primary text-primary-foreground px-4 py-1 text-sm font-semibold rounded-bl-lg flex items-center gap-1">
                  <Star className="w-4 h-4 fill-current" />
                  Most Popular
                </div>
              )}

              <CardHeader className="text-center pb-8 pt-8">
                <CardTitle className="text-2xl font-serif mb-2">{plan.name}</CardTitle>
                <CardDescription className="mb-4">{plan.description}</CardDescription>
                <div className="mt-4">
                  <span className="text-4xl font-mono font-bold text-primary">₹{plan.price}</span>
                  <span className="text-muted-foreground">/month</span>
                </div>
              </CardHeader>

              <CardContent className="space-y-6">
                <ul className="space-y-3">
                  {plan.features.map((feature, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <div className="flex-shrink-0 w-5 h-5 rounded-full bg-chart-3/10 flex items-center justify-center mt-0.5">
                        <Check className="w-3 h-3 text-chart-3" />
                      </div>
                      <span className="text-sm text-foreground">{feature}</span>
                    </li>
                  ))}
                </ul>

                <Button
                  className="w-full"
                  variant={plan.popular ? "default" : "outline"}
                  size="lg"
                  onClick={() => handleSubscribe(plan.id)}
                  disabled={subscribeMutation.isPending && selectedPlan === plan.id}
                  data-testid={`button-subscribe-${plan.id}`}
                >
                  {subscribeMutation.isPending && selectedPlan === plan.id
                    ? "Processing..."
                    : "Subscribe Now"}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="bg-card rounded-lg p-8 text-center shadow-md">
          <h3 className="text-xl font-semibold text-foreground mb-2">Not sure which plan to choose?</h3>
          <p className="text-muted-foreground mb-4">
            Contact our support team and we'll help you find the perfect plan for your needs.
          </p>
          <Button variant="outline" data-testid="button-contact-support">
            Contact Support
          </Button>
        </div>
      </div>
    </div>
  );
}
