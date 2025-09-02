"use client";

import { useState, useEffect } from "react";
import { Label } from "@/components/ui/label";
// import { Input } from "@/components/ui/input";
import { getToken } from "@/lib/token";

interface SchoolSelectProps {
  value: string;
  onChange: (value: string) => void;
}

export function SchoolSelect({ value, onChange }: SchoolSelectProps) {
  const [schools, setSchools] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    // Fetch schools from the API on component mount
    const fetchSchools = async () => {
      try {
        const token = getToken();
        if (!token) {
          alert("Please log in again.");
          return;
        }

        const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/school/mine`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error("Failed to fetch schools");
        }

        const data = await response.json();
        const schoolList = data.map((school: { id: string; name: string }) => ({
          id: school.id,
          name: school.name,
        }));
        setSchools(schoolList);
      } catch (error) {
        console.error("Error fetching schools:", error);
      }
    };

    fetchSchools();
  }, []);

  return (
    <div className="felx space-y-2">
      <Label htmlFor="schoolId" className="text-gray-300">School:</Label>
      <select
        id="schoolId"
        name="schoolId"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        className=" h-9 w-full p-0.5 text-white bg-gray-800/50 border border-gray-700 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition duration-200 ease-in-out"
      >
        <option value="" disabled>Select School</option>
        {schools.map((school) => (
          <option key={school.id} value={school.id} className="bg-gray-800 ">
            {school.name}
          </option>
        ))}
      </select>
    </div>
  );
}
