import { useQuery } from "@tanstack/react-query";
import RoomCard from "@/components/RoomCard";
import ReviewCard from "@/components/ReviewCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Search, Shield, Clock, Award, Filter } from "lucide-react";
import type { Room, Review } from "@shared/schema";
import heroImage from "/generated_images/Modern_PG_room_hero_3a2309d0.png?url";
import { useState } from "react";
import { useLocation } from "wouter";

const mockRooms: Room[] = [
  {
    id: "1",
    title: "Modern PG Room",
    description: "Comfortable private room with all amenities including WiFi, meals, and laundry service.",
    price: 5000,
    location: "Delhi",
    type: "Private",
    gender: "Any",
    amenities: ["WiFi", "Meals Included", "Laundry"],
    imageUrls: ["/generated_images/Modern_PG_room_hero_3a2309d0.png"],
    available: true,
    rating: 5,
  },
  {
    id: "2",
    title: "Shared PG Accommodation",
    description: "Affordable shared room perfect for students and working professionals.",
    price: 3000,
    location: "Mumbai",
    type: "Shared",
    gender: "Male",
    amenities: ["WiFi", "Security"],
    imageUrls: ["/generated_images/Shared_PG_room_149adea4.png"],
    available: true,
    rating: 4,
  },
  {
    id: "3",
    title: "Female PG Room",
    description: "Safe and secure accommodation for women with 24/7 security.",
    price: 4500,
    location: "Bangalore",
    type: "Private",
    gender: "Female",
    amenities: ["WiFi", "Meals Included", "Security", "Gym"],
    imageUrls: ["/generated_images/Female_PG_accommodation_953dfab9.png"],
    available: true,
    rating: 5,
  },
];

const mockReviews: Review[] = [
  {
    id: "1",
    roomId: "1",
    userName: "John Doe",
    rating: 5,
    comment: "Excellent place to stay! Clean, comfortable, and great amenities.",
    createdAt: new Date(),
  },
  {
    id: "2",
    roomId: "2",
    userName: "Jane Smith",
    rating: 4,
    comment: "Good value for money. The location is convenient and staff is helpful.",
    createdAt: new Date(),
  },
  {
    id: "3",
    roomId: "3",
    userName: "Mike Johnson",
    rating: 5,
    comment: "Perfect for working professionals. Highly recommended!",
    createdAt: new Date(),
  },
];

