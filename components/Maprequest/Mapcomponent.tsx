"use client";

import { useEffect, useState } from "react";
import { GoogleMap, Marker, DirectionsRenderer, useJsApiLoader } from "@react-google-maps/api";
import { getParentToken } from "@/lib/parent_token";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { getRouteId } from "@/lib/routeStorage";

const containerStyle = {
  width: "100%",
  height: "100vh",
};

const libraries: ("places" | "geometry" | "drawing" | "visualization")[] = ["places", "geometry"];

const mapOptions = {
  styles: [
    { featureType: "poi.business", elementType: "all", stylers: [{ visibility: "off" }] },
    { featureType: "poi.attraction", elementType: "all", stylers: [{ visibility: "on" }] },
    { featureType: "transit", elementType: "all", stylers: [{ visibility: "off" }] },
    { featureType: "road", elementType: "labels", stylers: [{ visibility: "simplified" }] },
    { featureType: "administrative.locality", elementType: "labels", stylers: [{ visibility: "on" }] },
    { featureType: "landscape.natural", elementType: "all", stylers: [{ visibility: "on" }] },
  ],
};

// Default center (San Francisco) for fallback
const DEFAULT_CENTER = { lat: 37.7749, lng: -122.4194 };

interface RoutePoint {
  id: number;
  seqOrder: number;
  routePointName: string;
  latitude: number;
  longitude: number;
}

interface ApiResponse {
  id: number;
  routeName: string;
  routePoints: RoutePoint[];
}

function MapPageContent() {
  const router = useRouter();
  const routeId = getRouteId();
  const [directions, setDirections] = useState<google.maps.DirectionsResult | null>(null);
  const [error, setError] = useState<string>("");
  const [routeData, setRouteData] = useState<ApiResponse | null>(null);

  const { isLoaded, loadError } = useJsApiLoader({
    id: "google-map-script",
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "",
    libraries,
  });

  useEffect(() => {
    if (loadError) {
      setError(`Google Maps API Load Error: ${loadError.message}`);
      return;
    }

    if (!routeId) {
      setError("Route ID is missing");
      return;
    }

    const fetchRouteData = async () => {
      const token = getParentToken();
      if (!token) {
        router.push("/login");
        return;
      }

      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_BASE_URL}/route/${routeId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Client-Type": "web",
            },
          }
        );

        if (!response.ok) throw new Error(`Failed to fetch route data: ${response.statusText}`);

        const data: ApiResponse = await response.json();
        console.log("Fetched route data:", data); // Log raw data for debugging

        // Validate and filter route points
        const validPoints = data.routePoints.filter((point) => {
          const lat = Number(point.latitude);
          const lng = Number(point.longitude);
          const isValid =
            typeof point.latitude !== "undefined" &&
            typeof point.longitude !== "undefined" &&
            !isNaN(lat) &&
            !isNaN(lng);
          if (!isValid) {
            console.warn(`Invalid route point:`, point); // Log invalid points
          }
          return isValid;
        });

        if (validPoints.length === 0) {
          throw new Error("No valid coordinates found in route points");
        }

        setRouteData({ ...data, routePoints: validPoints });
      } catch (err) {
        console.error("Error fetching route data:", err);
        setError("Failed to load route data. Please check the route points or try again.");
      }
    };

    fetchRouteData();
  }, [routeId, router, loadError]);

  useEffect(() => {
    if (routeData && isLoaded) {
      const parsedPoints = routeData.routePoints.map((point) => ({
        id: point.id,
        seqOrder: point.seqOrder,
        routePointName: point.routePointName,
        latitude: Number(point.latitude),
        longitude: Number(point.longitude),
      }));

      if (parsedPoints.length > 1) {
        const directionsService = new google.maps.DirectionsService();
        const MAX_WAYPOINTS = 23;
        const waypoints = parsedPoints
          .slice(1, -1)
          .slice(0, MAX_WAYPOINTS)
          .map((point) => ({
            location: new google.maps.LatLng(point.latitude, point.longitude),
            stopover: true,
          }));

        directionsService.route(
          {
            origin: new google.maps.LatLng(parsedPoints[0].latitude, parsedPoints[0].longitude),
            destination: new google.maps.LatLng(
              parsedPoints[parsedPoints.length - 1].latitude,
              parsedPoints[parsedPoints.length - 1].longitude
            ),
            waypoints,
            travelMode: google.maps.TravelMode.DRIVING,
          },
          (result, status) => {
            if (status === google.maps.DirectionsStatus.OK) {
              setDirections(result);
            } else {
              console.error("Directions request failed:", status);
              setError(`Google Maps Directions Error: ${status}`);
            }
          }
        );
      } else {
        setError("Not enough valid points to calculate directions");
      }
    }
  }, [routeData, isLoaded]);

  if (!isLoaded) return <div className="p-4">Loading Map...</div>;
  if (error) return <div className="p-4 text-red-500">{error}</div>;
  if (!routeData || routeData.routePoints.length === 0) {
    return <div className="p-4">No valid route data found</div>;
  }

  const center =
    routeData.routePoints.length > 0 &&
    !isNaN(Number(routeData.routePoints[0].latitude)) &&
    !isNaN(Number(routeData.routePoints[0].longitude))
      ? {
          lat: Number(routeData.routePoints[0].latitude),
          lng: Number(routeData.routePoints[0].longitude),
        }
      : DEFAULT_CENTER;

  return (
    <div className="h-screen w-screen flex flex-col">
      <div className="p-4 bg-gray-800 border-b border-yellow-400">
        <Button
          onClick={() => router.back()}
          className="bg-yellow-400 text-black hover:bg-yellow-500"
        >
          Back to Student Selection
        </Button>
        <h1 className="text-white mt-2 text-xl font-bold">{routeData.routeName} Route</h1>
      </div>

      {isLoaded && (
        <GoogleMap mapContainerStyle={containerStyle} center={center} zoom={10} options={mapOptions}>
          {directions && <DirectionsRenderer directions={directions} />}

          {routeData.routePoints.map((point) => (
            <Marker
              key={point.id}
              position={{ lat: Number(point.latitude), lng: Number(point.longitude) }}
              label={{
                text: point.seqOrder.toString(),
                color: "#ffffff",
                fontSize: "14px",
              }}
              icon={{
                path: google.maps.SymbolPath.CIRCLE,
                scale: 8,
                fillColor: "#16a34a",
                fillOpacity: 1,
                strokeColor: "white",
                strokeWeight: 2,
              }}
            />
          ))}
        </GoogleMap>
      )}
    </div>
  );
}

export default function MapPage() {
  return <MapPageContent />;
}