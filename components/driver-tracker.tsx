"use client";

import { useState, useEffect, useCallback } from "react";
import { Phone, AlertCircle } from "lucide-react";
import { motion } from "framer-motion";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface User {
  id: number;
  username: string;
  phone: string;
  status: string;
}

interface Driver {
  id: number;
  firstName: string;
  lastName: string;
  user: User;
  routeId: number | null;
  schoolId: string;
  smDriverId: string;
}

export function DriverTracker() {
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const getAuthToken = (): { token: string | null; schoolId: string | null } => {
    try {
      return {
        token: localStorage.getItem("adminToken"),
        schoolId: localStorage.getItem("schoolId"),
      };
    } catch (error) {
      console.error("Error accessing localStorage:", error);
      return { token: null, schoolId: null };
    }
  };

  const fetchDrivers = useCallback(async () => {
    setLoading(true);
    const { token, schoolId } = getAuthToken();

    if (!token || !schoolId) {
      setError("Authentication failed. Please log in again.");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/driver/school/${schoolId}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            Accept: "*/*",
          },
        }
      );

      if (!response.ok) {
        if (response.status === 401) {
          setError("Authentication failed. Please log in again.");
          localStorage.removeItem("adminToken");
          localStorage.removeItem("schoolId");
          return;
        }
        throw new Error(`Failed to fetch drivers: ${response.statusText}`);
      }

      const data: Driver[] = await response.json();
      setDrivers(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred";
      setError(message);
      console.error("Driver fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDrivers();
  }, [fetchDrivers]);

  const handleDriverSelect = (value: string) => {
    const driver = drivers.find((d) => d.user.username === value);
    setSelectedDriver(driver || null);
  };

  const handleCall = (phone: string) => {
    window.open(`tel:${phone}`, "_self");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-700 text-lg text-gray-300 animate-pulse">
        Loading driver data...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-700 text-red-400 space-y-6">
        <AlertCircle className="w-16 h-16" />
        <p className="text-xl font-semibold text-center">{error}</p>
        {(error.includes("Authentication") || error.includes("school ID")) && (
          <Button
            onClick={() => (window.location.href = "/login")}
            className="bg-gradient-to-r from-yellow-500 to-orange-400 text-gray-900 font-bold px-8 py-3 rounded-xl shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300"
          >
            Login Again
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="py-12">
      <div className="container mx-auto px-4 max-w-4xl">
        {/* Driver Selection Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Card className="mb-8 shadow-2xl border-0 bg-gray-800/90 backdrop-blur-md rounded-2xl overflow-hidden">
            <CardHeader className="bg-gradient-to-r from-yellow-500 to-orange-400 text-gray-900 p-6">
              <CardTitle className="text-2xl font-bold">Select Driver</CardTitle>
            </CardHeader>
            <CardContent className="p-8">
              <div className="space-y-4">
                <label
                  htmlFor="driver-select"
                  className="text-lg font-semibold text-gray-200"
                >
                  Choose Driver
                </label>
                <Select
                  onValueChange={handleDriverSelect}
                  value={selectedDriver?.user.username || ""}
                >
                  <SelectTrigger className="w-full h-14 bg-gray-700 border-2 border-gray-600 focus:ring-4 focus:ring-yellow-400/30 focus:border-yellow-400 text-lg rounded-xl shadow-sm text-gray-200">
                    <SelectValue placeholder="Select a driver..." />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-800 border-0 rounded-xl shadow-2xl text-gray-200">
                    {drivers.map((driver) => (
                      <SelectItem
                        key={driver.smDriverId}
                        value={driver.user.username}
                        className="text-lg py-3 hover:bg-yellow-500/20 hover:text-yellow-300 rounded-lg cursor-pointer"
                      >
                        {driver.firstName} {driver.lastName} - Route {driver.routeId ?? "Not Assigned"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Driver Details Card */}
        {selectedDriver && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <Card className="shadow-2xl border-0 bg-gray-800/90 backdrop-blur-md rounded-2xl overflow-hidden">
              <CardHeader className="bg-gradient-to-r from-gray-900 to-gray-800 p-8">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <CardTitle className="text-3xl font-bold text-gray-100">
                      {selectedDriver.firstName} {selectedDriver.lastName}
                    </CardTitle>
                    <p className="text-gray-400 mt-1">Driver ID: {selectedDriver.smDriverId}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-gray-400 font-medium">Status:</span>
                    <div
                      className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-semibold ${
                        selectedDriver.user.status === "Active"
                          ? "bg-green-500 text-white"
                          : "bg-red-500 text-white"
                      }`}
                    >
                      <div
                        className={`w-2 h-2 rounded-full mr-2 ${
                          selectedDriver.user.status === "Active"
                            ? "bg-white animate-pulse"
                            : "bg-white"
                        }`}
                      ></div>
                      {selectedDriver.user.status}
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-8">
                <div className="space-y-4 text-gray-300">
                  <p>
                    <span className="font-semibold text-gray-200">Username:</span>{" "}
                    {selectedDriver.user.username}
                  </p>
                  <p className="flex items-center gap-2">
                    <span className="font-semibold text-gray-200">Phone:</span>{" "}
                    {selectedDriver.user.phone}
                    <Phone
                      className="w-5 h-5 text-yellow-400 cursor-pointer hover:text-yellow-300 transition-colors"
                      onClick={() => handleCall(selectedDriver.user.phone)}
                    />
                  </p>
                  <p>
                    <span className="font-semibold text-gray-200">Route:</span>{" "}
                    {selectedDriver.routeId ?? "Not Assigned"}
                  </p>
                </div>
                <Button
                  className="mt-6 w-full sm:w-auto bg-gradient-to-r from-green-500 to-green-600 text-white hover:from-green-600 hover:to-green-700 font-bold px-8 py-3 rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
                  onClick={() => handleCall(selectedDriver.user.phone)}
                >
                  <Phone className="w-5 h-5 mr-2" /> Call Driver
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Empty State */}
        {!selectedDriver && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Card className="shadow-2xl border-0 bg-gray-800/90 backdrop-blur-md rounded-2xl">
              <CardContent className="p-12 text-center">
                <h3 className="text-2xl font-semibold text-gray-200 mb-3">Select a Driver</h3>
                <p className="text-gray-400 max-w-md mx-auto">
                  Choose a driver from the dropdown above to view their details and contact information.
                </p>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  );
}