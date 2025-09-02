"use client";

import { useState, useEffect } from "react";
import { getToken } from "@/lib/token";
// import { Label } from "@/components/ui/label";

interface RouteSelectProps {
  schoolId: string;
  value: number;
  onChange: (value: number) => void;
}

export function RouteSelect({ schoolId, value, onChange }: RouteSelectProps) {
  const [routes, setRoutes] = useState<{ id: number; routeName: string }[]>([]);

  useEffect(() => {
    if (!schoolId) {
      setRoutes([]);
      return;
    }
    console.log(schoolId);
    // Fetch routes based on school ID
    const fetchRoutes = async () => {
      try {
        const token = getToken();
        if (!token) {
          alert("Please log in again.");
          return;
        }

        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_BASE_URL}/route/school/${schoolId}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch routes");
        }

        const data = await response.json();
        console.log(data);
        const routeList = data.map((route: { id: number; routeName: string }) => ({
          id: route.id,
          routeName: route.routeName,
        }));
        console.log(routeList);
        setRoutes(routeList);
      } catch (error) {
        console.error("Error fetching routes:", error);
      }
    };

    fetchRoutes();
  }, [schoolId]);

  return (
    <div className="space-y-2">
      <label htmlFor="routeId" className="text-gray-300">
        Route ID:
      </label>
      <select
        id="routeId"
        name="routeId"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        required
        className=" h-9 w-full p-0.5 text-white bg-gray-800/50 border border-gray-700 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition duration-200 ease-in-out"
      >
        <option value={0} disabled>
          Select Route ID
        </option>
        {routes.map((route) => (
          <option
            key={route.id}
            value={route.id}
            className="bg-gray-800/50 hover:bg-gray-700"
          >
            {route.routeName}
          </option>
        ))}
      </select>
    </div>
  );
}
