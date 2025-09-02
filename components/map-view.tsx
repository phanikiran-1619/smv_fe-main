"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { X, MapPin } from "lucide-react";
import {
  GoogleMap,
  Marker,
  DirectionsRenderer,
  useJsApiLoader,
} from "@react-google-maps/api";

// Define interfaces for route point data
interface RoutePoint {
  id: number;
  smRoutePointId: string;
  routePointName: string | null;
  title: string | null;
  latitude: string;
  longitude: string;
  seqOrder: number;
  status: boolean;
  reserve: string | null;
  content: string | null;
}

interface Route {
  id: number;
  schId: string;
  routeName: string;
  title: string | null;
  status: boolean;
  reserve: number | null;
  content: string | null;
  smRouteId: string;
  routePoints: RoutePoint[];
  cityCode: string | null;
}

interface MapCenter {
  lat: number;
  lng: number;
}

interface RouteDirections {
  routeId: string;
  directions: google.maps.DirectionsResult | null;
}

interface ApiError {
  message: string;
}

// Map container style
const mapContainerStyle = {
  width: "100%",
  height: "100%",
};

// Default center if no valid points are available
const DEFAULT_CENTER: MapCenter = { lat: 12.9716, lng: 77.5946 }; // Default to Bengaluru

// Define colors for different routes
const ROUTE_COLORS = [
  "#EF4444", // Red
  "#3B82F6", // Blue
  "#22C55E", // Green
  "#F59E0B", // Orange
  "#8B5CF6", // Purple
  "#EC4899", // Pink
  "#14B8A6", // Teal
  "#FACC15", // Yellow
  "#06B6D4", // Cyan
  "#F87171", // Light Red
];

// Libraries for Google Maps
const libraries: ("places" | "geometry" | "drawing" | "visualization")[] = [
  "places",
  "geometry",
];

