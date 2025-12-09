import { useQuery } from "@tanstack/react-query";
import { useRoute, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import ReviewCard from "@/components/ReviewCard";
import {
  MapPin,
  Star,
  Wifi,
  Utensils,
  WashingMachine,
  Dumbbell,
  Shield,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from "lucide-react";
import { useRef } from "react";
import type { Room, Review } from "@shared/schema";

export default function RoomDetails() {
  const [, params] = useRoute("/room/:id");
  const [, setLocation] = useLocation();
  const roomId = params?.id;
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: room, isLoading: roomLoading } = useQuery<Room>({
    queryKey: ["/api/rooms", roomId],
    enabled: !!roomId,
  });

  const { data: reviews, isLoading: reviewsLoading } = useQuery<Review[]>({
    queryKey: ["/api/reviews", roomId],
    enabled: !!roomId,
  });

  const amenityIcons: Record<string, any> = {
    WiFi: Wifi,
    "Meals Included": Utensils,
    Laundry: WashingMachine,
    Gym: Dumbbell,
    Security: Shield,
  };

  const scrollLeft = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: -scrollRef.current.clientWidth, behavior: 'smooth' });
    }
  };

  const scrollRight = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: scrollRef.current.clientWidth, behavior: 'smooth' });
    }
  };

  if (roomLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading room details...</p>
        </div>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-foreground mb-2">Room Not Found</h2>
          <p className="text-muted-foreground mb-6">The room you're looking for doesn't exist.</p>
          <Button onClick={() => setLocation("/")} data-testid="button-back-home">
            Go Back Home
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Button
          variant="ghost"
          className="mb-6 gap-2"
          onClick={() => setLocation("/")}
          data-testid="button-back"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Rooms
        </Button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="relative overflow-hidden rounded-lg shadow-lg">
              {room.imageUrls && room.imageUrls.length > 1 ? (
                <div className="aspect-video overflow-hidden relative">
                  <div
                    ref={scrollRef}
                    className="flex overflow-x-auto snap-x snap-mandatory scrollbar-hide"
                  >
                    {room.imageUrls.map((imageUrl, index) => (
                      <div key={index} className="flex-shrink-0 w-full aspect-video snap-center">
                        <img
                          src={imageUrl}
                          alt={`${room.title} - Image ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                  <Button
                    variant="secondary"
                    size="icon"
                    className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white border-0 z-10"
                    onClick={scrollLeft}
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </Button>
                  <Button
                    variant="secondary"
                    size="icon"
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white border-0 z-10"
                    onClick={scrollRight}
                  >
                    <ChevronRight className="w-5 h-5" />
                  </Button>
                  <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-2 z-10">
                    {room.imageUrls.map((_, index) => (
                      <div
                        key={index}
                        className="w-2 h-2 rounded-full bg-white/50"
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <div className="aspect-video">
                  <img
                    src={room.imageUrls?.[0] || "/placeholder-room.jpg"}
                    alt={room.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              {room.available ? (
                <div className="absolute top-4 left-4 bg-chart-3/90 backdrop-blur-sm text-white px-4 py-2 rounded-full text-sm font-semibold shadow-lg z-10">
                  Available Now
                </div>
              ) : (
                <div className="absolute top-4 left-4 bg-destructive/90 backdrop-blur-sm text-white px-4 py-2 rounded-full text-sm font-semibold shadow-lg z-10 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  Booked
                </div>
              )}
            </div>

            <div>
              <h1 className="text-3xl md:text-4xl font-serif font-bold text-foreground mb-4">
                {room.title}
              </h1>
              <div className="flex items-center gap-4 mb-4">
                <div className="flex items-center gap-1 text-muted-foreground">
                  <MapPin className="w-5 h-5 text-primary" />
                  <span>{room.location}</span>
                </div>
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-5 h-5 ${i < room.rating ? "fill-chart-4 text-chart-4" : "text-muted"}`}
                    />
                  ))}
                  <span className="text-sm text-muted-foreground ml-1">({room.rating}/5)</span>
                </div>
              </div>
              <p className="text-muted-foreground leading-relaxed">{room.description}</p>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Amenities</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {room.amenities.map((amenity) => {
                    const Icon = amenityIcons[amenity] || Shield;
                    return (
                      <div
                        key={amenity}
                        className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover-elevate transition-all"
                      >
                        <Icon className="w-5 h-5 text-primary flex-shrink-0" />
                        <span className="text-sm font-medium text-foreground">{amenity}</span>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <div>
              <h2 className="text-2xl font-serif font-bold text-foreground mb-6">Guest Reviews</h2>
              {reviewsLoading ? (
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-32 bg-muted/50 rounded-lg animate-pulse" />
                  ))}
                </div>
              ) : reviews && reviews.length > 0 ? (
                <div className="space-y-4">
                  {reviews.map((review) => (
                    <ReviewCard key={review.id} review={review} />
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground">No reviews yet for this room.</p>
              )}
            </div>
          </div>

          <div className="lg:col-span-1">
            <Card className="sticky top-20 shadow-lg">
              <CardHeader>
                <CardTitle className="text-2xl">Booking Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <div className="text-3xl font-mono font-bold text-primary mb-1">
                    ₹{room.price}
                    <span className="text-base font-normal text-muted-foreground">/month</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{room.type}</p>
                </div>

                <Button
                  className="w-full"
                  size="lg"
                  disabled={!room.available}
                  onClick={() => setLocation(`/booking/${room.id}`)}
                  data-testid="button-book-now"
                >
                  {room.available ? "Book Now" : "Currently Booked"}
                </Button>

                <div className="pt-4 border-t border-border space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Shield className="w-4 h-4 text-chart-3" />
                    <span className="text-muted-foreground">Verified Property</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Star className="w-4 h-4 text-chart-4" />
                    <span className="text-muted-foreground">Highly Rated</span>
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
