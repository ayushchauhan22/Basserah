import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Calendar, IndianRupee, ArrowLeft, CheckCircle } from "lucide-react";
import type { Room } from "@shared/schema";

export default function Booking() {
  const [, params] = useRoute("/booking/:roomId");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const roomId = params?.roomId;

  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [errors, setErrors] = useState<{ checkIn?: string; checkOut?: string }>({});

  const { data: room, isLoading } = useQuery<Room>({
    queryKey: ["/api/rooms", roomId],
    enabled: !!roomId,
  });

  const bookingMutation = useMutation({
    mutationFn: async (bookingData: any) => {
      const token = localStorage.getItem("token");
      if (!token) {
        throw new Error("Please login to make a booking");
      }
      return await apiRequest("POST", "/api/bookings", bookingData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/bookings"] });
      toast({
        title: "Booking confirmed!",
        description: "Your room has been successfully booked.",
      });
      setLocation("/my-bookings");
    },
    onError: (error: any) => {
      if (error.message.includes("login")) {
        toast({
          variant: "destructive",
          title: "Authentication required",
          description: "Please login to make a booking.",
        });
        setLocation("/login");
      } else {
        toast({
          variant: "destructive",
          title: "Booking failed",
          description: error.message || "Something went wrong. Please try again.",
        });
      }
    },
  });

  const validateDates = () => {
    const newErrors: { checkIn?: string; checkOut?: string } = {};
    const today = new Date().toISOString().split("T")[0];

    if (!checkIn) {
      newErrors.checkIn = "Check-in date is required";
    } else if (checkIn < today) {
      newErrors.checkIn = "Check-in date cannot be in the past";
    }

    if (!checkOut) {
      newErrors.checkOut = "Check-out date is required";
    } else if (checkOut <= checkIn) {
      newErrors.checkOut = "Check-out must be after check-in";
    } else {
      // Check minimum duration (at least 1 month)
      const start = new Date(checkIn);
      const end = new Date(checkOut);
      const diffTime = Math.abs(end.getTime() - start.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays < 30) {
        newErrors.checkOut = "Minimum booking duration is 1 month";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const calculateDuration = () => {
    if (!checkIn || !checkOut) return 0;
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    // Calculate months - minimum 1 month, round up to next month
    const months = Math.max(1, Math.ceil(diffDays / 30));
    return months;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!room) return;

    if (validateDates()) {
      const duration = calculateDuration();
      bookingMutation.mutate({
        roomId: room.id,
        checkIn: new Date(checkIn).toISOString(),
        checkOut: new Date(checkOut).toISOString(),
        totalPrice: room.price * duration,
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading booking details...</p>
        </div>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-foreground mb-2">Room Not Found</h2>
          <Button onClick={() => setLocation("/")} data-testid="button-back-home">
            Go Back Home
          </Button>
        </div>
      </div>
    );
  }

  const duration = calculateDuration();
  const totalPrice = room.price * duration;

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <Button
          variant="ghost"
          className="mb-6 gap-2"
          onClick={() => setLocation(`/room/${room.id}`)}
          data-testid="button-back"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Room
        </Button>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <h1 className="text-3xl font-serif font-bold text-foreground mb-6">
              Complete Your Booking
            </h1>

            <form onSubmit={handleSubmit} className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="w-5 h-5" />
                    Select Dates
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="checkIn">Check-in Date</Label>
                    <Input
                      id="checkIn"
                      type="date"
                      value={checkIn}
                      onChange={(e) => setCheckIn(e.target.value)}
                      min={new Date().toISOString().split("T")[0]}
                      data-testid="input-checkin"
                      className={errors.checkIn ? "border-destructive" : ""}
                    />
                    {errors.checkIn && (
                      <p className="text-sm text-destructive" data-testid="error-checkin">
                        {errors.checkIn}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="checkOut">Check-out Date</Label>
                    <Input
                      id="checkOut"
                      type="date"
                      value={checkOut}
                      onChange={(e) => setCheckOut(e.target.value)}
                      min={checkIn || new Date().toISOString().split("T")[0]}
                      data-testid="input-checkout"
                      className={errors.checkOut ? "border-destructive" : ""}
                    />
                    {errors.checkOut && (
                      <p className="text-sm text-destructive" data-testid="error-checkout">
                        {errors.checkOut}
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Button
                type="submit"
                className="w-full"
                size="lg"
                disabled={bookingMutation.isPending}
                data-testid="button-confirm-booking"
              >
                {bookingMutation.isPending ? "Processing..." : "Confirm Booking"}
              </Button>
            </form>
          </div>

          <div>
            <Card className="sticky top-20 shadow-lg">
              <CardHeader>
                <CardTitle>Booking Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="aspect-video overflow-hidden rounded-lg">
                  <img
                    src={room.imageUrls?.[0] || "/placeholder-room.jpg"}
                    alt={room.title}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div>
                  <h3 className="font-semibold text-foreground mb-1">{room.title}</h3>
                  <p className="text-sm text-muted-foreground">{room.location}</p>
                </div>

                <div className="space-y-3 pt-4 border-t border-border">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Price per month</span>
                    <span className="font-mono font-semibold">₹{room.price}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Duration</span>
                    <span className="font-semibold">
                      {duration > 0 ? `${duration} month${duration > 1 ? "s" : ""}` : "-"}
                    </span>
                  </div>
                  <div className="flex justify-between pt-3 border-t border-border">
                    <span className="font-semibold text-foreground">Total Amount</span>
                    <span className="text-2xl font-mono font-bold text-primary">
                      ₹{totalPrice > 0 ? totalPrice : 0}
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-border space-y-2">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <CheckCircle className="w-4 h-4 text-chart-3" />
                    <span>Free cancellation within 24 hours</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <CheckCircle className="w-4 h-4 text-chart-3" />
                    <span>Instant booking confirmation</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <CheckCircle className="w-4 h-4 text-chart-3" />
                    <span>Room becomes unavailable after booking</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
