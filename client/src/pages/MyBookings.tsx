import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, MapPin, IndianRupee, CalendarDays } from "lucide-react";
import type { Booking, Room } from "@shared/schema";

interface BookingWithRoom extends Booking {
  room?: Room;
}

export default function MyBookings() {
  const [, setLocation] = useLocation();
  const token = localStorage.getItem("token");

  const { data: bookings, isLoading, refetch } = useQuery<BookingWithRoom[]>({
    queryKey: ["/api/bookings"],
    enabled: !!token,
  });

  // Refetch bookings when component mounts to ensure fresh data
  useEffect(() => {
    if (token) {
      refetch();
    }
  }, [token, refetch]);

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-foreground mb-4">Please Login</h2>
          <p className="text-muted-foreground mb-6">You need to login to view your bookings.</p>
          <Button onClick={() => setLocation("/login")} data-testid="button-login">
            Go to Login
          </Button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading your bookings...</p>
        </div>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "confirmed":
        return "bg-chart-3/10 text-chart-3 border-chart-3/20";
      case "pending":
        return "bg-chart-4/10 text-chart-4 border-chart-4/20";
      case "cancelled":
        return "bg-destructive/10 text-destructive border-destructive/20";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-serif font-bold text-foreground mb-2">
            My Bookings
          </h1>
          <p className="text-muted-foreground">Manage and track your room reservations</p>
        </div>

        {!bookings || bookings.length === 0 ? (
          <Card className="text-center py-16">
            <CardContent>
              <div className="flex justify-center mb-4">
                <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                  <CalendarDays className="w-8 h-8 text-muted-foreground" />
                </div>
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-2">No bookings yet</h3>
              <p className="text-muted-foreground mb-6">
                Start exploring rooms and make your first booking!
              </p>
              <Button onClick={() => setLocation("/")} data-testid="button-browse-rooms">
                Browse Rooms
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {bookings.map((booking) => (
              <Card key={booking.id} className="overflow-hidden hover-elevate transition-all">
                <CardContent className="p-0">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-0">
                    {booking.room && (
                      <div className="md:col-span-1 aspect-square md:aspect-auto">
                        <img
                          src={booking.room.imageUrls?.[0] || "/placeholder-room.jpg"}
                          alt={booking.room.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}

                    <div className="md:col-span-3 p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h3 className="text-xl font-semibold text-foreground mb-1">
                            {booking.room?.title || "Room"}
                          </h3>
                          {booking.room && (
                            <div className="flex items-center gap-2 text-muted-foreground">
                              <MapPin className="w-4 h-4" />
                              <span className="text-sm">{booking.room.location}</span>
                            </div>
                          )}
                        </div>
                        <Badge className={`${getStatusColor(booking.status)} border`}>
                          {booking.status}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                        <div className="flex items-center gap-3">
                          <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                            <Calendar className="w-5 h-5 text-primary" />
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Check-in</p>
                            <p className="font-semibold text-sm">
                              {new Date(booking.checkIn).toLocaleDateString()}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                            <Calendar className="w-5 h-5 text-primary" />
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Check-out</p>
                            <p className="font-semibold text-sm">
                              {new Date(booking.checkOut).toLocaleDateString()}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                            <IndianRupee className="w-5 h-5 text-primary" />
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Total Price</p>
                            <p className="font-mono font-bold text-sm">₹{booking.totalPrice}</p>
                          </div>
                        </div>
                      </div>

                      <div className="flex gap-3">
                        {booking.room && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setLocation(`/room/${booking.room!.id}`)}
                            data-testid={`button-view-room-${booking.id}`}
                          >
                            View Room
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
