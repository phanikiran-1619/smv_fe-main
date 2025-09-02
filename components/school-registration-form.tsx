"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getToken } from "@/lib/token";
import { countryCodes } from "@/lib/countryCodes";
import * as XLSX from "xlsx";

// Define the base data type for the form
type SchoolData = {
  schoolId: string;
  name: string;
  countryId: string;
  provId: string;
  areaId: string;
  entityId: string;
  contactName: string;
  contactNum: string;
  status: boolean | number;
};

// Define the type for Excel data with action field
type SchoolExcelData = SchoolData & {
  action: "register" | "update";
};

export function SchoolRegistrationForm() {
  const [formData, setFormData] = useState<SchoolData>({
    schoolId: "",
    name: "",
    countryId: "IN",
    provId: "",
    areaId: "",
    entityId: "",
    contactName: "",
    contactNum: "",
    status: true,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPageLoading, setIsPageLoading] = useState(true);
  const [excelError, setExcelError] = useState<string | null>(null);
  const [isUpdateMode, setIsUpdateMode] = useState(false);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof SchoolData, string>>>({});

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
        setIsPageLoading(false);
      } catch {
        setAlertMessage("Failed to load page. Please try again.");
        setIsPageLoading(false);
      }
    };
    initializePage();
  }, []);

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof SchoolData, string>> = {};

    // School ID: Alphanumeric, max 8 characters, required in both modes
    if (!formData.schoolId) {
      newErrors.schoolId = "School ID is required";
    } else if (!/^[a-zA-Z0-9]+$/.test(formData.schoolId)) {
      newErrors.schoolId = "School ID must be alphanumeric";
    } else if (formData.schoolId.length > 8) {
      newErrors.schoolId = "School ID must be 8 characters or less";
    }

    // Name: Letters only, minimum 2 characters, max 20 characters
    if (!isUpdateMode || formData.name) {
      if (!formData.name || formData.name.length < 2) {
        newErrors.name = "School name must be at least 2 characters long";
      } else if (!/^[a-zA-Z\s]+$/.test(formData.name)) {
        newErrors.name = "School name must contain letters only (spaces allowed)";
      } else if (formData.name.length > 20) {
        newErrors.name = "School name must be 20 characters or less";
      }
    }

    // Country ID: Must be selected
    if (!isUpdateMode || formData.countryId) {
      if (!formData.countryId) {
        newErrors.countryId = "Please select a country code";
      }
    }

    // Province ID: Alphanumeric, max 3 characters, optional
    if (formData.provId) {
      if (!/^[a-zA-Z0-9]+$/.test(formData.provId)) {
        newErrors.provId = "Province ID must be alphanumeric";
      } else if (formData.provId.length > 3) {
        newErrors.provId = "Province ID must be 3 characters or less";
      }
    }

    // Area ID: Alphanumeric, max 3 characters, optional
    if (formData.areaId) {
      if (!/^[a-zA-Z0-9]+$/.test(formData.areaId)) {
        newErrors.areaId = "Area ID must be alphanumeric";
      } else if (formData.areaId.length > 3) {
        newErrors.areaId = "Area ID must be 3 characters or less";
      }
    }

    // Entity ID: Alphanumeric, max 3 characters, optional
    if (formData.entityId) {
      if (!/^[a-zA-Z0-9]+$/.test(formData.entityId)) {
        newErrors.entityId = "Entity ID must be alphanumeric";
      } else if (formData.entityId.length > 3) {
        newErrors.entityId = "Entity ID must be 3 characters or less";
      }
    }

    // Contact Name: Letters only, max 20 characters, optional
    if (formData.contactName) {
      if (!/^[a-zA-Z\s]+$/.test(formData.contactName)) {
        newErrors.contactName = "Contact name must contain letters only (spaces allowed)";
      } else if (formData.contactName.length > 20) {
        newErrors.contactName = "Contact name must be 20 characters or less";
      }
    }

    // Contact Number: 10 digits only, optional
    if (formData.contactNum) {
      if (!/^\d{10}$/.test(formData.contactNum)) {
        newErrors.contactNum = "Contact number must be 10 digits";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type, checked } = event.target as HTMLInputElement;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value.trim(),
    });
    setErrors({ ...errors, [name]: undefined });
  };

  const resetForm = (newUpdateMode: boolean = false) => {
    setFormData({
      schoolId: "",
      name: "",
      countryId: "IN",
      provId: "",
      areaId: "",
      entityId: "",
      contactName: "",
      contactNum: "",
      status: true,
    });
    setIsUpdateMode(newUpdateMode);
    setExcelError(null);
    setErrors({});
  };

  const checkExistingSchool = async (schoolId: string) => {
    try {
      const token = getToken();
      if (!token) {
        setAlertMessage("Please log in again.");
        return false;
      }
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/school/check?schoolId=${schoolId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await response.json();
      if (data.exists && !isUpdateMode) {
        setAlertMessage(`This School ID is already in use`);
        return false;
      }
      return !data.exists || isUpdateMode;
    } catch {
      setAlertMessage(`Error checking School ID`);
      return false;
    }
  };

  const checkExcelDuplicates = (schoolDataArray: SchoolExcelData[]) => {
    const seenSchoolIds = new Set<string>();

    for (let i = 0; i < schoolDataArray.length; i++) {
      const school = schoolDataArray[i];
      if (school.schoolId && seenSchoolIds.has(school.schoolId)) {
        setExcelError(`Row ${i + 2}: Duplicate School ID: ${school.schoolId}`);
        return false;
      }
      if (school.schoolId) seenSchoolIds.add(school.schoolId);
    }
    return true;
  };

  // Show loading state while the page is initializing
  if (isPageLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-900">
        <h2 className="text-2xl font-semibold text-white">Loading School Registration...</h2>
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

          if (!isUpdateMode && formData.schoolId) {
            if (!(await checkExistingSchool(formData.schoolId))) {
              setIsSubmitting(false);
              return;
            }
          }

          try {
            if (isUpdateMode) {
              const updateBody: Partial<SchoolData> = {};
              if (formData.name) updateBody.name = formData.name;
              if (formData.countryId) updateBody.countryId = formData.countryId;
              if (formData.provId) updateBody.provId = formData.provId;
              if (formData.areaId) updateBody.areaId = formData.areaId;
              if (formData.entityId) updateBody.entityId = formData.entityId;
              if (formData.contactName) updateBody.contactName = formData.contactName;
              if (formData.contactNum) updateBody.contactNum = formData.contactNum;
              updateBody.status = formData.status ? 1 : 0;

              const response = await fetch(
                `${process.env.NEXT_PUBLIC_API_BASE_URL}/school/update?id=${formData.schoolId}`,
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

              setAlertMessage(responseData.message || "School updated successfully");
              resetForm(false);
            } else {
              const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/school/register`, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                  schoolId: formData.schoolId,
                  name: formData.name,
                  countryId: formData.countryId,
                  provId: formData.provId,
                  areaId: formData.areaId,
                  entityId: formData.entityId,
                  contactName: formData.contactName,
                  contactNum: formData.contactNum,
                  status: formData.status ? 1 : 0,
                }),
              });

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
          School {isUpdateMode ? "Update" : "Registration"}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label htmlFor="schoolId" className="text-gray-300">
              School ID:
            </Label>
            <Input
              id="schoolId"
              name="schoolId"
              placeholder="Enter School ID"
              value={formData.schoolId}
              onChange={handleChange}
              maxLength={8}
              required
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.schoolId ? "border-red-500" : ""}`}
              disabled={isSubmitting}
            />
            {errors.schoolId && <p className="text-red-500 text-sm">{errors.schoolId}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="name" className="text-gray-300">
              School Name:
            </Label>
            <Input
              id="name"
              name="name"
              placeholder="Enter School Name"
              value={formData.name}
              onChange={handleChange}
              maxLength={20}
              required={!isUpdateMode}
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.name ? "border-red-500" : ""}`}
              disabled={isSubmitting}
            />
            {errors.name && <p className="text-red-500 text-sm">{errors.name}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="countryId" className="text-gray-300">
              Country Code:
            </Label>
            <select
              id="countryId"
              name="countryId"
              value={formData.countryId}
              onChange={handleChange}
              required={!isUpdateMode}
              className={`h-9 w-full p-0.5 text-white bg-gray-800/50 border border-gray-700 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition duration-200 ease-in-out ${errors.countryId ? "border-red-500" : ""}`}
              disabled={isSubmitting}
            >
              <option value="" disabled>
                Select Country Code
              </option>
              {countryCodes.map((code) => (
                <option className="bg-gray-800" key={code.id} value={code.id}>
                  {code.country} - {code.id}
                </option>
              ))}
            </select>
            {errors.countryId && <p className="text-red-500 text-sm">{errors.countryId}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="provId" className="text-gray-300">
              Province ID:
            </Label>
            <Input
              id="provId"
              name="provId"
              placeholder="Enter Province ID"
              value={formData.provId}
              onChange={handleChange}
              maxLength={3}
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.provId ? "border-red-500" : ""}`}
              disabled={isSubmitting}
            />
            {errors.provId && <p className="text-red-500 text-sm">{errors.provId}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="areaId" className="text-gray-300">
              Area ID:
            </Label>
            <Input
              id="areaId"
              name="areaId"
              placeholder="Enter Area ID"
              value={formData.areaId}
              onChange={handleChange}
              maxLength={3}
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.areaId ? "border-red-500" : ""}`}
              disabled={isSubmitting}
            />
            {errors.areaId && <p className="text-red-500 text-sm">{errors.areaId}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="entityId" className="text-gray-300">
              Entity ID:
            </Label>
            <Input
              id="entityId"
              name="entityId"
              placeholder="Enter Entity ID"
              value={formData.entityId}
              onChange={handleChange}
              maxLength={3}
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.entityId ? "border-red-500" : ""}`}
              disabled={isSubmitting}
            />
            {errors.entityId && <p className="text-red-500 text-sm">{errors.entityId}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="contactName" className="text-gray-300">
              Contact Name:
            </Label>
            <Input
              id="contactName"
              name="contactName"
              placeholder="Enter Contact Name"
              value={formData.contactName}
              onChange={handleChange}
              maxLength={20}
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.contactName ? "border-red-500" : ""}`}
              disabled={isSubmitting}
            />
            {errors.contactName && <p className="text-red-500 text-sm">{errors.contactName}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="contactNum" className="text-gray-300">
              Contact Number:
            </Label>
            <Input
              id="contactNum"
              name="contactNum"
              placeholder="Enter Contact Number"
              value={formData.contactNum}
              onChange={handleChange}
              maxLength={10}
              pattern="\d*"
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.contactNum ? "border-red-500" : ""}`}
              disabled={isSubmitting}
            />
            {errors.contactNum && <p className="text-red-500 text-sm">{errors.contactNum}</p>}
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
                checked={formData.status as boolean}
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
                      ? ["School ID"]
                      : ["School ID", "School Name", "Country Code"];
                    const missingRequiredHeaders = requiredHeaders.filter(
                      (header) => !headers.includes(header)
                    );
                    if (missingRequiredHeaders.length > 0) {
                      setExcelError(`Missing required headers: ${missingRequiredHeaders.join(", ")}`);
                      return;
                    }

                    const schoolDataArray: SchoolExcelData[] = [];
                    for (let i = 1; i < jsonData.length; i++) {
                      const row = jsonData[i];
                      if (!row || row.length === 0) continue;

                      const rowObject = headers.reduce((obj, header, index) => {
                        obj[header] = String(row[index] ?? "");
                        return obj;
                      }, {} as Record<string, string>);

                      if (
                        !isUpdateMode &&
                        (!rowObject["School ID"] || !rowObject["School Name"] || !rowObject["Country Code"])
                      ) {
                        setExcelError(`Row ${i + 1}: Missing required fields (School ID, School Name, Country Code)`);
                        return;
                      }

                      if (!rowObject["School ID"] && isUpdateMode) {
                        setExcelError(`Row ${i + 1}: School ID is required for update`);
                        return;
                      }

                      if (!countryCodes.some((code) => code.id === rowObject["Country Code"])) {
                        setExcelError(`Row ${i + 1}: Invalid Country Code: ${rowObject["Country Code"]}`);
                        return;
                      }

                      if (rowObject["School ID"].length > 8) {
                        setExcelError(`Row ${i + 1}: School ID must be 8 characters or less`);
                        return;
                      }
                      if (!/^[a-zA-Z0-9]+$/.test(rowObject["School ID"])) {
                        setExcelError(`Row ${i + 1}: School ID must be alphanumeric`);
                        return;
                      }
                      if (rowObject["School Name"] && rowObject["School Name"].length > 20) {
                        setExcelError(`Row ${i + 1}: School Name must be 20 characters or less`);
                        return;
                      }
                      if (rowObject["School Name"] && !/^[a-zA-Z\s]+$/.test(rowObject["School Name"])) {
                        setExcelError(`Row ${i + 1}: School Name must contain letters only (spaces allowed)`);
                        return;
                      }
                      if (rowObject["Province ID"] && rowObject["Province ID"].length > 3) {
                        setExcelError(`Row ${i + 1}: Province ID must be 3 characters or less`);
                        return;
                      }
                      if (rowObject["Province ID"] && !/^[a-zA-Z0-9]+$/.test(rowObject["Province ID"])) {
                        setExcelError(`Row ${i + 1}: Province ID must be alphanumeric`);
                        return;
                      }
                      if (rowObject["Area ID"] && rowObject["Area ID"].length > 3) {
                        setExcelError(`Row ${i + 1}: Area ID must be 3 characters or less`);
                        return;
                      }
                      if (rowObject["Area ID"] && !/^[a-zA-Z0-9]+$/.test(rowObject["Area ID"])) {
                        setExcelError(`Row ${i + 1}: Area ID must be alphanumeric`);
                        return;
                      }
                      if (rowObject["Entity ID"] && rowObject["Entity ID"].length > 3) {
                        setExcelError(`Row ${i + 1}: Entity ID must be 3 characters or less`);
                        return;
                      }
                      if (rowObject["Entity ID"] && !/^[a-zA-Z0-9]+$/.test(rowObject["Entity ID"])) {
                        setExcelError(`Row ${i + 1}: Entity ID must be alphanumeric`);
                        return;
                      }
                      if (rowObject["Contact Name"] && rowObject["Contact Name"].length > 20) {
                        setExcelError(`Row ${i + 1}: Contact Name must be 20 characters or less`);
                        return;
                      }
                      if (rowObject["Contact Name"] && !/^[a-zA-Z\s]+$/.test(rowObject["Contact Name"])) {
                        setExcelError(`Row ${i + 1}: Contact Name must contain letters only (spaces allowed)`);
                        return;
                      }
                      if (
                        rowObject["Contact Number"] &&
                        (rowObject["Contact Number"].length > 10 || !/^\d*$/.test(rowObject["Contact Number"]))
                      ) {
                        setExcelError(`Row ${i + 1}: Contact Number must be 10 digits or less and contain only numbers`);
                        return;
                      }

                      const action = rowObject["Action"] ? rowObject["Action"].toLowerCase() : "register";
                      if (action !== "register" && action !== "update") {
                        setExcelError(`Row ${i + 1}: Invalid Action value. Must be "Register" or "Update"`);
                        return;
                      }

                      schoolDataArray.push({
                        schoolId: rowObject["School ID"].trim(),
                        name: rowObject["School Name"]?.trim() || "",
                        countryId: rowObject["Country Code"],
                        provId: rowObject["Province ID"]?.trim() || "",
                        areaId: rowObject["Area ID"]?.trim() || "",
                        entityId: rowObject["Entity ID"]?.trim() || "",
                        contactName: rowObject["Contact Name"]?.trim() || "",
                        contactNum: rowObject["Contact Number"]?.trim() || "",
                        status: rowObject["Status"] === "Active" || rowObject["Status"] === "true" || rowObject["Status"] === "1",
                        action: action as "register" | "update",
                      });
                    }

                    if (schoolDataArray.length === 0) {
                      setExcelError("Excel file contains no valid data rows.");
                    }

                    if (!checkExcelDuplicates(schoolDataArray)) {
                      return;
                    }

                    setIsSubmitting(true);
                    const failedRegistrations: string[] = [];
                    let successCount = 0;

                    for (const schoolData of schoolDataArray) {
                      try {
                        const isUpdate = schoolData.action === "update";
                        const url = isUpdate
                          ? `${process.env.NEXT_PUBLIC_API_BASE_URL}/school/update?id=${schoolData.schoolId}`
                          : `${process.env.NEXT_PUBLIC_API_BASE_URL}/school/register`;
                        const method = isUpdate ? "PUT" : "POST";

                        if (!isUpdate && schoolData.schoolId) {
                          if (!(await checkExistingSchool(schoolData.schoolId))) {
                            failedRegistrations.push(`${schoolData.schoolId}: School ID already exists`);
                            continue;
                          }
                        }

                        const requestBody: Partial<SchoolData> = isUpdate
                          ? {}
                          : {
                              schoolId: schoolData.schoolId,
                              name: schoolData.name,
                              countryId: schoolData.countryId,
                              provId: schoolData.provId,
                              areaId: schoolData.areaId,
                              entityId: schoolData.entityId,
                              contactName: schoolData.contactName,
                              contactNum: schoolData.contactNum,
                              status: schoolData.status ? 1 : 0,
                            };

                        if (isUpdate) {
                          if (schoolData.name) requestBody.name = schoolData.name;
                          if (schoolData.countryId) requestBody.countryId = schoolData.countryId;
                          if (schoolData.provId) requestBody.provId = schoolData.provId;
                          if (schoolData.areaId) requestBody.areaId = schoolData.areaId;
                          if (schoolData.entityId) requestBody.entityId = schoolData.entityId;
                          if (schoolData.contactName) requestBody.contactName = schoolData.contactName;
                          if (schoolData.contactNum) requestBody.contactNum = schoolData.contactNum;
                          requestBody.status = schoolData.status ? 1 : 0;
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
                            `${schoolData.schoolId}: ${responseData.message || "Request failed"}`
                          );
                        } else {
                          successCount++;
                        }
                      } catch {
                        failedRegistrations.push(
                          `${schoolData.schoolId}: Network or unexpected error`
                        );
                      }
                    }

                    setIsSubmitting(false);

                    if (failedRegistrations.length === 0) {
                      setAlertMessage(`${successCount} schools processed successfully`);
                      resetForm(false);
                      setExcelError(null);
                    } else {
                      const message = [
                        `${successCount} schools processed successfully`,
                        `Failed to process ${failedRegistrations.length} schools:`,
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