export default function Home() {
  const [, setLocation] = useLocation();
  const [searchFilters, setSearchFilters] = useState({
    location: "",
    minPrice: "",
    maxPrice: "",
    gender: "Any",
    amenities: [] as string[],
  });

  const { data: rooms, isLoading: roomsLoading } = useQuery<Room[]>({
    queryKey: ["/api/rooms"],
  });

  const { data: reviews, isLoading: reviewsLoading } = useQuery<Review[]>({
    queryKey: ["/api/reviews"],
  });

  const displayRooms = rooms && rooms.length > 0 ? rooms : mockRooms;
  const displayReviews = reviews && reviews.length > 0 ? reviews : mockReviews;

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (searchFilters.location) params.set("location", searchFilters.location);
    if (searchFilters.minPrice) params.set("minPrice", searchFilters.minPrice);
    if (searchFilters.maxPrice) params.set("maxPrice", searchFilters.maxPrice);
    if (searchFilters.gender && searchFilters.gender !== "Any") params.set("gender", searchFilters.gender);
    if (searchFilters.amenities.length > 0) params.set("amenities", searchFilters.amenities.join(","));
    setLocation(`/search?${params.toString()}`);
  };

  const handleLocationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchFilters(prev => ({ ...prev, location: value }));

    // Auto-suggest functionality for location
    if (value.length > 2) {
      // You can add location suggestions here if needed
    }
  };

  const handleMinPriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchFilters(prev => ({ ...prev, minPrice: value }));
  };

  const handleMaxPriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchFilters(prev => ({ ...prev, maxPrice: value }));
  };

  const toggleAmenity = (amenity: string) => {
    setSearchFilters(prev => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter(a => a !== amenity)
        : [...prev.amenities, amenity],
    }));
  };

  const availableAmenities = ["WiFi", "Meals Included", "Laundry", "Security", "Gym"];

  return (
  <div id="serach-rooms" className="min-h-screen">
    {/* HERO SECTION */}
    <section
      
      className="relative h-screen min-h-[650px] flex items-center justify-center"
      style={{
        backgroundImage: `linear-gradient(to bottom, rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.2)), url(${heroImage})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    >
      <div className="relative z-10 text-center px-4 max-w-6xl mx-auto">
        <h1 className="text-4xl md:text-5xl lg:text-6xl font-serif font-bold text-white mb-6 tracking-tight">
          Ghar Se Door, Par Ghar Jaisa
        </h1>
        <p className="text-lg md:text-xl text-white/90 mb-8 max-w-3xl mx-auto">
          Discover comfortable, verified PG accommodations that fit your lifestyle and budget
        </p>

        {/* ✅ Enlarged Search Bar Section */}
        <div className="bg-white/30 backdrop-blur-lg rounded-3xl p-8 md:p-10 w-full max-w-7xl mx-auto mb-10 shadow-2xl border border-white/40">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-white mb-2">Find Your Perfect PG</h2>
            <p className="text-white/85 text-base md:text-lg">
              Discover comfortable accommodations that match your preferences
            </p>
          </div>

          {/* Main Filters */}
          <div className="flex flex-col lg:flex-row lg:items-end gap-5 justify-center">
            {/* Location */}
            <div className="flex-1 min-w-[200px] space-y-2">
              <label className="text-white font-medium text-sm">Location</label>
              <Input
                placeholder="Enter city or area"
                value={searchFilters.location}
                onChange={handleLocationChange}
                className="bg-white/80 border-white/50 text-gray-800 placeholder:text-gray-600 h-12 rounded-xl font-medium"
              />
            </div>

            {/* Min Price */}
            <div className="w-full md:w-44 space-y-2">
              <label className="text-white font-medium text-sm">Min Price (₹)</label>
              <Input
                type="number"
                placeholder="Min price"
                value={searchFilters.minPrice}
                onChange={handleMinPriceChange}
                className="bg-white/80 border-white/50 text-gray-800 placeholder:text-gray-600 h-12 rounded-xl font-medium"
              />
            </div>

            {/* Max Price */}
            <div className="w-full md:w-44 space-y-2">
              <label className="text-white font-medium text-sm">Max Price (₹)</label>
              <Input
                type="number"
                placeholder="Max price"
                value={searchFilters.maxPrice}
                onChange={handleMaxPriceChange}
                className="bg-white/80 border-white/50 text-gray-800 placeholder:text-gray-600 h-12 rounded-xl font-medium"
              />
            </div>

            {/* Gender */}
            <div className="w-full md:w-44 space-y-2">
              <label className="text-white font-medium text-sm">Gender</label>
              <Select
                value={searchFilters.gender}
                onValueChange={(value) => setSearchFilters(prev => ({ ...prev, gender: value }))}
              >
                <SelectTrigger className="bg-white/80 border-white/50 text-gray-800 h-12 rounded-xl font-medium">
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent className="bg-white/95 border-white/50">
                  <SelectItem value="Any" className="text-gray-800">Any</SelectItem>
                  <SelectItem value="Male" className="text-gray-800">Male</SelectItem>
                  <SelectItem value="Female" className="text-gray-800">Female</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Search Button */}
            <div className="w-full md:w-auto flex justify-center lg:justify-end">
              <Button
                size="lg"
                className="w-full md:w-auto gap-2 shadow-xl text-base px-10 h-12 rounded-xl bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 transition-all duration-200"
                onClick={handleSearch}
              >
                <Search className="w-5 h-5" />
                Search PGs
              </Button>
            </div>
          </div>

          {/* Amenities Section (Centered) */}
          <div className="mt-10 text-center">
            <label className="text-white font-medium text-sm block mb-3">Amenities</label>
            <div className="flex flex-wrap gap-4 justify-center">
              {availableAmenities.map((amenity) => (
                <label
                  key={amenity}
                  className="flex items-center space-x-2 bg-white/25 rounded-full px-5 py-2 cursor-pointer hover:bg-white/35 transition-colors border border-white/30"
                >
                  <Checkbox
                    checked={searchFilters.amenities.includes(amenity)}
                    onCheckedChange={() => toggleAmenity(amenity)}
                    className="border-gray-400 data-[state=checked]:bg-blue-500 data-[state=checked]:border-blue-500"
                  />
                  <span className="text-sm text-gray-800 font-medium">{amenity}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>

    {/* FEATURES SECTION */}
    <section className="py-16 bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            {
              icon: Shield,
              title: "Verified Properties",
              description: "All our listings are thoroughly verified for your safety and peace of mind",
            },
            {
              icon: Clock,
              title: "Instant Booking",
              description: "Book your preferred room instantly with just a few clicks",
            },
            {
              icon: Award,
              title: "Quality Assured",
              description: "Premium amenities and well-maintained spaces guaranteed",
            },
          ].map((feature, index) => (
            <div
              key={index}
              className="text-center p-6 rounded-lg hover-elevate active-elevate-2 transition-all"
            >
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
                <feature.icon className="w-8 h-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-2">{feature.title}</h3>
              <p className="text-muted-foreground">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>

    {/* FEATURED ROOMS */}
    <section id="featured-rooms" className="py-16 bg-card">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-serif font-bold text-foreground mb-4">
            Featured Rooms
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Browse our handpicked selection of comfortable PG accommodations
          </p>
        </div>

        {roomsLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-96 bg-muted/50 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayRooms.slice(0, 9).map((room) => (
              <RoomCard key={room.id} room={room} />
            ))}
          </div>
        )}
      </div>
    </section>

    {/* REVIEWS */}
    <section className="py-16 bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-serif font-bold text-foreground mb-4">
            What Our Tenants Say
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Real experiences from happy residents
          </p>
        </div>

        {reviewsLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-48 bg-muted/50 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayReviews.slice(0, 3).map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </div>
        )}
      </div>
    </section>

    {/* CTA */}
    <section className="py-16 bg-primary text-primary-foreground">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="text-3xl md:text-4xl font-serif font-bold mb-4">
          Ready to Find Your New Home?
        </h2>
        <p className="text-lg mb-8 opacity-90">
          Join thousands of happy tenants who found their perfect accommodation with Baseraa
        </p>
        <Button
          size="lg"
          variant="outline"
          className="bg-white/10 backdrop-blur-sm border-white/30 text-white hover:bg-white/20 gap-2 text-base px-8"
          onClick={() => document.getElementById("serach-rooms")?.scrollIntoView({ behavior: "smooth" })}
          data-testid="button-get-started"
        >
          Get Started
        </Button>
      </div>
    </section>
  </div>
);

}
