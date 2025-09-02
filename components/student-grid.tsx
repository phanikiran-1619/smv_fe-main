"use client";
import React, { useEffect, useState } from "react";
import { getParentToken } from "@/lib/parent_token";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { setRouteId } from "@/lib/routeStorage";

type Student = {
  id: number;
  firstName: string;
  lastName: string;
  age: number;
  gender: string;
  latitude: string;
  longitude: string;
  routeId: string;
};

export function StudentGrid() {
  const router = useRouter();
  const [students, setStudents] = useState<Student[]>([]);
  const [trackingStudentId, setTrackingStudentId] = useState<number | null>(null);

  useEffect(() => {
    const fetchStudents = async () => {
      const token = getParentToken();
    
      if (!token) {
        console.error("No token found. Redirecting to login...");
        router.push("/login");
        return;
      }
    
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/parent/student`, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Client-Type": "web",
          },
        });
    
        if (!response.ok) {
          throw new Error("Failed to fetch students");
        }
    
        const data = await response.json();
        console.log("Fetched Students:", data);
        data.forEach((student: Student) => {
          console.log(`Student: ${student.firstName}, Gender: ${student.gender}`);
        });
        setStudents(data);
        setRouteId(data[0]?.routeId);
      } catch (error) {
        console.error("Error fetching students:", error);
      }
    };    

    fetchStudents();
  }, [router]);

  const handleSelect = (student: Student) => {
    setTrackingStudentId(student.id);
    console.log("Student Route ID:", student.routeId);
    setRouteId(student.routeId);
    setTimeout(() => {
      router.push(`/Maprequest?routeId=${student.routeId}`);
    }, 500); // Small delay to show "Tracking..." state
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {students.map((student) => (
        <Card
          key={student.id}
          className="relative bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700 rounded-xl shadow-lg transition-all duration-300 group hover:shadow-xl hover:shadow-yellow-400/40 hover:-translate-y-1 overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-yellow-400/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          <div className="relative flex flex-col items-center space-y-4 p-6">
            <div className="relative w-28 h-28 rounded-full overflow-hidden border-4 border-yellow-400/50 shadow-lg shadow-yellow-400/20">
              <img
                src={`/assets/${student.gender.toLowerCase() === "female" ? "girl.jpg" : "boy.jpg"}`}
                alt={`${student.firstName} ${student.lastName}`}
                className="object-cover w-full h-full"
                onError={(e) => {
                  console.error(`Failed to load image for ${student.firstName}, gender: ${student.gender}`);
                  e.currentTarget.src = "/assets/boy.jpg"; // Fallback image
                }}
              />
            </div>
            <div className="text-center space-y-1">
              <h3 className="font-bold text-xl text-white tracking-tight">{`${student.firstName} ${student.lastName}`}</h3>
              <p className="text-gray-300 text-sm">{`Age: ${student.age} | Gender: ${student.gender}`}</p>
              <p className="text-gray-400 text-xs italic">Route ID: {student.routeId}</p>
            </div>
            <Button
              onClick={() => handleSelect(student)}
              className="w-full bg-gradient-to-r from-yellow-400 to-yellow-500 text-black font-semibold py-2 rounded-lg hover:from-yellow-500 hover:to-yellow-600 hover:shadow-lg hover:shadow-yellow-400/50 transition-all duration-300"
              disabled={trackingStudentId === student.id}
            >
              {trackingStudentId === student.id ? "Tracking..." : "Track Student"}
            </Button>
          </div>
        </Card>
      ))}
    </div>
  );
}