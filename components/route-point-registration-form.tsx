"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getToken } from "@/lib/token";
import { SchoolSelect } from "@/components/ui/SchoolSelect";
import { RouteSelect } from "@/components/ui/RouteSelect";
import * as XLSX from "xlsx";

type FormData = {
  schoolId: string;
  routeId: number;
  routePointName: string;
  title: string;
  latitude: string;
  longitude: string;
  status: boolean;
  reserve: string;
  content: string;
  seqOrder: number;
  smRoutePointId: string;
};

type RoutePointData = FormData & {
  action: "register" | "update";
};

export function RoutepointRegistrationForm() {
  const [formData, setFormData] = useState<FormData>({
    schoolId: "",
    routeId: 0,
    routePointName: "",
    title: "",
    latitude: "",
    longitude: "",
    status: false,
    reserve: "",
    content: "",
    seqOrder: 0,
    smRoutePointId: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPageLoading, setIsPageLoading] = useState(true);
  const [excelError, setExcelError] = useState<string | null>(null);
  const [isUpdateMode, setIsUpdateMode] = useState(false);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});

  // Initial page loading (e.g., token verification)
  useEffect(() => {
    const initializePage = async () => {
      try {
        const token = getToken();
        if (!token) {
          setAlertMessage("Please log in again.");
          setIsPageLoading(false);
          return;
        }
        // Assuming SchoolSelect and RouteSelect handle their own data fetching internally
        setIsPageLoading(false);
      } catch {
        setAlertMessage("Failed to load page. Please try again.");
        setIsPageLoading(false);
      }
    };
    initializePage();
  }, []);

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof FormData, string>> = {};

    // School ID: Must be selected
    if (!isUpdateMode || formData.schoolId) {
      if (!formData.schoolId) {
        newErrors.schoolId = "Please select a school";
      }
    }

    // Route ID: Must be selected
    if (!isUpdateMode || formData.routeId) {
      if (formData.routeId <= 0) {
        newErrors.routeId = "Please select a valid route";
      }
    }

    // Route Point Name: At least 2 characters, max 20 characters
    if (!isUpdateMode || formData.routePointName) {
      if (!formData.routePointName || formData.routePointName.length < 2) {
        newErrors.routePointName = "Route Point Name must be at least 2 characters long";
      } else if (formData.routePointName.length > 20) {
        newErrors.routePointName = "Route Point Name must be 20 characters or less";
      }
    }

    // Title: At least 2 characters, max 20 characters
    if (!isUpdateMode || formData.title) {
      if (!formData.title || formData.title.length < 2) {
        newErrors.title = "Title must be at least 2 characters long";
      } else if (formData.title.length > 20) {
        newErrors.title = "Title must be 20 characters or less";
      }
    }

    // Latitude: Optional, valid format (e.g., -90 to 90), max 10 characters
    if (formData.latitude) {
      const latValue = parseFloat(formData.latitude);
      if (isNaN(latValue) || latValue < -90 || latValue > 90) {
        newErrors.latitude = "Latitude must be a number between -90 and 90";
      } else if (formData.latitude.length > 10) {
        newErrors.latitude = "Latitude must be 10 characters or less";
      }
    }

    // Longitude: Optional, valid format (e.g., -180 to 180), max 10 characters
    if (formData.longitude) {
      const lonValue = parseFloat(formData.longitude);
      if (isNaN(lonValue) || lonValue < -180 || lonValue > 180) {
        newErrors.longitude = "Longitude must be a number between -180 and 180";
      } else if (formData.longitude.length > 10) {
        newErrors.longitude = "Longitude must be 10 characters or less";
      }
    }

    // Sequence Order: Non-negative number
    if (!isUpdateMode || formData.seqOrder !== undefined) {
      if (formData.seqOrder < 0) {
        newErrors.seqOrder = "Sequence Order must be a non-negative number";
      }
    }

    // Reserve: Optional, max 50 characters
    if (formData.reserve && formData.reserve.length > 50) {
      newErrors.reserve = "Reserve must be 50 characters or less";
    }

    // Content: Optional, max 100 characters
    if (formData.content && formData.content.length > 100) {
      newErrors.content = "Content must be 100 characters or less";
    }

    // SM Route Point ID: Required in update mode, optional in register mode, alphanumeric, max 10 characters
    if (isUpdateMode) {
      if (!formData.smRoutePointId) {
        newErrors.smRoutePointId = "SM Route Point ID is required for update";
      } else if (!/^[a-zA-Z0-9]+$/.test(formData.smRoutePointId)) {
        newErrors.smRoutePointId = "SM Route Point ID must be alphanumeric";
      } else if (formData.smRoutePointId.length > 10) {
        newErrors.smRoutePointId = "SM Route Point ID must be 10 characters or less";
      }
    } else if (formData.smRoutePointId) {
      if (!/^[a-zA-Z0-9]+$/.test(formData.smRoutePointId)) {
        newErrors.smRoutePointId = "SM Route Point ID must be alphanumeric";
      } else if (formData.smRoutePointId.length > 10) {
        newErrors.smRoutePointId = "SM Route Point ID must be 10 characters or less";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : type === "number" ? Number(value) : value.trim(),
    });
    setErrors({ ...errors, [name]: undefined });
  };

  const resetForm = (newUpdateMode: boolean = false) => {
    setFormData({
      schoolId: "",
      routeId: 0,
      routePointName: "",
      title: "",
      latitude: "",
      longitude: "",
      status: false,
      reserve: "",
      content: "",
      seqOrder: 0,
      smRoutePointId: "",
    });
    setIsUpdateMode(newUpdateMode);
    setExcelError(null);
    setErrors({});
  };

  const checkExistingRoutePoint = async (field: string, value: string, schoolId: string, routeId: number) => {
    try {
      const token = getToken();
      if (!token) {
        setAlertMessage("Please log in again.");
        return false;
      }
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10-second timeout
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/route/route-point/check?${field}=${value}&schoolId=${schoolId}&routeId=${routeId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        }
      );
      clearTimeout(timeoutId);
      const data = await response.json();
      if (data.exists && !isUpdateMode) {
        setAlertMessage(`This ${field} is already in use for the selected school and route`);
        return false;
      }
      return !data.exists || isUpdateMode;
    } catch {
      setAlertMessage(`Error checking ${field}`);
      return false;
    }
  };

  const checkExcelDuplicates = (routePointDataArray: RoutePointData[]) => {
    const seenRoutePoints = new Map<string, Set<string>>();
    const seenSeqOrders = new Map<string, Set<number>>();
    const seenSmRoutePointIds = new Set<string>();

    for (let i = 0; i < routePointDataArray.length; i++) {
      const routePoint = routePointDataArray[i];
      const key = `${routePoint.schoolId}-${routePoint.routeId}`;

      if (!seenRoutePoints.has(key)) {
        seenRoutePoints.set(key, new Set<string>());
        seenSeqOrders.set(key, new Set<number>());
      }

      const routePointsSet = seenRoutePoints.get(key)!;
      const seqOrdersSet = seenSeqOrders.get(key)!;

      if (routePointsSet.has(routePoint.routePointName)) {
        setExcelError(`Row ${i + 2}: Duplicate route point name: ${routePoint.routePointName} for School ID ${routePoint.schoolId} and Route ID ${routePoint.routeId}`);
        return false;
      }
      if (seqOrdersSet.has(routePoint.seqOrder)) {
        setExcelError(`Row ${i + 2}: Duplicate sequence order: ${routePoint.seqOrder} for School ID ${routePoint.schoolId} and Route ID ${routePoint.routeId}`);
        return false;
      }
      if (routePoint.smRoutePointId && seenSmRoutePointIds.has(routePoint.smRoutePointId)) {
        setExcelError(`Row ${i + 2}: Duplicate SM Route Point ID: ${routePoint.smRoutePointId}`);
        return false;
      }

      routePointsSet.add(routePoint.routePointName);
      seqOrdersSet.add(routePoint.seqOrder);
      if (routePoint.smRoutePointId) seenSmRoutePointIds.add(routePoint.smRoutePointId);
    }
    return true;
  };

  // Show loading state while the page is initializing
  if (isPageLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-900">
        <h2 className="text-2xl font-semibold text-white">Loading Route Point Registration...</h2>
      </div>
    );
  }

  return (
    <div className="relative">
      {alertMessage && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
          <div className="bg-gray-800 border border-gray-700 rounded-lg p-6 max-w-md w-full shadow-lg transform transition-all duration-300 scale-100">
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
        onSubmit={async (event) => {
          event.preventDefault();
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

          if (!isUpdateMode) {
            if (!(await checkExistingRoutePoint("routePointName", formData.routePointName, formData.schoolId, formData.routeId))) {
              setIsSubmitting(false);
              return;
            }
            if (!(await checkExistingRoutePoint("seqOrder", formData.seqOrder.toString(), formData.schoolId, formData.routeId))) {
              setIsSubmitting(false);
              return;
            }
          }

          try {
            if (isUpdateMode) {
              const updateBody: Partial<FormData> = {};
              if (formData.schoolId) updateBody.schoolId = formData.schoolId;
              if (formData.routeId) updateBody.routeId = formData.routeId;
              if (formData.routePointName) updateBody.routePointName = formData.routePointName;
              if (formData.title) updateBody.title = formData.title;
              if (formData.latitude) updateBody.latitude = formData.latitude;
              if (formData.longitude) updateBody.longitude = formData.longitude;
              if (formData.status !== undefined) updateBody.status = formData.status;
              if (formData.reserve) updateBody.reserve = formData.reserve;
              if (formData.content) updateBody.content = formData.content;
              if (formData.seqOrder !== undefined) updateBody.seqOrder = formData.seqOrder;

              const response = await fetch(
                `${process.env.NEXT_PUBLIC_API_BASE_URL}/route/update/route-point/${formData.smRoutePointId}`,
                {
                  method: "PUT",
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                  },
                  body: JSON.stringify(updateBody),
                }
              );

              const responseText = await response.text();
              let responseData;
              try {
                responseData = JSON.parse(responseText);
              } catch {
                responseData = { message: responseText };
              }

              if (!response.ok) {
                throw new Error(responseData.message || `Update failed with status ${response.status}`);
              }

              setAlertMessage(responseData.message || "Route point updated successfully");
              resetForm(false);
            } else {
              const response = await fetch(
                `${process.env.NEXT_PUBLIC_API_BASE_URL}/route/route-point/register`,
                {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                  },
                  body: JSON.stringify({
                    schoolId: formData.schoolId,
                    routeId: formData.routeId,
                    routePointName: formData.routePointName,
                    title: formData.title,
                    latitude: formData.latitude,
                    longitude: formData.longitude,
                    status: formData.status,
                    reserve: formData.reserve,
                    content: formData.content,
                    seqOrder: formData.seqOrder,
                    smRoutePointId: formData.smRoutePointId,
                  }),
                }
              );

              const responseText = await response.text();
              let responseData;
              try {
                responseData = JSON.parse(responseText);
              } catch {
                responseData = { message: responseText };
              }

              if (!response.ok) {
                throw new Error(responseData.message || `Registration failed with status ${response.status}`);
              }

              setAlertMessage(`Registration successful: ${JSON.stringify(responseData)}`);
              resetForm(false);
            }
          } catch (error) {
            const errorMessage =
              error instanceof Error
                ? error.message
                : `${isUpdateMode ? "Update" : "Registration"} failed`;
            setAlertMessage(errorMessage);
          } finally {
            setIsSubmitting(false);
          }
        }}
        className="space-y-6 bg-gray-900 p-6 rounded-lg max-w-2xl mx-auto"
      >
        <div className="text-2xl font-bold text-center text-white mb-4">
          Route Point {isUpdateMode ? "Update" : "Registration"}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className={`space-y-2 ${errors.schoolId ? "border border-red-500 rounded" : ""}`}>
            <Label htmlFor="schoolId" className="text-gray-300">
            </Label>
            <SchoolSelect
              value={formData.schoolId}
              onChange={(value) => {
                setFormData({ ...formData, schoolId: value, routeId: 0 });
                setErrors({ ...errors, schoolId: undefined, routeId: undefined });
              }}
            />
            {errors.schoolId && <p className="text-red-500 text-sm">{errors.schoolId}</p>}
          </div>
          <div className={`space-y-2 ${errors.routeId ? "border border-red-500 rounded" : ""}`}>
            <Label htmlFor="routeId" className="text-gray-300">
            </Label>
            <RouteSelect
              schoolId={formData.schoolId}
              value={formData.routeId}
              onChange={(value) => {
                setFormData({ ...formData, routeId: Number(value) });
                setErrors({ ...errors, routeId: undefined });
              }}
            />
            {errors.routeId && <p className="text-red-500 text-sm">{errors.routeId}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="routePointName" className="text-gray-300">
              Route Point Name:
            </Label>
            <Input
              id="routePointName"
              name="routePointName"
              placeholder="Enter Route Point Name"
              value={formData.routePointName}
              onChange={handleChange}
              maxLength={20}
              required={!isUpdateMode}
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.routePointName ? "border-red-500" : ""}`}
              disabled={isSubmitting}
            />
            {errors.routePointName && <p className="text-red-500 text-sm">{errors.routePointName}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="title" className="text-gray-300">
              Title:
            </Label>
            <Input
              id="title"
              name="title"
              placeholder="Enter Title"
              value={formData.title}
              onChange={handleChange}
              maxLength={20}
              required={!isUpdateMode}
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.title ? "border-red-500" : ""}`}
              disabled={isSubmitting}
            />
            {errors.title && <p className="text-red-500 text-sm">{errors.title}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="latitude" className="text-gray-300">
              Latitude:
            </Label>
            <Input
              id="latitude"
              name="latitude"
              placeholder="Enter Latitude"
              value={formData.latitude}
              onChange={handleChange}
              maxLength={10}
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.latitude ? "border-red-500" : ""}`}
              disabled={isSubmitting}
            />
            {errors.latitude && <p className="text-red-500 text-sm">{errors.latitude}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="longitude" className="text-gray-300">
              Longitude:
            </Label>
            <Input
              id="longitude"
              name="longitude"
              placeholder="Enter Longitude"
              value={formData.longitude}
              onChange={handleChange}
              maxLength={10}
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.longitude ? "border-red-500" : ""}`}
              disabled={isSubmitting}
            />
            {errors.longitude && <p className="text-red-500 text-sm">{errors.longitude}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="seqOrder" className="text-gray-300">
              Sequence Order:
            </Label>
            <Input
              id="seqOrder"
              name="seqOrder"
              type="number"
              placeholder="Enter Sequence Order"
              value={formData.seqOrder}
              onChange={handleChange}
              min={0}
              required={!isUpdateMode}
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.seqOrder ? "border-red-500" : ""}`}
              disabled={isSubmitting}
            />
            {errors.seqOrder && <p className="text-red-500 text-sm">{errors.seqOrder}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="reserve" className="text-gray-300">
              Reserve:
            </Label>
            <Input
              id="reserve"
              name="reserve"
              placeholder="Enter Reserve Information"
              value={formData.reserve}
              onChange={handleChange}
              maxLength={50}
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.reserve ? "border-red-500" : ""}`}
              disabled={isSubmitting}
            />
            {errors.reserve && <p className="text-red-500 text-sm">{errors.reserve}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="content" className="text-gray-300">
              Content:
            </Label>
            <Input
              id="content"
              name="content"
              placeholder="Enter Content"
              value={formData.content}
              onChange={handleChange}
              maxLength={100}
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.content ? "border-red-500" : ""}`}
              disabled={isSubmitting}
            />
            {errors.content && <p className="text-red-500 text-sm">{errors.content}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="smRoutePointId" className="text-gray-300">
              SM Route Point ID:
            </Label>
            <Input
              id="smRoutePointId"
              name="smRoutePointId"
              placeholder="Enter SM Route Point ID"
              value={formData.smRoutePointId}
              onChange={handleChange}
              maxLength={10}
              required={isUpdateMode}
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.smRoutePointId ? "border-red-500" : ""}`}
              disabled={isSubmitting}
            />
            {errors.smRoutePointId && <p className="text-red-500 text-sm">{errors.smRoutePointId}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="status" className="text-gray-300">
              Status:
            </Label>
            <div className="flex items-center">
              <input
                id="status"
                name="status"
                type="checkbox"
                checked={formData.status}
                onChange={handleChange}
                className="h-4 w-4 text-yellow-400 border-gray-700 bg-gray-800 rounded focus:ring-yellow-500"
                disabled={isSubmitting}
              />
              <span className="ml-2 text-gray-300">{formData.status ? "Active" : "Inactive"}</span>
            </div>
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
                      ? ["SM Route Point ID"]
                      : ["School ID", "Route ID", "Route Point Name", "Title", "Sequence Order"];
                    const missingRequiredHeaders = requiredHeaders.filter(
                      (header) => !headers.includes(header)
                    );
                    if (missingRequiredHeaders.length > 0) {
                      setExcelError(`Missing required headers: ${missingRequiredHeaders.join(", ")}`);
                      return;
                    }

                    const routePointDataArray: RoutePointData[] = [];
                    for (let i = 1; i < jsonData.length; i++) {
                      const row = jsonData[i];
                      if (!row || row.length === 0) continue;

                      const rowObject = headers.reduce((obj, header, index) => {
                        obj[header] = row[index] !== undefined ? String(row[index]) : "";
                        return obj;
                      }, {} as Record<string, string>);

                      const errors: string[] = [];
                      if (!isUpdateMode) {
                        if (!rowObject["School ID"]) errors.push("School ID is missing");
                        if (!rowObject["Route ID"]) errors.push("Route ID is missing");
                        if (!rowObject["Route Point Name"]) errors.push("Route Point Name is missing");
                        if (!rowObject["Title"]) errors.push("Title is missing");
                        if (!rowObject["Sequence Order"]) errors.push("Sequence Order is missing");
                      } else if (!rowObject["SM Route Point ID"]) {
                        errors.push("SM Route Point ID is required for update");
                      }
                      if (errors.length > 0) {
                        setExcelError(`Row ${i + 1}: ${errors.join(", ")}`);
                        return;
                      }

                      const routeIdValue = Number(rowObject["Route ID"]);
                      if (isNaN(routeIdValue) || routeIdValue <= 0) {
                        setExcelError(`Row ${i + 1}: Route ID must be a positive number`);
                        return;
                      }

                      const seqOrderValue = Number(rowObject["Sequence Order"]);
                      if (isNaN(seqOrderValue) || seqOrderValue < 0) {
                        setExcelError(`Row ${i + 1}: Sequence Order must be a non-negative number`);
                        return;
                      }

                      if (rowObject["Route Point Name"] && rowObject["Route Point Name"].length > 20) {
                        setExcelError(`Row ${i + 1}: Route Point Name must be 20 characters or less`);
                        return;
                      }
                      if (rowObject["Title"] && rowObject["Title"].length > 20) {
                        setExcelError(`Row ${i + 1}: Title must be 20 characters or less`);
                        return;
                      }
                      if (rowObject["Latitude"]) {
                        const latValue = parseFloat(rowObject["Latitude"]);
                        if (isNaN(latValue) || latValue < -90 || latValue > 90) {
                          setExcelError(`Row ${i + 1}: Latitude must be a number between -90 and 90`);
                          return;
                        }
                        if (rowObject["Latitude"].length > 10) {
                          setExcelError(`Row ${i + 1}: Latitude must be 10 characters or less`);
                          return;
                        }
                      }
                      if (rowObject["Longitude"]) {
                        const lonValue = parseFloat(rowObject["Longitude"]);
                        if (isNaN(lonValue) || lonValue < -180 || lonValue > 180) {
                          setExcelError(`Row ${i + 1}: Longitude must be a number between -180 and 180`);
                          return;
                        }
                        if (rowObject["Longitude"].length > 10) {
                          setExcelError(`Row ${i + 1}: Longitude must be 10 characters or less`);
                          return;
                        }
                      }
                      if (rowObject["Reserve"] && rowObject["Reserve"].length > 50) {
                        setExcelError(`Row ${i + 1}: Reserve must be 50 characters or less`);
                        return;
                      }
                      if (rowObject["Content"] && rowObject["Content"].length > 100) {
                        setExcelError(`Row ${i + 1}: Content must be 100 characters or less`);
                        return;
                      }
                      if (rowObject["SM Route Point ID"] && rowObject["SM Route Point ID"].length > 10) {
                        setExcelError(`Row ${i + 1}: SM Route Point ID must be 10 characters or less`);
                        return;
                      }
                      if (rowObject["SM Route Point ID"] && !/^[a-zA-Z0-9]+$/.test(rowObject["SM Route Point ID"])) {
                        setExcelError(`Row ${i + 1}: SM Route Point ID must be alphanumeric`);
                        return;
                      }

                      const action = rowObject["Action"] ? rowObject["Action"].toLowerCase() : "register";
                      if (action !== "register" && action !== "update") {
                        setExcelError(`Row ${i + 1}: Invalid Action value. Must be "Register" or "Update"`);
                        return;
                      }

                      routePointDataArray.push({
                        schoolId: rowObject["School ID"].trim(),
                        routeId: routeIdValue,
                        routePointName: rowObject["Route Point Name"].trim(),
                        title: rowObject["Title"].trim(),
                        latitude: rowObject["Latitude"]?.trim() || "",
                        longitude: rowObject["Longitude"]?.trim() || "",
                        status:
                          rowObject["Status"] === "Active" ||
                          rowObject["Status"] === "true" ||
                          rowObject["Status"] === "1",
                        reserve: rowObject["Reserve"]?.trim() || "",
                        content: rowObject["Content"]?.trim() || "",
                        seqOrder: seqOrderValue,
                        smRoutePointId: rowObject["SM Route Point ID"]?.trim() || "",
                        action: action as "register" | "update",
                      });
                    }

                    if (routePointDataArray.length === 0) {
                      setExcelError("Excel file contains no valid data rows.");
                      return;
                    }

                    if (!checkExcelDuplicates(routePointDataArray)) {
                      return;
                    }

                    setIsSubmitting(true);
                    const failedRegistrations: string[] = [];
                    let successCount = 0;

                    for (const routePointData of routePointDataArray) {
                      try {
                        const isUpdate = routePointData.action === "update";
                        const url = isUpdate
                          ? `${process.env.NEXT_PUBLIC_API_BASE_URL}/route/update/route-point/${routePointData.smRoutePointId}`
                          : `${process.env.NEXT_PUBLIC_API_BASE_URL}/route/route-point/register`;
                        const method = isUpdate ? "PUT" : "POST";

                        if (isUpdate && !routePointData.smRoutePointId) {
                          failedRegistrations.push(
                            `${routePointData.routePointName || "Unknown"}: SM Route Point ID required for update`
                          );
                          continue;
                        }

                        if (!isUpdate) {
                          if (
                            !(await checkExistingRoutePoint(
                              "routePointName",
                              routePointData.routePointName,
                              routePointData.schoolId,
                              routePointData.routeId
                            ))
                          ) {
                            failedRegistrations.push(
                              `${routePointData.routePointName}: Route Point Name already exists`
                            );
                            continue;
                          }
                          if (
                            !(await checkExistingRoutePoint(
                              "seqOrder",
                              routePointData.seqOrder.toString(),
                              routePointData.schoolId,
                              routePointData.routeId
                            ))
                          ) {
                            failedRegistrations.push(
                              `${routePointData.routePointName}: Sequence Order already exists`
                            );
                            continue;
                          }
                        }

                        const requestBody: Partial<FormData> = isUpdate
                          ? {}
                          : {
                              schoolId: routePointData.schoolId,
                              routeId: routePointData.routeId,
                              routePointName: routePointData.routePointName,
                              title: routePointData.title,
                              latitude: routePointData.latitude,
                              longitude: routePointData.longitude,
                              status: routePointData.status,
                              reserve: routePointData.reserve,
                              content: routePointData.content,
                              seqOrder: routePointData.seqOrder,
                              smRoutePointId: routePointData.smRoutePointId,
                            };

                        if (isUpdate) {
                          if (routePointData.schoolId) requestBody.schoolId = routePointData.schoolId;
                          if (routePointData.routeId) requestBody.routeId = routePointData.routeId;
                          if (routePointData.routePointName)
                            requestBody.routePointName = routePointData.routePointName;
                          if (routePointData.title) requestBody.title = routePointData.title;
                          if (routePointData.latitude) requestBody.latitude = routePointData.latitude;
                          if (routePointData.longitude) requestBody.longitude = routePointData.longitude;
                          if (routePointData.status !== undefined) requestBody.status = routePointData.status;
                          if (routePointData.reserve) requestBody.reserve = routePointData.reserve;
                          if (routePointData.content) requestBody.content = routePointData.content;
                          if (routePointData.seqOrder !== undefined) requestBody.seqOrder = routePointData.seqOrder;
                        }

                        const response = await fetch(url, {
                          method,
                          headers: {
                            "Content-Type": "application/json",
                            Authorization: `Bearer ${token}`,
                          },
                          body: JSON.stringify(requestBody),
                        });

                        const responseText = await response.text();
                        let responseData;
                        try {
                          responseData = JSON.parse(responseText);
                        } catch {
                          responseData = { message: responseText };
                        }

                        if (!response.ok) {
                          failedRegistrations.push(
                            `${routePointData.routePointName || routePointData.smRoutePointId || "Unknown"}: ${
                              responseData.message || "Request failed"
                            }`
                          );
                        } else {
                          successCount++;
                        }
                      } catch {
                        failedRegistrations.push(
                          `${routePointData.routePointName || routePointData.smRoutePointId || "Unknown"}: Network or unexpected error`
                        );
                      }
                    }

                    setIsSubmitting(false);

                    if (failedRegistrations.length === 0) {
                      setAlertMessage(`${successCount} route points processed successfully`);
                      resetForm(false);
                      setExcelError(null);
                    } else {
                      const message = [
                        `${successCount} route points processed successfully`,
                        `Failed to process ${failedRegistrations.length} route points:`,
                        ...failedRegistrations,
                      ].join("\n");
                      setExcelError(message);
                    }
                  } catch {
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
            {isSubmitting
              ? isUpdateMode
                ? "Updating..."
                : "Registering..."
              : isUpdateMode
              ? "Update"
              : "Register"}
          </Button>
          <Button
            type="button"
            onClick={() => resetForm(!isUpdateMode)}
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