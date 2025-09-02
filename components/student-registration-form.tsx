"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getToken } from "@/lib/token";
import { RouteSelect } from "@/components/ui/RouteSelect";
import * as XLSX from "xlsx";

type StudentData = {
  schoolId: string;
  parentId: number;
  firstName: string;
  lastName: string;
  age: string;
  gender: string;
  status: boolean;
  routeId: number;
  smStudentId: string;
  routePointId: number;
  seqOrder?: number;
};

type StudentExcelData = StudentData & {
  action: "register" | "update";
};

type Parent = {
  id: number;
  smParentId: string;
  firstName: string;
  lastName: string;
};

type RoutePoint = {
  id: number;
  routePointName: string;
  seqOrder: number;
  smRoutePointId: string;
};

interface ParentResponse {
  id: number;
  smParentId: string;
  firstName: string;
  lastName: string;
}

interface RoutePointResponse {
  id: number;
  routePointName: string;
  seqOrder: number;
  smRoutePointId: string;
}

interface RouteResponse {
  smRouteId: string;
}

export function StudentRegistrationForm() {
  const [schools, setSchools] = useState<{ id: string; name: string }[]>([]);
  const [parents, setParents] = useState<Parent[]>([]);
  const [routePoints, setRoutePoints] = useState<RoutePoint[]>([]);
  const [formData, setFormData] = useState<StudentData>({
    schoolId: "",
    parentId: 0,
    firstName: "",
    lastName: "",
    age: "",
    gender: "",
    status: true,
    routeId: 0,
    smStudentId: "",
    routePointId: 0,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPageLoading, setIsPageLoading] = useState(true); // New state for initial page loading
  const [excelError, setExcelError] = useState<string | null>(null);
  const [isUpdateMode, setIsUpdateMode] = useState(false);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof StudentData, string>>>({});

  // Initial page loading (e.g., token verification, fetch schools)
  useEffect(() => {
    const initializePage = async () => {
      try {
        const token = getToken();
        if (!token) {
          setAlertMessage("Please log in again.");
          setIsPageLoading(false);
          return;
        }

        // Fetch schools for the dropdown
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/school/mine`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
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
        setIsPageLoading(false); // Page is ready
      } catch (error) {
        console.error("Error initializing page:", error);
        setAlertMessage("Failed to load page data. Please try again.");
        setIsPageLoading(false);
      }
    };
    initializePage();
  }, []);

  // Fetch parents based on selected schoolId
  useEffect(() => {
    const fetchParents = async () => {
      if (!formData.schoolId) {
        setParents([]);
        return;
      }

      try {
        const token = getToken();
        if (!token) {
          setAlertMessage("Please log in again.");
          return;
        }

        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_BASE_URL}/parent/by-school?schoolId=${formData.schoolId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch parents");
        }

        const data: ParentResponse[] = await response.json();
        const parentList = data.map((parent) => ({
          id: parent.id,
          smParentId: parent.smParentId,
          firstName: parent.firstName,
          lastName: parent.lastName,
        }));
        setParents(parentList);
      } catch (error) {
        console.error("Error fetching parents:", error);
        setAlertMessage("Failed to fetch parents. Please try again.");
      }
    };

    fetchParents();
  }, [formData.schoolId]);

  // Fetch route points based on selected routeId
  useEffect(() => {
    const fetchRoutePoints = async () => {
      if (!formData.routeId) {
        setRoutePoints([]);
        return;
      }

      try {
        const token = getToken();
        if (!token) {
          setAlertMessage("Please log in again.");
          return;
        }

        const routeResponse = await fetch(
          `${process.env.NEXT_PUBLIC_API_BASE_URL}/route/${formData.routeId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!routeResponse.ok) {
          throw new Error("Failed to fetch route details");
        }

        const routeData: RouteResponse = await routeResponse.json();
        const smRouteId = routeData.smRouteId;

        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_BASE_URL}/route/smid/${smRouteId}/route-points`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch route points");
        }

        const data: RoutePointResponse[] = await response.json();
        const pointsList = data.map((point) => ({
          id: point.id,
          routePointName: point.routePointName,
          seqOrder: point.seqOrder,
          smRoutePointId: point.smRoutePointId,
        }));
        setRoutePoints(pointsList);
      } catch (error) {
        console.error("Error fetching route points:", error);
        setAlertMessage("Failed to fetch route points. Please try again.");
      }
    };

    fetchRoutePoints();
  }, [formData.routeId]);

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof StudentData, string>> = {};

    if (!isUpdateMode) {
      if (!formData.schoolId) {
        newErrors.schoolId = "Please select a school";
      }

      if (!formData.parentId || formData.parentId <= 0) {
        newErrors.parentId = "Please select a parent";
      }

      if (!formData.firstName || formData.firstName.length < 2) {
        newErrors.firstName = "First name must be at least 2 characters long";
      } else if (!/^[a-zA-Z]+$/.test(formData.firstName)) {
        newErrors.firstName = "First name must contain letters only";
      } else if (formData.firstName.length > 20) {
        newErrors.firstName = "First name must be 20 characters or less";
      }

      if (!formData.lastName || formData.lastName.length < 2) {
        newErrors.lastName = "Last name must be at least 2 characters long";
      } else if (!/^[a-zA-Z]+$/.test(formData.lastName)) {
        newErrors.lastName = "Last name must contain letters only";
      } else if (formData.lastName.length > 20) {
        newErrors.lastName = "Last name must be 20 characters or less";
      }

      const ageNum = Number(formData.age);
      if (!formData.age || isNaN(ageNum)) {
        newErrors.age = "Please enter a valid age";
      } else if (ageNum < 3 || ageNum > 18) {
        newErrors.age = "Age must be between 3 and 18";
      }

      if (!formData.gender) {
        newErrors.gender = "Please select a gender";
      }

      if (formData.routeId <= 0) {
        newErrors.routeId = "Please select a route";
      }

      if (formData.routePointId <= 0) {
        newErrors.routePointId = "Please select a route point";
      }
    }

    if (isUpdateMode && !formData.smStudentId) {
      newErrors.smStudentId = "SM Student ID is required for update";
    } else if (formData.smStudentId && !/^[a-zA-Z0-9]+$/.test(formData.smStudentId)) {
      newErrors.smStudentId = "SM Student ID must be alphanumeric";
    } else if (formData.smStudentId && formData.smStudentId.length > 10) {
      newErrors.smStudentId = "SM Student ID must be 10 characters or less";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData({
      ...formData,
      [name]: type === "number" ? Number(value) : value.trim(),
    });
    setErrors({ ...errors, [name]: undefined });
  };

  const resetForm = () => {
    setFormData({
      schoolId: "",
      parentId: 0,
      firstName: "",
      lastName: "",
      age: "",
      gender: "",
      status: true,
      routeId: 0,
      smStudentId: "",
      routePointId: 0,
    });
    setIsUpdateMode(false);
    setExcelError(null);
    setErrors({});
    setParents([]);
    setRoutePoints([]);
  };

  const checkExistingStudent = async (smStudentId: string) => {
    try {
      const token = getToken();
      if (!token) {
        setAlertMessage("Please log in again.");
        return false;
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/student/check?smStudentId=${smStudentId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await response.json();
      if (data.exists && !isUpdateMode) {
        setAlertMessage(`This SM Student ID is already in use`);
        return false;
      }
      return !data.exists || isUpdateMode;
    } catch {
      setAlertMessage(`Error checking SM Student ID`);
      return false;
    }
  };

  const checkExcelDuplicates = (studentDataArray: StudentExcelData[]) => {
    const seenSmStudentIds = new Set<string>();

    for (let i = 0; i < studentDataArray.length; i++) {
      const student = studentDataArray[i];
      if (student.smStudentId && seenSmStudentIds.has(student.smStudentId)) {
        setExcelError(`Row ${i + 2}: Duplicate SM Student ID: ${student.smStudentId}`);
        return false;
      }
      if (student.smStudentId) seenSmStudentIds.add(student.smStudentId);
    }
    return true;
  };

  // Show loading state while the page is initializing
  if (isPageLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-900">
        <h2 className="text-2xl font-semibold text-white">Loading Student Registration...</h2>
      </div>
    );
  }

  return (
    <div className="relative">
      {alertMessage && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
          <div className="bg-gray-800 border border-gray-700 rounded-lg p-6 max-w-md w-full shadow-lg">
            <h3 className="text-lg font-semibold text-white mb-2">Notification</h3>
            <p className="text-gray-300 mb-4 whitespace-pre-wrap break-words overflow-auto max-h-40">{alertMessage}</p>
            <button
              onClick={() => setAlertMessage(null)}
              className="w-full bg-yellow-400 hover:bg-yellow-500 text-black font-semibold py-2 rounded-lg transition duration-200"
            >
              Close
            </button>
          </div>
        </div>
      )}

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (isSubmitting) return;

          if (!validateForm()) {
            setAlertMessage("Please fix the form errors before submitting");
            return;
          }

          setIsSubmitting(true);

          const token = getToken();
          if (!token) {
            setAlertMessage("Please log in again.");
            setIsSubmitting(false);
            return;
          }

          if (!isUpdateMode && formData.smStudentId) {
            if (!(await checkExistingStudent(formData.smStudentId))) {
              setIsSubmitting(false);
              return;
            }
          }

          try {
            const selectedRoutePoint = routePoints.find((rp) => rp.id === formData.routePointId);
            const requestBody: Partial<StudentData> = isUpdateMode
              ? { smStudentId: formData.smStudentId }
              : { ...formData, seqOrder: selectedRoutePoint?.seqOrder };

            if (isUpdateMode) {
              if (formData.schoolId) requestBody.schoolId = formData.schoolId;
              if (formData.parentId > 0) requestBody.parentId = formData.parentId;
              if (formData.firstName) requestBody.firstName = formData.firstName;
              if (formData.lastName) requestBody.lastName = formData.lastName;
              if (formData.age) requestBody.age = formData.age;
              if (formData.gender) requestBody.gender = formData.gender;
              if (formData.routeId > 0) requestBody.routeId = formData.routeId;
              if (formData.routePointId > 0) {
                requestBody.routePointId = formData.routePointId;
                requestBody.seqOrder = selectedRoutePoint?.seqOrder;
              }
              requestBody.status = formData.status;
            }

            const response = await fetch(
              isUpdateMode
                ? `${process.env.NEXT_PUBLIC_API_BASE_URL}/student/update?smStudentId=${formData.smStudentId}`
                : `${process.env.NEXT_PUBLIC_API_BASE_URL}/student/register`,
              {
                method: isUpdateMode ? "PUT" : "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(requestBody),
              }
            );

            const responseData = await response.json();
            if (!response.ok) {
              throw new Error(`${isUpdateMode ? "Update" : "Registration"} failed: ${responseData.message || response.statusText}`);
            }

            setAlertMessage(`${isUpdateMode ? "Update" : "Registration"} successful: ${JSON.stringify(responseData)}`);
            resetForm();
          } catch (error) {
            console.error("Error:", error);
            setAlertMessage(error instanceof Error ? error.message : `${isUpdateMode ? "Update" : "Registration"} failed`);
          } finally {
            setIsSubmitting(false);
          }
        }}
        className="space-y-6 bg-gray-900 p-8 rounded-lg max-w-3xl mx-auto"
      >
        <h2 className="text-2xl font-bold text-center text-white mb-6">
          Student {isUpdateMode ? "Update" : "Registration"}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label htmlFor="smStudentId" className="text-gray-300">
              SM Student ID {isUpdateMode ? <span className="text-red-500">*</span> : ""}
            </Label>
            <Input
              id="smStudentId"
              name="smStudentId"
              placeholder="Enter SM Student ID"
              value={formData.smStudentId}
              onChange={handleChange}
              maxLength={10}
              required={isUpdateMode}
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.smStudentId ? "border-red-500" : ""}`}
            />
            {errors.smStudentId && <p className="text-red-500 text-sm">{errors.smStudentId}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="schoolId" className="text-gray-300">
              School {isUpdateMode ? "" : <span className="text-red-500">*</span>}
            </Label>
            <select
              id="schoolId"
              name="schoolId"
              value={formData.schoolId}
              onChange={handleChange}
              required={!isUpdateMode}
              className={`h-10 w-full p-2 text-white bg-gray-800/50 border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 ${errors.schoolId ? "border-red-500" : ""}`}
            >
              <option value="" disabled>
                Select School
              </option>
              {schools.map((school) => (
                <option key={school.id} value={school.id} className="bg-gray-800">
                  {school.name}
                </option>
              ))}
            </select>
            {errors.schoolId && <p className="text-red-500 text-sm">{errors.schoolId}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="parentId" className="text-gray-300">
              Parent {isUpdateMode ? "" : <span className="text-red-500">*</span>}
            </Label>
            <select
              id="parentId"
              name="parentId"
              value={formData.parentId || ""}
              onChange={handleChange}
              required={!isUpdateMode}
              disabled={!formData.schoolId}
              className={`h-10 w-full p-2 text-white bg-gray-800/50 border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 ${errors.parentId ? "border-red-500" : ""}`}
            >
              <option value="" disabled>
                Select Parent
              </option>
              {parents.map((parent) => (
                <option key={parent.id} value={parent.id} className="bg-gray-800">
                  {parent.smParentId} - {parent.firstName} {parent.lastName}
                </option>
              ))}
            </select>
            {errors.parentId && <p className="text-red-500 text-sm">{errors.parentId}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="firstName" className="text-gray-300">
              First Name {isUpdateMode ? "" : <span className="text-red-500">*</span>}
            </Label>
            <Input
              id="firstName"
              name="firstName"
              placeholder="Enter First Name"
              value={formData.firstName}
              onChange={handleChange}
              maxLength={20}
              required={!isUpdateMode}
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.firstName ? "border-red-500" : ""}`}
            />
            {errors.firstName && <p className="text-red-500 text-sm">{errors.firstName}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="lastName" className="text-gray-300">
              Last Name {isUpdateMode ? "" : <span className="text-red-500">*</span>}
            </Label>
            <Input
              id="lastName"
              name="lastName"
              placeholder="Enter Last Name"
              value={formData.lastName}
              onChange={handleChange}
              maxLength={20}
              required={!isUpdateMode}
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.lastName ? "border-red-500" : ""}`}
            />
            {errors.lastName && <p className="text-red-500 text-sm">{errors.lastName}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="age" className="text-gray-300">
              Age {isUpdateMode ? "" : <span className="text-red-500">*</span>}
            </Label>
            <Input
              id="age"
              name="age"
              type="number"
              placeholder="Enter Age"
              value={formData.age}
              onChange={handleChange}
              min={3}
              max={18}
              required={!isUpdateMode}
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.age ? "border-red-500" : ""}`}
            />
            {errors.age && <p className="text-red-500 text-sm">{errors.age}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="gender" className="text-gray-300">
              Gender {isUpdateMode ? "" : <span className="text-red-500">*</span>}
            </Label>
            <select
              id="gender"
              name="gender"
              value={formData.gender}
              onChange={handleChange}
              required={!isUpdateMode}
              className={`h-10 w-full p-2 text-white bg-gray-800/50 border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 ${errors.gender ? "border-red-500" : ""}`}
            >
              <option value="" disabled>
                Select Gender
              </option>
              <option value="Male" className="bg-gray-800">
                Male
              </option>
              <option value="Female" className="bg-gray-800">
                Female
              </option>
              <option value="Other" className="bg-gray-800">
                Other
              </option>
            </select>
            {errors.gender && <p className="text-red-500 text-sm">{errors.gender}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="routeId" className="text-gray-300">
               {/* {isUpdateMode ? "" : <span className="text-red-500">*</span>} */}
            </Label>
            <RouteSelect
              schoolId={formData.schoolId}
              value={formData.routeId}
              onChange={(value) => {
                setFormData({ ...formData, routeId: value, routePointId: 0 });
                setErrors({ ...errors, routeId: undefined });
              }}
            />
            {errors.routeId && <p className="text-red-500 text-sm">{errors.routeId}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="routePointId" className="text-gray-300">
              Route Point {isUpdateMode ? "" : <span className="text-red-500">*</span>}
            </Label>
            <select
              id="routePointId"
              name="routePointId"
              value={formData.routePointId || ""}
              onChange={handleChange}
              required={!isUpdateMode}
              disabled={!formData.routeId}
              className={`h-10 w-full p-2 text-white bg-gray-800/50 border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 ${errors.routePointId ? "border-red-500" : ""}`}
            >
              <option value="" disabled>
                Select Route Point
              </option>
              {routePoints.map((point) => (
                <option key={point.id} value={point.id} className="bg-gray-800">
                  {point.routePointName}
                </option>
              ))}
            </select>
            {errors.routePointId && <p className="text-red-500 text-sm">{errors.routePointId}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="status" className="text-gray-300">
              Status
            </Label>
            <select
              id="status"
              name="status"
              value={formData.status.toString()}
              onChange={(e) => setFormData({ ...formData, status: e.target.value === "true" })}
              className="h-10 w-full p-2 text-white bg-gray-800/50 border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500"
            >
              <option value="true" className="bg-gray-800">
                Active
              </option>
              <option value="false" className="bg-gray-800">
                Inactive
              </option>
            </select>
          </div>
        </div>

        <div className="flex space-x-4">
          <label className="w-full">
            <input
              type="file"
              accept=".xlsx, .xls"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;

                const token = getToken();
                if (!token) {
                  setAlertMessage("Please log in again.");
                  return;
                }

                const reader = new FileReader();
                reader.onload = async (e) => {
                  try {
                    const data = new Uint8Array(e.target?.result as ArrayBuffer);
                    const workbook = XLSX.read(data, { type: "array" });
                    const sheetName = workbook.SheetNames[0];
                    const worksheet = workbook.Sheets[sheetName];
                    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as (string | number | boolean | undefined)[][];

                    const headers = jsonData[0] as string[];
                    const requiredHeaders = isUpdateMode
                      ? ["SM Student ID"]
                      : [
                          "School ID",
                          "Parent ID",
                          "First Name",
                          "Last Name",
                          "Age",
                          "Gender",
                          "Route ID",
                          "Route Point ID",
                        ];
                    const missingRequiredHeaders = requiredHeaders.filter((header) => !headers.includes(header));
                    if (missingRequiredHeaders.length > 0) {
                      setExcelError(`Missing required headers: ${missingRequiredHeaders.join(", ")}`);
                      return;
                    }

                    const studentDataArray: StudentExcelData[] = [];
                    for (let i = 1; i < jsonData.length; i++) {
                      const row = jsonData[i];
                      if (!row || row.length === 0) continue;

                      const rowObject = headers.reduce((obj, header, index) => {
                        obj[header] = String(row[index] ?? "");
                        return obj;
                      }, {} as Record<string, string>);

                      if (
                        !isUpdateMode &&
                        (!rowObject["School ID"] ||
                          !rowObject["Parent ID"] ||
                          !rowObject["First Name"] ||
                          !rowObject["Last Name"] ||
                          !rowObject["Age"] ||
                          !rowObject["Gender"] ||
                          !rowObject["Route ID"] ||
                          !rowObject["Route Point ID"])
                      ) {
                        setExcelError(`Row ${i + 1}: Missing required fields`);
                        return;
                      }

                      if (!rowObject["SM Student ID"] && isUpdateMode) {
                        setExcelError(`Row ${i + 1}: SM Student ID is required for update`);
                        return;
                      }

                      const ageNum = Number(rowObject["Age"]);
                      if (!isUpdateMode && (isNaN(ageNum) || ageNum < 3 || ageNum > 18)) {
                        setExcelError(`Row ${i + 1}: Age must be between 3 and 18`);
                        return;
                      }

                      if (!isUpdateMode && !["Male", "Female", "Other"].includes(rowObject["Gender"])) {
                        setExcelError(`Row ${i + 1}: Gender must be Male, Female, or Other`);
                        return;
                      }

                      if (rowObject["SM Student ID"] && rowObject["SM Student ID"].length > 10) {
                        setExcelError(`Row ${i + 1}: SM Student ID must be 10 characters or less`);
                        return;
                      }

                      const action = rowObject["Action"] ? rowObject["Action"].toLowerCase() : "register";
                      if (action !== "register" && action !== "update") {
                        setExcelError(`Row ${i + 1}: Invalid Action value. Must be "Register" or "Update"`);
                        return;
                      }

                      const studentData: StudentExcelData = {
                        schoolId: rowObject["School ID"]?.trim() || "",
                        parentId: Number(rowObject["Parent ID"]) || 0,
                        firstName: rowObject["First Name"]?.trim() || "",
                        lastName: rowObject["Last Name"]?.trim() || "",
                        age: rowObject["Age"] || "",
                        gender: rowObject["Gender"] || "",
                        status: rowObject["Status"] === "true" || rowObject["Status"] === "1",
                        routeId: Number(rowObject["Route ID"]) || 0,
                        smStudentId: rowObject["SM Student ID"]?.trim() || "",
                        routePointId: Number(rowObject["Route Point ID"]) || 0,
                        action: action as "register" | "update",
                      };

                      studentDataArray.push(studentData);
                    }

                    if (studentDataArray.length === 0) {
                      setExcelError("Excel file contains no valid data rows.");
                      return;
                    }

                    if (!checkExcelDuplicates(studentDataArray)) {
                      return;
                    }

                    setIsSubmitting(true);
                    const failedRegistrations: string[] = [];
                    let successCount = 0;

                    for (const studentData of studentDataArray) {
                      try {
                        const isUpdate = studentData.action === "update" && studentData.smStudentId;

                        const requestBody: Partial<StudentExcelData> = isUpdate
                          ? { smStudentId: studentData.smStudentId }
                          : { ...studentData };

                        if (isUpdate) {
                          if (studentData.schoolId) requestBody.schoolId = studentData.schoolId;
                          if (studentData.parentId > 0) requestBody.parentId = studentData.parentId;
                          if (studentData.firstName) requestBody.firstName = studentData.firstName;
                          if (studentData.lastName) requestBody.lastName = studentData.lastName;
                          if (studentData.age) requestBody.age = studentData.age;
                          if (studentData.gender) requestBody.gender = studentData.gender;
                          if (studentData.routeId > 0) requestBody.routeId = studentData.routeId;
                          if (studentData.routePointId > 0) {
                            requestBody.routePointId = studentData.routePointId;
                            const selectedRoutePoint = routePoints.find((rp) => rp.id === studentData.routePointId);
                            requestBody.seqOrder = selectedRoutePoint?.seqOrder;
                          }
                          requestBody.status = studentData.status;
                        } else {
                          const selectedRoutePoint = routePoints.find((rp) => rp.id === studentData.routePointId);
                          requestBody.seqOrder = selectedRoutePoint?.seqOrder;
                        }

                        if (!isUpdate && studentData.smStudentId && !(await checkExistingStudent(studentData.smStudentId))) {
                          failedRegistrations.push(`${studentData.smStudentId}: SM Student ID already exists`);
                          continue;
                        }

                        const response = await fetch(
                          isUpdate
                            ? `${process.env.NEXT_PUBLIC_API_BASE_URL}/student/update?smStudentId=${studentData.smStudentId}`
                            : `${process.env.NEXT_PUBLIC_API_BASE_URL}/student/register`,
                          {
                            method: isUpdate ? "PUT" : "POST",
                            headers: {
                              "Content-Type": "application/json",
                              Authorization: `Bearer ${token}`,
                            },
                            body: JSON.stringify(requestBody),
                          }
                        );

                        if (!response.ok) {
                          const errorData = await response.json();
                          failedRegistrations.push(
                            `${studentData.smStudentId || "New student"}: ${errorData.message || response.statusText}`
                          );
                        } else {
                          successCount++;
                        }
                      } catch {
                        failedRegistrations.push(`${studentData.smStudentId || "New student"}: Network or unexpected error`);
                      }
                    }

                    setIsSubmitting(false);

                    if (failedRegistrations.length === 0) {
                      setAlertMessage(`${successCount} students processed successfully`);
                      resetForm();
                      setExcelError(null);
                    } else {
                      const message = [
                        `${successCount} students processed successfully`,
                        `Failed to process ${failedRegistrations.length} students:`,
                        ...failedRegistrations,
                      ].join("\n");
                      setExcelError(message);
                    }
                  } catch {
                    console.error("Error parsing Excel file:");
                    setExcelError("Failed to parse Excel file. Ensure it is a valid Excel file.");
                  }
                };
                reader.readAsArrayBuffer(file);
              }}
              className="hidden"
              disabled={isSubmitting}
            />
            <span className="w-full inline-flex items-center justify-center bg-green-500 hover:bg-green-600 text-white font-semibold py-2 rounded-lg cursor-pointer">
              {isSubmitting ? "Uploading..." : "Upload Excel"}
            </span>
          </label>

          <Button
            type="submit"
            className="w-full bg-yellow-400 hover:bg-yellow-500 text-black font-semibold py-2"
            disabled={isSubmitting}
          >
            {isSubmitting ? (isUpdateMode ? "Updating..." : "Registering...") : (isUpdateMode ? "Update" : "Register")}
          </Button>

          <Button
            type="button"
            onClick={() => setIsUpdateMode(!isUpdateMode)}
            className="w-full bg-blue-400 hover:bg-blue-500 text-black font-semibold py-2"
            disabled={isSubmitting}
          >
            {isUpdateMode ? "Switch to Register" : "Switch to Update"}
          </Button>
        </div>

        {excelError && (
          <div className="mt-4 p-4 bg-red-500/10 border border-red-500 text-red-300 rounded-xl whitespace-pre-wrap">
            <p className="font-bold">Error:</p>
            <p>{excelError}</p>
            <button
              onClick={() => setExcelError(null)}
              className="mt-2 text-sm text-red-400 hover:text-red-300"
            >
              Dismiss
            </button>
          </div>
        )}
      </form>
    </div>
  );
}