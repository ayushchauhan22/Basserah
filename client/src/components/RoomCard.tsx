import { MapPin, Star, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "wouter";
import type { Room } from "@shared/schema";

interface RoomCardProps {
  room: Room;
}

export default function RoomCard({ room }: RoomCardProps) {
  return (
    <Card className="overflow-hidden group hover-elevate active-elevate-2 transition-all duration-300">
      <div className="relative overflow-hidden aspect-[3/2]">
        <img
          src={room.imageUrls?.[0] || "/placeholder-room.jpg"}
          alt={room.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute top-3 right-3 bg-primary/90 backdrop-blur-sm text-primary-foreground px-3 py-1 rounded-full text-sm font-mono font-semibold shadow-lg">
          ₹{room.price}/month
        </div>
        {room.available ? (
          <div className="absolute top-3 left-3 bg-chart-3/90 backdrop-blur-sm text-white px-3 py-1 rounded-full text-xs font-semibold shadow-lg">
            Available
          </div>
        ) : (
          <div className="absolute top-3 left-3 bg-destructive/90 backdrop-blur-sm text-white px-3 py-1 rounded-full text-xs font-semibold shadow-lg flex items-center gap-1">
            <AlertCircle className="w-3 h-3" />
            Booked
          </div>
        )}
      </div>

      <CardContent className="p-5">
        <h3 className="text-lg font-semibold text-foreground mb-2 line-clamp-1" data-testid={`text-room-title-${room.id}`}>
          {room.title}
        </h3>

        <div className="flex items-center gap-1 text-muted-foreground text-sm mb-3">
          <MapPin className="w-4 h-4 text-primary" />
          <span className="line-clamp-1">{room.location}</span>
        </div>

        <div className="flex items-center gap-1 mb-3">
          {[...Array(5)].map((_, i) => (
            <Star
              key={i}
              className={`w-4 h-4 ${i < room.rating ? "fill-chart-4 text-chart-4" : "text-muted"}`}
            />
          ))}
          <span className="text-sm text-muted-foreground ml-1">({room.rating})</span>
        </div>

        <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
          {room.description}
        </p>

        {room.id ? (
          <Link href={`/room/${encodeURIComponent(room.id)}`}>
            <Button className="w-full" size="sm" data-testid={`button-view-details-${room.id}`}>
              View Details
            </Button>
          </Link>
        ) : (
          <Button className="w-full" size="sm" disabled title="Unavailable">
            View Details
          </Button>
        )}

        {!room.available && (
          <p className="text-xs text-destructive mt-2 text-center">
            This room is currently booked
          </p>
        )}
      </CardContent>
    </Card>
  );
}
