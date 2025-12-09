import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { CheckCircle, XCircle, Eye, MapPin, DollarSign, Calendar, X } from "lucide-react";

interface RoomRequest {
  id: string;
  title: string;
  description: string;
  price: number;
  location: string;
  type: string;
  gender: string;
  amenities: string[];
  imageUrls: string[];
  userId: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
}

export default function AdminRoomRequests() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [roomRequests, setRoomRequests] = useState<RoomRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<RoomRequest | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setLocation("/login");
      return;
    }

    // For now, assume admin is any logged-in user. In production, you'd check for admin role
    fetchRoomRequests();
  }, [user, setLocation]);

  const fetchRoomRequests = async () => {
    try {
      const response = await fetch("/api/roomrequests", {
        headers: {
          "Authorization": `Bearer ${localStorage.getItem("token")}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch room requests");
      }

      const data = await response.json();
      setRoomRequests(data);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load room requests",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const updateRequestStatus = async (requestId: string, status: 'accepted' | 'rejected') => {
    try {
      const response = await fetch(`/api/roomrequests/${requestId}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ status }),
      });

      if (!response.ok) {
        throw new Error("Failed to update request status");
      }

      toast({
        title: "Success",
        description: `Room request ${status}`,
      });

      // Refresh the list
      fetchRoomRequests();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update request status",
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="secondary">Pending</Badge>;
      case 'accepted':
        return <Badge variant="default" className="bg-green-500">Accepted</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rejected</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">Loading room requests...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Room Requests Management</h1>
        <p className="text-muted-foreground">Review and manage room listing requests from owners</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Requests List */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Pending Requests ({roomRequests.filter(r => r.status === 'pending').length})</h2>
          {roomRequests.filter(request => request.status === 'pending').map((request) => (
            <Card key={request.id} className="cursor-pointer hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg">{request.title}</CardTitle>
                    <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-4 h-4" />
                        {request.location}
                      </div>
                      <div className="flex items-center gap-1">
                        <DollarSign className="w-4 h-4" />
                        ₹{request.price}/month
                      </div>
                    </div>
                  </div>
                  {getStatusBadge(request.status)}
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{request.description}</p>
                <div className="flex items-center gap-2 mb-4">
                  <Badge variant="outline">{request.type}</Badge>
                  <Badge variant="outline">{request.gender}</Badge>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedRequest(request)}
                    className="flex-1"
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    View Details
                  </Button>
                  <Button
                    size="sm"
                    variant="default"
                    onClick={() => updateRequestStatus(request.id, 'accepted')}
                    className="flex-1 bg-green-600 hover:bg-green-700"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => updateRequestStatus(request.id, 'rejected')}
                    className="flex-1"
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Reject
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}

          {roomRequests.filter(r => r.status === 'pending').length === 0 && (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                No pending requests
              </CardContent>
            </Card>
          )}
        </div>

        {/* Request Details */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Request Details</h2>
          {selectedRequest ? (
            <Card>
              <CardHeader>
                <CardTitle>{selectedRequest.title}</CardTitle>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {new Date(selectedRequest.createdAt).toLocaleDateString()}
                  </div>
                  {getStatusBadge(selectedRequest.status)}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-medium mb-2">Description</h4>
                  <p className="text-sm text-muted-foreground">{selectedRequest.description}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-medium mb-2">Price</h4>
                    <p className="text-sm">₹{selectedRequest.price}/month</p>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2">Location</h4>
                    <p className="text-sm">{selectedRequest.location}</p>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2">Type</h4>
                    <p className="text-sm">{selectedRequest.type}</p>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2">Gender Preference</h4>
                    <p className="text-sm">{selectedRequest.gender}</p>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-2">Amenities</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedRequest.amenities.map((amenity) => (
                      <Badge key={amenity} variant="outline">{amenity}</Badge>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-2">Images ({selectedRequest.imageUrls.length})</h4>
                  <div className="grid grid-cols-2 gap-2">
                    {selectedRequest.imageUrls.map((url, index) => (
                      <img
                        key={index}
                        src={url}
                        alt={`Room ${index + 1}`}
                        className="w-full h-24 object-cover rounded border cursor-pointer hover:opacity-80 transition-opacity"
                        onClick={() => {
                          setSelectedImage(url);
                        }}
                      />
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                Select a request to view details
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Image Modal */}
      {selectedImage && selectedRequest && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50" onClick={() => setSelectedImage(null)}>
          <div className="relative w-[600px] h-[600px]">
            <img
              src={selectedImage}
              alt="Room"
              className="w-full h-full object-cover rounded"
              onClick={(e) => e.stopPropagation()}
            />

            {/* Close Button - TOP RIGHT CORNER */}
            <Button
              variant="secondary"
              size="sm"
              className="absolute top-4 right-4 z-50 bg-gray-800 hover:bg-gray-700 text-white shadow-lg border border-gray-600"
              onClick={() => setSelectedImage(null)}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
