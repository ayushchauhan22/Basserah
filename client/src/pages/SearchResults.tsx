import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import RoomCard from "@/components/RoomCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Search } from "lucide-react";
import type { Room } from "@shared/schema";
import { useEffect, useState } from "react";

export default function SearchResults() {
  const [, setLocation] = useLocation();
  const [filters, setFilters] = useState({
    location: "",
    minPrice: "",
    maxPrice: "",
    gender: "Any",
    amenities: [] as string[],
  });

  // ✅ Correctly read query params when page loads or URL changes
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setFilters({
      location: params.get("location") || "",
      minPrice: params.get("minPrice") || "",
      maxPrice: params.get("maxPrice") || "",
      gender: params.get("gender") || "Any",
      amenities: params.get("amenities")?.split(",") || [],
    });
  }, [window.location.search]);

  const queryString = new URLSearchParams({
    ...filters,
    amenities: filters.amenities.join(","),
  }).toString();

  const { data: rooms, isLoading } = useQuery<Room[]>({
    queryKey: ["/api/rooms/search", queryString],
    queryFn: async () => {
      const response = await fetch(`/api/rooms/search?${queryString}`);
      if (!response.ok) throw new Error("Failed to search rooms");
      return response.json();
    },
  });

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (filters.location) params.set("location", filters.location);
    if (filters.minPrice) params.set("minPrice", filters.minPrice);
    if (filters.maxPrice) params.set("maxPrice", filters.maxPrice);
    if (filters.gender && filters.gender !== "Any") params.set("gender", filters.gender);
    if (filters.amenities.length > 0) params.set("amenities", filters.amenities.join(","));
    setLocation(`/search?${params.toString()}`);
  };

  const toggleAmenity = (amenity: string) => {
    setFilters(prev => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter(a => a !== amenity)
        : [...prev.amenities, amenity],
    }));
  };

  const availableAmenities = ["WiFi", "Meals Included", "Laundry", "Security", "Gym"];

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-card border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col lg:flex-row gap-6">
            <div className="flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                <Input
                  placeholder="Location"
                  value={filters.location}
                  onChange={(e) => setFilters(prev => ({ ...prev, location: e.target.value }))}
                />
                <Input
                  type="number"
                  placeholder="Min Price (₹)"
                  value={filters.minPrice}
                  onChange={(e) => setFilters(prev => ({ ...prev, minPrice: e.target.value }))}
                />
                <Input
                  type="number"
                  placeholder="Max Price (₹)"
                  value={filters.maxPrice}
                  onChange={(e) => setFilters(prev => ({ ...prev, maxPrice: e.target.value }))}
                />
                <Select
                  value={filters.gender}
                  onValueChange={(value) => setFilters(prev => ({ ...prev, gender: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Gender Preference" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Any">Any</SelectItem>
                    <SelectItem value="Male">Male</SelectItem>
                    <SelectItem value="Female">Female</SelectItem>
                  </SelectContent>
                </Select>
                <div></div>
              </div>
              <div className="mt-4">
                <div className="flex flex-wrap gap-4">
                  {availableAmenities.map((amenity) => (
                    <label key={amenity} className="flex items-center space-x-2">
                      <Checkbox
                        checked={filters.amenities.includes(amenity)}
                        onCheckedChange={() => toggleAmenity(amenity)}
                      />
                      <span className="text-sm">{amenity}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex items-end">
              
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-foreground">Search Results</h1>
          <p className="text-muted-foreground mt-2">
            {rooms ? `${rooms.length} rooms found` : "Searching..."}
          </p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-96 bg-muted/50 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : rooms && rooms.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {rooms.map((room) => (
              <RoomCard key={room.id} room={room} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-muted-foreground text-lg">No rooms found matching your criteria.</p>
            <Button variant="outline" className="mt-4" onClick={() => setLocation('/search')}>
              Clear Filters
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