export function MapView() {
  const [selectedPoint, setSelectedPoint] = useState<RoutePoint | null>(null);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [routeDirections, setRouteDirections] = useState<RouteDirections[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mapCenter, setMapCenter] = useState<MapCenter>(DEFAULT_CENTER);
  const [schoolPoint, setSchoolPoint] = useState<RoutePoint | null>(null);
  const [zoomLevel, setZoomLevel] = useState(12);
  const [visibleRoutes, setVisibleRoutes] = useState<string[]>([]);
  const [allRoutesVisible, setAllRoutesVisible] = useState(true); // Track "All" checkbox state
  const modalRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);

  const { isLoaded, loadError } = useJsApiLoader({
    id: "google-map-script",
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "",
    libraries,
  });

  // Validate environment variable
  const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  if (!GOOGLE_MAPS_API_KEY) {
    console.error("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is not defined");
    throw new Error("Google Maps API key is not configured");
  }

  // Helper function to get auth token
  const getAuthToken = (): string | null => {
    try {
      return localStorage.getItem("adminToken");
    } catch (error) {
      console.error("Error accessing localStorage:", error);
      return null;
    }
  };

  // Helper function to validate if a value is a finite number
  const isValidCoordinate = (value: string): boolean => {
    const num = parseFloat(value);
    return !isNaN(num) && isFinite(num);
  };

  // Helper function to parse coordinate string to number
  const parseCoordinate = (value: string): number => {
    return parseFloat(value);
  };

  // Find common destination point (school)
  const findSchoolPoint = (routes: Route[]): RoutePoint | null => {
    if (routes.length === 0) return null;
    
    const lastPoints = routes
      .filter(route => route.routePoints.length > 0)
      .map(route => route.routePoints[route.routePoints.length - 1]);
    
    if (lastPoints.length === 0) return null;

    const firstPoint = lastPoints[0];
    const allSame = lastPoints.every(point => 
      point.latitude === firstPoint.latitude && 
      point.longitude === firstPoint.longitude
    );

    return allSame ? firstPoint : null;
  };

  // Handle individual route checkbox toggle
  const handleRouteToggle = (routeId: string) => {
    setVisibleRoutes(prev => {
      const newVisibleRoutes = prev.includes(routeId)
        ? prev.filter(id => id !== routeId)
        : [...prev, routeId];
      
      // Update allRoutesVisible based on whether all routes are selected
      setAllRoutesVisible(newVisibleRoutes.length === routes.length);
      return newVisibleRoutes;
    });
  };

  // Handle "All" checkbox toggle
  const handleAllRoutesToggle = () => {
    if (allRoutesVisible) {
      setVisibleRoutes([]); // Disable all routes
      setAllRoutesVisible(false);
    } else {
      setVisibleRoutes(routes.map(route => route.smRouteId)); // Enable all routes
      setAllRoutesVisible(true);
    }
  };

  // Focus trapping for modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && selectedPoint) {
        setSelectedPoint(null);
      }

      if (!modalRef.current || !selectedPoint) return;
      const focusableElements = modalRef.current.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      const firstElement = focusableElements[0] as HTMLElement;
      const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

      if (e.key === "Tab") {
        if (e.shiftKey && document.activeElement === firstElement) {
          e.preventDefault();
          lastElement.focus();
        } else if (!e.shiftKey && document.activeElement === lastElement) {
          e.preventDefault();
          firstElement.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedPoint]);

  // Fetch routes from API
  const fetchRoutes = useCallback(async () => {
    setLoading(true);
    const token = getAuthToken();

    if (!token) {
      setError("No authorization token found. Please log in again.");
      setLoading(false);
      return;
    }

    try {
      const schoolId = localStorage.getItem("schoolId") || "AC0F0001";
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;
      if (!API_BASE_URL) {
        throw new Error("API base URL is not configured");
      }

      const response = await fetch(`${API_BASE_URL}/route/school/${schoolId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          setError("Authentication failed. Please log in again.");
          localStorage.removeItem("adminToken");
          return;
        }
        const errorData: ApiError = await response.json();
        throw new Error(errorData.message || `Failed to fetch routes: ${response.statusText}`);
      }

      const data: Route[] = await response.json();

      const validRoutes = data.filter((route) =>
        route.routePoints.some(
          (point) => isValidCoordinate(point.latitude) && isValidCoordinate(point.longitude)
        )
      );

      setRoutes(validRoutes);
      setVisibleRoutes(validRoutes.map(route => route.smRouteId)); // Initially show all routes
      setAllRoutesVisible(true); // Initialize "All" checkbox as checked
      const foundSchoolPoint = findSchoolPoint(validRoutes);
      setSchoolPoint(foundSchoolPoint);

      if (foundSchoolPoint && isValidCoordinate(foundSchoolPoint.latitude) && isValidCoordinate(foundSchoolPoint.longitude)) {
        setMapCenter({
          lat: parseCoordinate(foundSchoolPoint.latitude),
          lng: parseCoordinate(foundSchoolPoint.longitude),
        });
      } else if (validRoutes.length > 0 && validRoutes[0].routePoints.length > 0) {
        const firstPoint = validRoutes[0].routePoints[0];
        setMapCenter({
          lat: parseCoordinate(firstPoint.latitude),
          lng: parseCoordinate(firstPoint.longitude),
        });
      } else {
        setMapCenter(DEFAULT_CENTER);
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "An unexpected error occurred";
      setError(message);
      console.error("Route fetch error:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Calculate directions for all routes
  useEffect(() => {
    if (isLoaded && routes.length > 0) {
      const calculateDirections = async () => {
        const directionsPromises = routes.map(async (route) => {
          const validPoints = route.routePoints
            .filter((point) => isValidCoordinate(point.latitude) && isValidCoordinate(point.longitude))
            .sort((a, b) => a.seqOrder - b.seqOrder);

          if (validPoints.length < 2) {
            return { routeId: route.smRouteId, directions: null };
          }

          try {
            const directionsService = new google.maps.DirectionsService();

            const waypoints = validPoints.slice(0, -1).map((point) => ({
              location: new google.maps.LatLng(
                parseCoordinate(point.latitude),
                parseCoordinate(point.longitude)
              ),
              stopover: true,
            }));

            const result = await new Promise<google.maps.DirectionsResult>((resolve, reject) => {
              directionsService.route(
                {
                  origin: new google.maps.LatLng(
                    parseCoordinate(validPoints[0].latitude),
                    parseCoordinate(validPoints[0].longitude)
                  ),
                  destination: new google.maps.LatLng(
                    parseCoordinate(validPoints[validPoints.length - 1].latitude),
                    parseCoordinate(validPoints[validPoints.length - 1].longitude)
                  ),
                  waypoints,
                  travelMode: google.maps.TravelMode.DRIVING,
                  optimizeWaypoints: false,
                },
                (result, status) => {
                  if (status === google.maps.DirectionsStatus.OK && result) {
                    resolve(result);
                  } else {
                    reject(new Error(`Directions request failed: ${status}`));
                  }
                }
              );
            });

            return { routeId: route.smRouteId, directions: result };
          } catch (error) {
            console.error(`Error calculating directions for route ${route.routeName}:`, error);
            return { routeId: route.smRouteId, directions: null };
          }
        });

        try {
          const directionsResults = await Promise.all(directionsPromises);
          setRouteDirections(directionsResults);
        } catch (error) {
          console.error("Error calculating directions:", error);
        }
      };

      calculateDirections();
    }
  }, [isLoaded, routes]);

  useEffect(() => {
    fetchRoutes();
  }, [fetchRoutes]);

  // Function to get all route points from visible routes
  const getAllRoutePoints = (): RoutePoint[] => {
    const routePoints = routes
      .filter(route => visibleRoutes.includes(route.smRouteId))
      .flatMap((route) => route.routePoints)
      .filter((point) => isValidCoordinate(point.latitude) && isValidCoordinate(point.longitude));
    
    // Always include school point if it exists
    if (schoolPoint && isValidCoordinate(schoolPoint.latitude) && isValidCoordinate(schoolPoint.longitude)) {
      const schoolExists = routePoints.some(point => 
        point.latitude === schoolPoint.latitude && 
        point.longitude === schoolPoint.longitude
      );
      if (!schoolExists) {
        routePoints.push(schoolPoint);
      }
    }
    
    return routePoints;
  };

  // Calculate text size based on zoom level
  const getMarkerTextSize = () => {
    if (zoomLevel >= 15) return "14px";
    if (zoomLevel >= 13) return "12px";
    return "10px";
  };

  if (loadError) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-100" role="alert">
        <div className="text-center p-6 bg-white rounded-lg shadow-md">
          <p className="text-red-500 font-semibold">Google Maps API Error</p>
          <p className="text-gray-600">{loadError.message}</p>
        </div>
      </div>
    );
  }

  if (!isLoaded || loading) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-100" role="status">
        <div className="flex items-center space-x-2">
          <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-blue-500"></div>
          <span className="text-gray-600 font-medium">Loading Map...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-100" role="alert">
        <div className="text-center p-6 bg-white rounded-lg shadow-md">
          <p className="text-red-500 font-semibold">{error}</p>
          {error.includes("Authentication") && (
            <button
              onClick={() => (window.location.href = "/login")}
              className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
            >
              Login
            </button>
          )}
        </div>
      </div>
    );
  }

  if (routes.length === 0) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-100" role="status">
        <div className="text-center p-6 bg-white rounded-lg shadow-md">
          <p className="text-gray-600 font-medium">No valid routes available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full bg-gray-100">
      <GoogleMap
        mapContainerStyle={mapContainerStyle}
        center={
          selectedPoint &&
          isValidCoordinate(selectedPoint.latitude) &&
          isValidCoordinate(selectedPoint.longitude)
            ? {
                lat: parseCoordinate(selectedPoint.latitude),
                lng: parseCoordinate(selectedPoint.longitude),
              }
            : mapCenter
        }
        zoom={zoomLevel}
        options={{
          mapTypeControl: true,
          streetViewControl: false,
          fullscreenControl: true,
          styles: [
            {
              featureType: "poi",
              elementType: "labels",
              stylers: [{ visibility: "off" }],
            },
            {
              featureType: "transit",
              elementType: "labels",
              stylers: [{ visibility: "off" }],
            },
            {
              featureType: "all",
              elementType: "labels.text",
              stylers: [{ visibility: "simplified" }],
            },
          ],
        }}
        onLoad={(map) => {
          mapRef.current = map;
        }}
        onZoomChanged={() => {
          if (mapRef.current) {
            setZoomLevel(mapRef.current.getZoom() || 12);
          }
        }}
      >
        {routeDirections
          .filter((routeDir) => visibleRoutes.includes(routeDir.routeId))
          .map((routeDir, index) => {
            if (!routeDir.directions) return null;

            return (
              <DirectionsRenderer
                key={routeDir.routeId}
                directions={routeDir.directions}
                options={{
                  polylineOptions: {
                    strokeColor: ROUTE_COLORS[index % ROUTE_COLORS.length],
                    strokeWeight: 5,
                    zIndex: 10 + index,
                    strokeOpacity: 0.85,
                  },
                  suppressMarkers: true,
                  preserveViewport: true,
                }}
              />
            );
          })}

        {getAllRoutePoints().map((point) => {
          const isSchool = schoolPoint && 
            point.latitude === schoolPoint.latitude && 
            point.longitude === schoolPoint.longitude;

          return (
            <Marker
              key={`${point.smRoutePointId}-${point.id}`}
              position={{
                lat: parseCoordinate(point.latitude),
                lng: parseCoordinate(point.longitude),
              }}
              onClick={() => setSelectedPoint(point)}
              icon={{
                url: isSchool ? "/assets/school2.png" : "/assets/map.png",
                scaledSize: new google.maps.Size(isSchool ? 56 : 32, isSchool ? 56 : 32),
              }}
              label={isSchool ? undefined : {
                text: point.routePointName || `Point ${point.seqOrder}`,
                color: "#1F2937",
                fontSize: getMarkerTextSize(),
                fontWeight: "normal",
                className: "marker-label bg-white bg-opacity-80 px-2 py-1 rounded",
              }}
              zIndex={isSchool ? 1000 : 100}
              animation={isSchool ? google.maps.Animation.BOUNCE : undefined}
              aria-label={`Route point: ${point.routePointName || `Point ${point.seqOrder}`}${isSchool ? " (School)" : ""}`}
            />
          );
        })}
      </GoogleMap>

      {/* Route legend with checkboxes */}
      <div
        className="absolute bottom-6 left-6 bg-white p-4 rounded-xl shadow-lg max-w-sm transform transition-all duration-300 hover:shadow-xl"
        role="region"
        aria-label="Route legend"
      >
        <h3 className="text-lg font-semibold text-gray-800 mb-3">Route Legend</h3>
        <div className="space-y-2 max-h-48 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="route-all"
              checked={allRoutesVisible}
              onChange={handleAllRoutesToggle}
              className="h-4 w-4 text-blue-500 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="route-all" className="text-sm text-gray-700 font-medium cursor-pointer">
              All Routes
            </label>
          </div>
          {routes.map((route, index) => (
            <div key={route.smRouteId} className="flex items-center space-x-2">
              <input
                type="checkbox"
                id={`route-${route.smRouteId}`}
                checked={visibleRoutes.includes(route.smRouteId)}
                onChange={() => handleRouteToggle(route.smRouteId)}
                className="h-4 w-4 text-blue-500 focus:ring-blue-500 border-gray-300 rounded"
              />
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: ROUTE_COLORS[index % ROUTE_COLORS.length] }}
              ></div>
              <label htmlFor={`route-${route.smRouteId}`} className="text-sm text-gray-700 truncate cursor-pointer">
                {route.routeName}
              </label>
            </div>
          ))}
        </div>
      </div>

      {selectedPoint && (
        <div
          ref={modalRef}
          className="absolute top-6 right-6 w-80 bg-white rounded-xl shadow-xl p-5 transform transition-all duration-300 animate-in fade-in zoom-in-95"
          role="dialog"
          aria-labelledby="route-point-title"
          aria-modal="true"
        >
          <div className="flex justify-between items-center mb-4">
            <h3 id="route-point-title" className="text-lg font-semibold text-gray-800 flex items-center">
              <MapPin className="w-5 h-5 mr-2 text-blue-500" />
              Point Details
            </h3>
            <button
              onClick={() => setSelectedPoint(null)}
              className="p-1 text-gray-500 hover:text-gray-700 rounded-full hover:bg-gray-100 transition-colors"
              aria-label="Close route point details"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="space-y-3 text-sm text-gray-600">
            <div className="flex justify-between">
              <span className="font-medium">Name:</span>
              <span>{selectedPoint.routePointName || "N/A"}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-medium">Coordinates:</span>
              <span>{`${selectedPoint.latitude}, ${selectedPoint.longitude}`}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-medium">Sequence:</span>
              <span>{selectedPoint.seqOrder}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-medium">Status:</span>
              <span className={`font-medium ${selectedPoint.status ? "text-green-500" : "text-red-500"}`}>
                {selectedPoint.status ? "Active" : "Inactive"}
              </span>
            </div>
            {schoolPoint && selectedPoint.latitude === schoolPoint.latitude && selectedPoint.longitude === schoolPoint.longitude && (
              <div className="flex justify-between">
                <span className="font-medium">Type:</span>
                <span className="text-blue-500 font-medium">School</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}