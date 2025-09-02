"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getToken } from "@/lib/token";
import { SchoolSelect } from "@/components/ui/SchoolSelect";
import * as XLSX from "xlsx";

type ApiFormData = {
  routeName: string;
  title: string;
  status: 0 | 1;
  reserve: number;
  smRouteId: string;
  content: string;
  schoolId: string;
  cityCode: string;
};

type FormData = {
  routeName: string;
  title: string;
  status: boolean;
  reserve: number;
  smRouteId: string;
  content: string;
  schoolId: string;
  cityCode: string;
};

type RouteData = FormData & {
  action: "register" | "update";
};

const cityOptions = [
  { name: "Bengaluru - BNG", code: "BNG" },
  { name: "Vijayawada - BZA", code: "BZA" },
  { name: "Guntur - GNT", code: "GNT" },
  { name: "Hyderabad - HYD", code: "HYD" },
  { name: "Mumbai - BOM", code: "BOM" },
  { name: "Delhi - DEL", code: "DEL" },
  { name: "Chennai - MAA", code: "MAA" },
  { name: "Kolkata - CCU", code: "CCU" },
  { name: "Pune - PNQ", code: "PNQ" },
  { name: "Ahmedabad - AMD", code: "AMD" },
];

export function RoutesRegistrationForm() {
  const [formData, setFormData] = useState<FormData>({
    routeName: "",
    title: "",
    status: true,
    reserve: 0,
    smRouteId: "",
    content: "",
    schoolId: "",
    cityCode: "",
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
        // Assuming SchoolSelect handles its own data fetching internally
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

    // Route Name: At least 2 characters, max 20 characters
    if (!isUpdateMode || formData.routeName) {
      if (!formData.routeName || formData.routeName.length < 2) {
        newErrors.routeName = "Route Name must be at least 2 characters long";
      } else if (formData.routeName.length > 20) {
        newErrors.routeName = "Route Name must be 20 characters or less";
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

    // School ID: Must be selected
    if (!isUpdateMode || formData.schoolId) {
      if (!formData.schoolId) {
        newErrors.schoolId = "Please select a school";
      }
    }

    // City Code: Must be provided
    if (!isUpdateMode || formData.cityCode) {
      if (!formData.cityCode) {
        newErrors.cityCode = "Please select a city code";
      } else if (!cityOptions.some((option) => option.code === formData.cityCode)) {
        newErrors.cityCode = "Invalid city code";
      }
    }

    // SM Route ID: Required in update mode, optional in register mode, alphanumeric, max 10 characters
    if (isUpdateMode) {
      if (!formData.smRouteId) {
        newErrors.smRouteId = "SM Route ID is required for update";
      } else if (!/^[a-zA-Z0-9]+$/.test(formData.smRouteId)) {
        newErrors.smRouteId = "SM Route ID must be alphanumeric";
      } else if (formData.smRouteId.length > 10) {
        newErrors.smRouteId = "SM Route ID must be 10 characters or less";
      }
    } else if (formData.smRouteId) {
      if (!/^[a-zA-Z0-9]+$/.test(formData.smRouteId)) {
        newErrors.smRouteId = "SM Route ID must be alphanumeric";
      } else if (formData.smRouteId.length > 10) {
        newErrors.smRouteId = "SM Route ID must be 10 characters or less";
      }
    }

    // Content: Optional, max 8 characters
    if (formData.content && formData.content.length > 8) {
      newErrors.content = "Content must be 8 characters or less";
    }

    // Reserve: Between 0 and 100
    if (formData.reserve < 0 || formData.reserve > 100) {
      newErrors.reserve = "Reserve must be a number between 0 and 100";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type, checked } = e.target as HTMLInputElement;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : type === "number" ? Number(value) : value.trim(),
    }));
    setErrors({ ...errors, [name]: undefined });
  };

  const resetForm = (newUpdateMode: boolean = false) => {
    setFormData({
      routeName: "",
      title: "",
      status: true,
      reserve: 0,
      smRouteId: "",
      content: "",
      schoolId: "",
      cityCode: "",
    });
    setIsUpdateMode(newUpdateMode);
    setExcelError(null);
    setErrors({});
  };

  const checkExcelDuplicates = (routeDataArray: RouteData[]) => {
    const seenSmRouteIds = new Set<string>();

    for (let i = 0; i < routeDataArray.length; i++) {
      const route = routeDataArray[i];
      if (route.smRouteId && seenSmRouteIds.has(route.smRouteId)) {
        setExcelError(`Row ${i + 2}: Duplicate SM Route ID: ${route.smRouteId}`);
        return false;
      }
      if (route.smRouteId) seenSmRouteIds.add(route.smRouteId);
    }
    return true;
  };

  // Show loading state while the page is initializing
  if (isPageLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-900">
        <h2 className="text-2xl font-semibold text-white">Loading Route Registration...</h2>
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

          try {
            if (isUpdateMode) {
              const updateBody: Partial<ApiFormData> = {};
              if (formData.routeName) updateBody.routeName = formData.routeName;
              if (formData.title) updateBody.title = formData.title;
              if (formData.status !== undefined) updateBody.status = formData.status ? 1 : 0;
              if (formData.reserve !== undefined) updateBody.reserve = formData.reserve;
              if (formData.content) updateBody.content = formData.content;
              if (formData.schoolId) updateBody.schoolId = formData.schoolId;
              if (formData.cityCode) updateBody.cityCode = formData.cityCode;

              const response = await fetch(
                `${process.env.NEXT_PUBLIC_API_BASE_URL}/route/update/${formData.smRouteId}`,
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
                throw new Error(
                  responseData.message || `Update failed with status ${response.status}`
                );
              }

              setAlertMessage(responseData.message || "Route updated successfully");
              resetForm(false);
            } else {
              const registerBody: ApiFormData = {
                routeName: formData.routeName,
                title: formData.title,
                status: formData.status ? 1 : 0,
                reserve: formData.reserve,
                smRouteId: formData.smRouteId,
                content: formData.content,
                schoolId: formData.schoolId,
                cityCode: formData.cityCode,
              };

              const response = await fetch(
                `${process.env.NEXT_PUBLIC_API_BASE_URL}/route/register`,
                {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                  },
                  body: JSON.stringify(registerBody),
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
                throw new Error(
                  responseData.message || `Registration failed with status ${response.status}`
                );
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
          Route {isUpdateMode ? "Update" : "Registration"}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label htmlFor="routeName" className="text-gray-300">
              Route Name:
            </Label>
            <Input
              id="routeName"
              name="routeName"
              placeholder="Enter Route Name"
              value={formData.routeName}
              onChange={handleChange}
              maxLength={20}
              required={!isUpdateMode}
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.routeName ? "border-red-500" : ""}`}
              disabled={isSubmitting}
            />
            {errors.routeName && <p className="text-red-500 text-sm">{errors.routeName}</p>}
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
            <Label htmlFor="smRouteId" className="text-gray-300">
              SM Route ID:
            </Label>
            <Input
              id="smRouteId"
              name="smRouteId"
              placeholder="Enter SM Route ID"
              value={formData.smRouteId}
              onChange={handleChange}
              maxLength={10}
              required={isUpdateMode}
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.smRouteId ? "border-red-500" : ""}`}
              disabled={isSubmitting}
            />
            {errors.smRouteId && <p className="text-red-500 text-sm">{errors.smRouteId}</p>}
          </div>
          <div className={`space-y-2 ${errors.schoolId ? "border border-red-500 rounded" : ""}`}>
            <Label htmlFor="schoolId" className="text-gray-300">
            </Label>
            <div className={errors.schoolId ? "border-red-500" : ""}>
              <SchoolSelect
                value={formData.schoolId}
                onChange={(value) => {
                  setFormData({ ...formData, schoolId: value });
                  setErrors({ ...errors, schoolId: undefined });
                }}
              />
            </div>
            {errors.schoolId && <p className="text-red-500 text-sm">{errors.schoolId}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="cityCode" className="text-gray-300">
              City Code:
            </Label>
            <select
              id="cityCode"
              name="cityCode"
              value={formData.cityCode}
              onChange={handleChange}
              required={!isUpdateMode}
              className={`h-9 w-full p-0.5 text-white bg-gray-800/50 border border-gray-700 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition duration-200 ease-in-out ${errors.cityCode ? "border-red-500" : ""}`}
              disabled={isSubmitting}
            >
              <option value="" disabled>Select a city</option>
              {cityOptions.map((option) => (
                <option key={option.code} value={option.code} className="bg-gray-800">
                  {option.name}
                </option>
              ))}
            </select>
            {errors.cityCode && <p className="text-red-500 text-sm">{errors.cityCode}</p>}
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
              maxLength={8}
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.content ? "border-red-500" : ""}`}
              disabled={isSubmitting}
            />
            {errors.content && <p className="text-red-500 text-sm">{errors.content}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="reserve" className="text-gray-300">
              Reserve Info:
            </Label>
            <Input
              id="reserve"
              name="reserve"
              type="number"
              placeholder="Enter Reserve Info"
              value={formData.reserve}
              onChange={handleChange}
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.reserve ? "border-red-500" : ""}`}
              min={0}
              max={100}
              disabled={isSubmitting}
            />
            {errors.reserve && <p className="text-red-500 text-sm">{errors.reserve}</p>}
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
              <span className="ml-2 text-gray-300">
                {formData.status ? "Active" : "Inactive"}
              </span>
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
                    const jsonData = XLSX.utils.sheet_to_json(worksheet, {
                      header: 1,
                    }) as (string | number | boolean | undefined)[][];
                    const headers = jsonData[0] as string[];
                    const requiredHeaders = isUpdateMode
                      ? ["SM Route ID"]
                      : ["Route Name", "Title", "School ID", "City Code"];
                    const missingRequiredHeaders = requiredHeaders.filter(
                      (header) => !headers.includes(header)
                    );
                    if (missingRequiredHeaders.length > 0) {
                      setExcelError(
                        `Missing required headers: ${missingRequiredHeaders.join(", ")}`
                      );
                      return;
                    }

                    const routeDataArray: RouteData[] = [];
                    for (let i = 1; i < jsonData.length; i++) {
                      const row = jsonData[i];
                      if (!row || row.length === 0) continue;

                      const rowObject = headers.reduce((obj, header, index) => {
                        obj[header] = row[index] !== undefined ? String(row[index]) : "";
                        return obj;
                      }, {} as Record<string, string>);

                      const errors: string[] = [];
                      if (!isUpdateMode) {
                        if (!rowObject["Route Name"]) errors.push("Route Name is missing");
                        if (!rowObject["Title"]) errors.push("Title is missing");
                        if (!rowObject["School ID"]) errors.push("School ID is missing");
                        if (!rowObject["City Code"]) errors.push("City Code is missing");
                      } else if (!rowObject["SM Route ID"]) {
                        errors.push("SM Route ID is required for update");
                      }
                      if (errors.length > 0) {
                        setExcelError(`Row ${i + 1}: ${errors.join(", ")}`);
                        return;
                      }

                      if (rowObject["Route Name"] && rowObject["Route Name"].length > 20) {
                        setExcelError(
                          `Row ${i + 1}: Route Name must be 20 characters or less`
                        );
                        return;
                      }
                      if (rowObject["Title"] && rowObject["Title"].length > 20) {
                        setExcelError(`Row ${i + 1}: Title must be 20 characters or less`);
                        return;
                      }
                      if (rowObject["SM Route ID"] && rowObject["SM Route ID"].length > 10) {
                        setExcelError(
                          `Row ${i + 1}: SM Route ID must be 10 characters or less`
                        );
                        return;
                      }
                      if (
                        rowObject["SM Route ID"] &&
                        !/^[a-zA-Z0-9]+$/.test(rowObject["SM Route ID"])
                      ) {
                        setExcelError(`Row ${i + 1}: SM Route ID must be alphanumeric`);
                        return;
                      }
                      if (rowObject["Content"] && rowObject["Content"].length > 8) {
                        setExcelError(`Row ${i + 1}: Content must be 8 characters or less`);
                        return;
                      }
                      const reserveValue = rowObject["Reserve"]
                        ? Number(rowObject["Reserve"])
                        : 0;
                      if (isNaN(reserveValue) || reserveValue < 0 || reserveValue > 100) {
                        setExcelError(
                          `Row ${i + 1}: Reserve must be a number between 0 and 100`
                        );
                        return;
                      }
                      if (
                        rowObject["City Code"] &&
                        !cityOptions.some((option) => option.code === rowObject["City Code"])
                      ) {
                        setExcelError(`Row ${i + 1}: Invalid City Code: ${rowObject["City Code"]}`);
                        return;
                      }

                      const action = rowObject["Action"]
                        ? rowObject["Action"].toLowerCase()
                        : "register";
                      if (action !== "register" && action !== "update") {
                        setExcelError(
                          `Row ${i + 1}: Invalid Action value. Must be "Register" or "Update"`
                        );
                        return;
                      }

                      routeDataArray.push({
                        routeName: rowObject["Route Name"]?.trim() || "",
                        title: rowObject["Title"]?.trim() || "",
                        status:
                          rowObject["Status"] === "Active" ||
                          rowObject["Status"] === "true" ||
                          rowObject["Status"] === "1",
                        reserve: reserveValue,
                        smRouteId: rowObject["SM Route ID"]?.trim() || "",
                        content: rowObject["Content"]?.trim() || "",
                        schoolId: rowObject["School ID"]?.trim() || "",
                        cityCode: rowObject["City Code"]?.trim() || "",
                        action: action as "register" | "update",
                      });
                    }

                    if (routeDataArray.length === 0) {
                      setExcelError("Excel file contains no valid data rows.");
                      return;
                    }

                    if (!checkExcelDuplicates(routeDataArray)) {
                      return;
                    }

                    setIsSubmitting(true);
                    const failedRegistrations: string[] = [];
                    let successCount = 0;

                    for (const routeData of routeDataArray) {
                      try {
                        const isUpdate = routeData.action === "update";
                        const url = isUpdate
                          ? `${process.env.NEXT_PUBLIC_API_BASE_URL}/route/update/${routeData.smRouteId}`
                          : `${process.env.NEXT_PUBLIC_API_BASE_URL}/route/register`;
                        const method = isUpdate ? "PUT" : "POST";

                        if (isUpdate && !routeData.smRouteId) {
                          failedRegistrations.push(
                            `${routeData.routeName || "Unknown"}: SM Route ID required for update`
                          );
                          continue;
                        }

                        const requestBody: Partial<ApiFormData> = isUpdate
                          ? {}
                          : {
                              routeName: routeData.routeName,
                              title: routeData.title,
                              status: routeData.status ? 1 : 0,
                              reserve: routeData.reserve,
                              smRouteId: routeData.smRouteId,
                              content: routeData.content,
                              schoolId: routeData.schoolId,
                              cityCode: routeData.cityCode,
                            };

                        if (isUpdate) {
                          if (routeData.routeName) requestBody.routeName = routeData.routeName;
                          if (routeData.title) requestBody.title = routeData.title;
                          if (routeData.status !== undefined)
                            requestBody.status = routeData.status ? 1 : 0;
                          if (routeData.reserve !== undefined)
                            requestBody.reserve = routeData.reserve;
                          if (routeData.content) requestBody.content = routeData.content;
                          if (routeData.schoolId) requestBody.schoolId = routeData.schoolId;
                          if (routeData.cityCode) requestBody.cityCode = routeData.cityCode;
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
                            `${routeData.routeName || routeData.smRouteId || "Unknown"}: ${
                              responseData.message || "Request failed"
                            }`
                          );
                        } else {
                          successCount++;
                        }
                      } catch {
                        failedRegistrations.push(
                          `${routeData.routeName || routeData.smRouteId || "Unknown"}: Network or unexpected error`
                        );
                      }
                    }

                    setIsSubmitting(false);

                    if (failedRegistrations.length === 0) {
                      setAlertMessage(`${successCount} routes processed successfully`);
                      resetForm(false);
                      setExcelError(null);
                    } else {
                      const message = [
                        `${successCount} routes processed successfully`,
                        `Failed to process ${failedRegistrations.length} routes:`,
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