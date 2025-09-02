"use client";

import { NavigationBar } from "@/components/navigation-bar";
import { useState, useRef, useEffect } from "react";

interface School {
  id: string;
  name: string;
}

interface Student {
  smStudentId: string;
  firstName: string;
}

interface Route {
  smRouteId: string;
  name: string;
}

interface ApiRoute {
  smRouteId: string;
  routeName: string;
}

export default function ImageUploadPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);
  const [successNotification, setSuccessNotification] = useState(false);
  const [schoolId, setSchoolId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [routeId, setRouteId] = useState("");
  const command = "detect";
  const [devId, setDevId] = useState("");
  const [vehNum, setVehNum] = useState("");
  const [detectType, setDetectType] = useState("");
  const reserve = "1";
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});
  const [schools, setSchools] = useState<School[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [schoolSearch, setSchoolSearch] = useState("");
  const [studentSearch, setStudentSearch] = useState("");
  const [routeSearch, setRouteSearch] = useState("");
  const [isSchoolOpen, setIsSchoolOpen] = useState(false);
  const [isStudentOpen, setIsStudentOpen] = useState(false);
  const [isRouteOpen, setIsRouteOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const allowedTypes = ["image/jpeg", "image/png"];
  const maxFiles = 2;

  // Fetch schools on component mount
  useEffect(() => {
    const fetchSchools = async () => {
      const token = localStorage.getItem("adminToken");
      if (!token) {
        setUploadMessage("Authentication token not found. Please log in again.");
        return;
      }

      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_BASE_URL}/school`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch schools");
        }

        const data: School[] = await response.json();
        setSchools(data);
      } catch {
        setUploadMessage("Failed to load schools. Please try again.");
      }
    };

    fetchSchools();
  }, []);

  // Fetch students and routes when schoolId changes
  useEffect(() => {
    if (!schoolId) {
      setStudents([]);
      setStudentId("");
      setRoutes([]);
      setRouteId("");
      return;
    }

    const fetchStudents = async () => {
      const token = localStorage.getItem("adminToken");
      if (!token) {
        setUploadMessage("Authentication token not found. Please log in again.");
        return;
      }

      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_BASE_URL}/student/school?schoolId=${encodeURIComponent(
            schoolId
          )}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch students");
        }

        const data: Student[] = await response.json();
        setStudents(data);
      } catch {
        setUploadMessage("Failed to load students. Please try again.");
        setStudents([]);
      }
    };

    const fetchRoutes = async () => {
      const token = localStorage.getItem("adminToken");
      if (!token) {
        setUploadMessage("Authentication token not found. Please log in again.");
        return;
      }

      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_BASE_URL}/route/school/${encodeURIComponent(
            schoolId
          )}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch routes");
        }

        const data: ApiRoute[] = await response.json();
        const formattedRoutes: Route[] = data.map((route) => ({
          smRouteId: route.smRouteId,
          name: route.routeName,
        }));
        setRoutes(formattedRoutes);
      } catch {
        setUploadMessage("Failed to load routes. Please try again.");
        setRoutes([]);
      }
    };

    fetchStudents();
    fetchRoutes();
  }, [schoolId]);

  const validateFileType = (file: File): boolean => {
    return allowedTypes.includes(file.type);
  };

  const validateForm = (): boolean => {
    const errors: { [key: string]: string } = {};
    if (!schoolId.trim()) {
      errors.schoolId = "School ID is required";
    }
    if (!studentId.trim()) {
      errors.studentId = "Student ID is required";
    }
    if (!routeId.trim()) {
      errors.routeId = "Route ID is required";
    }
    if (!devId.trim()) {
      errors.devId = "Device ID is required";
    } else if (!/^[A-Za-z0-9-]+$/.test(devId)) {
      errors.devId = "Device ID must be alphanumeric with hyphens only";
    }
    if (!vehNum.trim()) {
      errors.vehNum = "Vehicle Number is required";
    } else if (!/^[A-Za-z0-9]+$/.test(vehNum)) {
      errors.vehNum = "Vehicle Number must be alphanumeric";
    }
    if (!detectType.trim()) {
      errors.detectType = "Detect Type is required";
    } else if (!/^[0-9]+$/.test(detectType)) {
      errors.detectType = "Detect Type must be numeric";
    }
    if (uploadedFiles.length !== maxFiles) {
      errors.file = `Exactly ${maxFiles} images required`;
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      const newFiles = Array.from(files).filter(validateFileType);
      if (newFiles.length + uploadedFiles.length > maxFiles) {
        setUploadMessage(`You can upload a maximum of ${maxFiles} images.`);
        return;
      }
      if (newFiles.length < files.length) {
        setUploadMessage("Some files were rejected. Only JPG and PNG files are allowed.");
      }
      setUploadedFiles([...uploadedFiles, ...newFiles]);
      setUploadMessage(null);
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const files = event.dataTransfer.files;
    if (files && files.length > 0) {
      const newFiles = Array.from(files).filter(validateFileType);
      if (newFiles.length + uploadedFiles.length > maxFiles) {
        setUploadMessage(`You can upload a maximum of ${maxFiles} images.`);
        return;
      }
      if (newFiles.length < files.length) {
        setUploadMessage("Some files were rejected. Only JPG and PNG files are allowed.");
      }
      setUploadedFiles([...uploadedFiles, ...newFiles]);
      setUploadMessage(null);
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const removeFile = (index: number) => {
    setUploadedFiles(uploadedFiles.filter((_, i) => i !== index));
    setUploadMessage(null);
  };

  const handleUpload = async () => {
    if (!validateForm()) return;

    const token = localStorage.getItem("adminToken");
    if (!token) {
      setUploadMessage("Authentication token not found. Please log in again.");
      return;
    }

    setIsLoading(true);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append("schoolId", schoolId);
    formData.append("studentId", studentId);
    formData.append("routeId", routeId); // Sending only smRouteId
    formData.append("command", command);
    formData.append("devId", devId);
    formData.append("vehNum", vehNum);
    formData.append("detectType", detectType);
    formData.append("reserve", reserve);
    uploadedFiles.forEach((file) => {
      formData.append("file", file);
    });

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/images/upload`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error(
            "Unauthorized: Invalid or expired token. Please log in again."
          );
        } else if (response.status === 500) {
          throw new Error(
            "Server error: The server encountered an issue. Please try again later or contact support."
          );
        }
        throw new Error(`Upload failed with status ${response.status}`);
      }

      setSuccessNotification(true);
      setTimeout(() => setSuccessNotification(false), 3000);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Upload failed. Please try again.";
      setUploadMessage(message);
    } finally {
      setIsLoading(false);
      setUploadedFiles([]);
      setUploadProgress(0);
      setSchoolId("");
      setStudentId("");
      setRouteId("");
      setDevId("");
      setVehNum("");
      setDetectType("");
      setFormErrors({});
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 relative overflow-hidden">
      <NavigationBar />
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute w-full h-full bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAwIiBoZWlnaHQ9IjEwMDAiPjxkZWZzPjxmaWx0ZXIgaWQ9ImEiIHg9IjAiIHk9IjAiPjxmZVR1cmJ1bGVuY2UgdHlwZT0iZnJhY3RhbE5vaXNlIiBiYXNlRnJlcXVlbmN5PSIuNyIgbnVtT2N0YXZlcz0iMSIgc3RpdGNoVGlsZXM9InN0aXRjaCIvPjxGZVNwZWN1bGFyTGlnaHRpbmcgaW5wdXRUZXh0dXJlPSJzb3VyY2VHcmFwaGljIiBsaWdodENvbG9yPSIjZmZmIiBzdXJmYWNlU2NhbGU9IjEiIHNwZWN1bGFyQ29uc3RhbnQ9IjEiIHNwZWN1bGFyRXhwb25lbnQ9IjEwIiB4PSIwJSIgeT0iMCUiIHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiLz48L2ZpbHRlcj48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMDAiIGhlaWdodD0iMTAwMCIgZmlsbD0iIzAwMCIgZmlsdGVyPSJ1cmwoI2EpIiBvcGFjaXR5PSIwLjMiLz48L3N2Zz4=')] opacity-20 animate-twinkle"></div>
      </div>
      <div className="container mx-auto px-6 py-20 relative z-10">
        <h1 className="text-5xl font-bold text-center text-yellow-400 mb-12 tracking-wide">
          Student Media Upload
        </h1>

        {isLoading && (
          <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50">
            <div className="flex flex-col items-center">
              <div className="relative w-20 h-20">
                <svg
                  width="80"
                  height="80"
                  viewBox="0 0 80 80"
                  className="absolute animate-spin"
                >
                  <circle
                    cx="40"
                    cy="40"
                    r="35"
                    fill="none"
                    stroke="url(#loaderGradient)"
                    strokeWidth="10"
                    strokeDasharray="180 120"
                    strokeDashoffset="0"
                  />
                  <defs>
                    <linearGradient
                      id="loaderGradient"
                      x1="0"
                      y1="0"
                      x2="80"
                      y2="80"
                      gradientUnits="userSpaceOnUse"
                    >
                      <stop stopColor="#FFD700" />
                      <stop offset="1" stopColor="#F59E0B" />
                    </linearGradient>
                  </defs>
                </svg>
                <svg
                  width="40"
                  height="40"
                  viewBox="0 0 40 40"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2"
                >
                  <rect x="8" y="6" width="24" height="24" rx="3" fill="#2D3748" />
                  <rect x="10" y="4" width="20" height="3" fill="#F59E0B" />
                  <rect x="10" y="8" width="20" height="10" fill="#FFD700" />
                  <rect x="20" y="8" width="1" height="10" fill="#2D3748" />
                  <circle cx="12" cy="24" r="2.5" fill="#F59E0B" />
                  <circle cx="28" cy="24" r="2.5" fill="#F59E0B" />
                  <circle cx="12" cy="34" r="3.5" fill="#F59E0B" />
                  <circle cx="28" cy="34" r="3.5" fill="#F59E0B" />
                </svg>
              </div>
              <p className="mt-6 text-yellow-400 text-xl font-semibold animate-pulse">
                Processing Upload...
              </p>
            </div>
          </div>
        )}

        {successNotification && (
          <div className="fixed inset-0 flex items-center justify-center z-50">
            <div className="bg-green-500 text-white p-6 rounded-lg shadow-lg text-center animate-fade-in-out">
              Upload completed successfully!
            </div>
          </div>
        )}

        <div className="max-w-4xl mx-auto bg-gray-800/50 backdrop-blur-lg rounded-2xl shadow-2xl p-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h2 className="text-2xl font-semibold text-yellow-400 mb-6">
                Student Information
              </h2>
              <div className="space-y-6">
                <div>
                  <label
                    htmlFor="schoolId"
                    className="block text-sm font-medium text-gray-300"
                  >
                    School
                  </label>
                  <div className="relative">
                    <div
                      className={`mt-1 w-full px-4 py-3 bg-gray-700 border ${
                        formErrors.schoolId ? "border-red-500" : "border-gray-600"
                      } rounded-lg text-white focus-within:ring-2 focus-within:ring-yellow-400 transition-all duration-300 cursor-pointer hover:bg-gray-600 ${
                        isSchoolOpen ? "rounded-b-none" : ""
                      }`}
                      onClick={() => setIsSchoolOpen(!isSchoolOpen)}
                    >
                      {schoolId
                        ? schools.find((s) => s.id === schoolId)?.name || "Select a School"
                        : "Select a School"}
                      <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-yellow-400">
                        ▼
                      </span>
                    </div>
                    {isSchoolOpen && (
                      <div className="absolute z-10 w-full mt-1 bg-gray-700 border border-gray-600 rounded-b-lg shadow-lg">
                        <input
                          type="text"
                          value={schoolSearch}
                          onChange={(e) => setSchoolSearch(e.target.value)}
                          placeholder="Search School..."
                          className="w-full px-4 py-2 bg-gray-700 text-white focus:outline-none border-b border-gray-600"
                          autoFocus
                        />
                        <div className="max-h-48 overflow-y-auto">
                          {schools
                            .filter(
                              (school) =>
                                school.id.includes(schoolSearch) ||
                                school.name
                                  .toLowerCase()
                                  .includes(schoolSearch.toLowerCase())
                            )
                            .map((school) => (
                              <div
                                key={school.id}
                                className="px-4 py-2 text-white hover:bg-yellow-500/20 cursor-pointer transition-colors duration-200"
                                onClick={() => {
                                  setSchoolId(school.id);
                                  setSchoolSearch("");
                                  setIsSchoolOpen(false);
                                }}
                              >
                                {school.id} - {school.name}
                              </div>
                            ))}
                        </div>
                      </div>
                    )}
                  </div>
                  {formErrors.schoolId && (
                    <p className="mt-1 text-red-500 text-sm">
                      {formErrors.schoolId}
                    </p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="studentId"
                    className="block text-sm font-medium text-gray-300"
                  >
                    Student
                  </label>
                  <div className="relative">
                    <div
                      className={`mt-1 w-full px-4 py-3 bg-gray-700 border ${
                        formErrors.studentId ? "border-red-500" : "border-gray-600"
                      } rounded-lg text-white focus-within:ring-2 focus-within:ring-yellow-400 transition-all duration-300 cursor-pointer hover:bg-gray-600 ${
                        isStudentOpen ? "rounded-b-none" : ""
                      }`}
                      onClick={() => setIsStudentOpen(!isStudentOpen)}
                    >
                      {studentId
                        ? students.find((s) => s.smStudentId === studentId)
                            ?.firstName || "Select a Student"
                        : "Select a Student"}
                      <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-yellow-400">
                        ▼
                      </span>
                    </div>
                    {isStudentOpen && (
                      <div className="absolute z-10 w-full mt-1 bg-gray-700 border border-gray-600 rounded-b-lg shadow-lg">
                        <input
                          type="text"
                          value={studentSearch}
                          onChange={(e) => setStudentSearch(e.target.value)}
                          placeholder="Search Student..."
                          className="w-full px-4 py-2 bg-gray-700 text-white focus:outline-none border-b border-gray-600"
                          autoFocus
                        />
                        <div className="max-h-48 overflow-y-auto">
                          {students
                            .filter(
                              (student) =>
                                student.smStudentId.includes(studentSearch) ||
                                student.firstName
                                  .toLowerCase()
                                  .includes(studentSearch.toLowerCase())
                            )
                            .map((student) => (
                              <div
                                key={student.smStudentId}
                                className="px-4 py-2 text-white hover:bg-yellow-500/20 cursor-pointer transition-colors duration-200"
                                onClick={() => {
                                  setStudentId(student.smStudentId);
                                  setStudentSearch("");
                                  setIsStudentOpen(false);
                                }}
                              >
                                {student.smStudentId} - {student.firstName}
                              </div>
                            ))}
                        </div>
                      </div>
                    )}
                  </div>
                  {formErrors.studentId && (
                    <p className="mt-1 text-red-500 text-sm">
                      {formErrors.studentId}
                    </p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="routeId"
                    className="block text-sm font-medium text-gray-300"
                  >
                    Route
                  </label>
                  <div className="relative">
                    <div
                      className={`mt-1 w-full px-4 py-3 bg-gray-700 border ${
                        formErrors.routeId ? "border-red-500" : "border-gray-600"
                      } rounded-lg text-white focus-within:ring-2 focus-within:ring-yellow-400 transition-all duration-300 cursor-pointer hover:bg-gray-600 ${
                        isRouteOpen ? "rounded-b-none" : ""
                      }`}
                      onClick={() => setIsRouteOpen(!isRouteOpen)}
                    >
                      {routeId
                        ? routes.find((r) => r.smRouteId === routeId)?.name ||
                          "Select a Route"
                        : "Select a Route"}
                      <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-yellow-400">
                        ▼
                      </span>
                    </div>
                    {isRouteOpen && (
                      <div className="absolute z-10 w-full mt-1 bg-gray-700 border border-gray-600 rounded-b-lg shadow-lg">
                        <input
                          type="text"
                          value={routeSearch}
                          onChange={(e) => setRouteSearch(e.target.value)}
                          placeholder="Search Route..."
                          className="w-full px-4 py-2 bg-gray-700 text-white focus:outline-none border-b border-gray-600"
                          autoFocus
                        />
                        <div className="max-h-48 overflow-y-auto">
                          {routes
                            .filter(
                              (route) =>
                                route.smRouteId.includes(routeSearch) ||
                                route.name
                                  .toLowerCase()
                                  .includes(routeSearch.toLowerCase())
                            )
                            .map((route) => (
                              <div
                                key={route.smRouteId}
                                className="px-4 py-2 text-white hover:bg-yellow-500/20 cursor-pointer transition-colors duration-200"
                                onClick={() => {
                                  setRouteId(route.smRouteId);
                                  setRouteSearch("");
                                  setIsRouteOpen(false);
                                }}
                              >
                                {route.smRouteId} - {route.name}
                              </div>
                            ))}
                        </div>
                      </div>
                    )}
                  </div>
                  {formErrors.routeId && (
                    <p className="mt-1 text-red-500 text-sm">
                      {formErrors.routeId}
                    </p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="devId"
                    className="block text-sm font-medium text-gray-300"
                  >
                    Device ID
                  </label>
                  <input
                    id="devId"
                    type="text"
                    value={devId}
                    onChange={(e) => setDevId(e.target.value)}
                    className={`mt-1 w-full px-4 py-3 bg-gray-700 border ${
                      formErrors.devId ? "border-red-500" : "border-gray-600"
                    } rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-yellow-400 transition-all duration-300`}
                    placeholder="Enter Device ID"
                  />
                  {formErrors.devId && (
                    <p className="mt-1 text-red-500 text-sm">{formErrors.devId}</p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="vehNum"
                    className="block text-sm font-medium text-gray-300"
                  >
                    Vehicle Number
                  </label>
                  <input
                    id="vehNum"
                    type="text"
                    value={vehNum}
                    onChange={(e) => setVehNum(e.target.value)}
                    className={`mt-1 w-full px-4 py-3 bg-gray-700 border ${
                      formErrors.vehNum ? "border-red-500" : "border-gray-600"
                    } rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-yellow-400 transition-all duration-300`}
                    placeholder="Enter Vehicle Number"
                  />
                  {formErrors.vehNum && (
                    <p className="mt-1 text-red-500 text-sm">
                      {formErrors.vehNum}
                    </p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="detectType"
                    className="block text-sm font-medium text-gray-300"
                  >
                    Detect Type
                  </label>
                  <input
                    id="detectType"
                    type="text"
                    value={detectType}
                    onChange={(e) => setDetectType(e.target.value)}
                    className={`mt-1 w-full px-4 py-3 bg-gray-700 border ${
                      formErrors.detectType ? "border-red-500" : "border-gray-600"
                    } rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-yellow-400 transition-all duration-300`}
                    placeholder="Enter Detect Type"
                  />
                  {formErrors.detectType && (
                    <p className="mt-1 text-red-500 text-sm">
                      {formErrors.detectType}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div>
              <h2 className="text-2xl font-semibold text-yellow-400 mb-6">
                Image Upload
              </h2>
              <div
                className="relative w-full h-64 bg-gray-700 rounded-xl border-4 border-dashed border-yellow-400/50 hover:border-yellow-400 transition-all duration-300 flex items-center justify-center cursor-pointer"
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onClick={triggerFileInput}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="image/jpeg,image/png"
                  multiple
                  className="hidden"
                />
                <div className="text-center">
                  <svg
                    className="w-12 h-12 text-yellow-400 mx-auto mb-4 animate-bounce"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M7 10V14H17V10H19V14C19 15.1 18.1 16 17 16H7C5.9 16 5 15.1 5 14V10H7ZM12 15L16 11H13V5H11V11H8L12 15Z"
                      fill="currentColor"
                    />
                    <path
                      d="M12 4C12.5523 4 13 4.44772 13 5V11H16L12 15L8 11H11V5C11 4.44772 11.4477 4 12 4Z"
                      fill="currentColor"
                    />
                  </svg>
                  <p className="text-white font-semibold">
                    Drag & Drop or Click to Upload
                  </p>
                  <p className="text-yellow-400/70 text-sm mt-2">
                    Exactly {maxFiles} images ({uploadedFiles.length}/{maxFiles}{" "}
                    selected)
                  </p>
                  <p className="text-yellow-400/70 text-sm">
                    JPG, PNG only
                  </p>
                </div>
              </div>
            </div>
          </div>

          {uploadMessage && (
            <p className="text-center text-yellow-400 mt-6 font-medium">
              {uploadMessage}
            </p>
          )}

          {uploadedFiles.length > 0 && (
            <div className="mt-12">
              <h2 className="text-2xl font-semibold text-yellow-400 mb-6 text-center">
                Image Preview
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {uploadedFiles.map((file, index) => (
                  <div key={index} className="relative group">
                    <img
                      src={URL.createObjectURL(file)}
                      alt={`Uploaded file ${index + 1}`}
                      className="w-full h-48 object-cover rounded-lg border-2 border-yellow-400/30 group-hover:border-yellow-400 transition-all duration-300"
                    />
                    <button
                      onClick={() => removeFile(index)}
                      className="absolute top-2 right-2 bg-yellow-500 text-gray-900 rounded-full w-8 h-8 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 hover:bg-yellow-400"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
              <div className="mt-8">
                <div className="w-full bg-gray-700 rounded-full h-3">
                  <div
                    className="bg-yellow-400 h-3 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  ></div>
                </div>
                <p className="text-yellow-400/70 text-sm mt-3 text-center">
                  Upload Progress: {uploadProgress}%
                </p>
              </div>
              <button
                onClick={handleUpload}
                disabled={
                  isLoading ||
                  uploadedFiles.length !== maxFiles ||
                  !schoolId ||
                  !studentId ||
                  !routeId ||
                  !devId ||
                  !vehNum ||
                  !detectType
                }
                className="mt-8 w-full bg-yellow-400 text-gray-900 font-semibold py-4 rounded-lg hover:bg-yellow-500 transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? "Uploading..." : "Confirm Upload"}
              </button>
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        @keyframes spin {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }
        @keyframes twinkle {
          0%,
          100% {
            opacity: 0.2;
          }
          50% {
            opacity: 0.4;
          }
        }
        @keyframes fade-in-out {
          0% { opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { opacity: 0; }
        }
        .animate-fade-in-out {
          animation: fade-in-out 3s ease-in-out;
        }
      `}</style>
    </div>
  );
}