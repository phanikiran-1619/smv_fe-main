"use client";
import * as React from "react";
import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { getToken } from "@/lib/token";
import { countryCodes } from "@/lib/countryCodes";
import { SchoolSelect } from "@/components/ui/SchoolSelect";
import * as XLSX from "xlsx";

type FormData = {
  username: string;
  password: string;
  email: string;
  phone: string;
  firstName: string;
  lastName: string;
  countryCode: string;
  schoolId: string;
  smAdminId?: string; // Optional field
};

type AdminData = FormData & {
  action: "register" | "update";
};

export function AdminRegistrationForm() {
  const [formData, setFormData] = useState<FormData>({
    username: "",
    password: "",
    email: "",
    phone: "",
    firstName: "",
    lastName: "",
    countryCode: "IN",
    schoolId: "",
    smAdminId: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPageLoading, setIsPageLoading] = useState(true); // New state for initial page loading
  const [excelError, setExcelError] = useState<string | null>(null);
  const [isUpdateMode, setIsUpdateMode] = useState(false);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});

  // Simulate initial data fetching or setup after navigation
  useEffect(() => {
    const initializePage = async () => {
      try {
        // Replace with actual initialization logic (e.g., fetch schools, verify token)
        await new Promise((resolve) => setTimeout(resolve, 1000)); // Simulate 1-second delay
        setIsPageLoading(false); // Page is ready
      } catch (error) {
        console.error("Error initializing page:", error);
        setAlertMessage("Failed to load page data. Please try again.");
        setIsPageLoading(false);
      }
    };
    initializePage();
  }, []);

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof FormData, string>> = {};

    // Username: At least 3 characters, alphanumeric only, max 20 characters
    if (!isUpdateMode || formData.username) {
      if (!formData.username || formData.username.length < 3) {
        newErrors.username = "Username must be at least 3 characters long";
      } else if (!/^[a-zA-Z0-9]+$/.test(formData.username)) {
        newErrors.username = "Username must be alphanumeric";
      } else if (formData.username.length > 20) {
        newErrors.username = "Username must be 20 characters or less";
      }
    }

    // Password: Minimum 8 characters, one uppercase, one lowercase, one number, max 20 characters
    if (!isUpdateMode || formData.password) {
      if (!formData.password || formData.password.length < 8) {
        newErrors.password = "Password must be at least 8 characters long";
      } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password)) {
        newErrors.password = "Password must contain at least one uppercase, one lowercase, and one number";
      } else if (formData.password.length > 20) {
        newErrors.password = "Password must be 20 characters or less";
      }
    }

    // Email: Valid email format, max 50 characters
    if (!isUpdateMode || formData.email) {
      if (!formData.email || !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(formData.email)) {
        newErrors.email = "Please enter a valid email address";
      } else if (formData.email.length > 50) {
        newErrors.email = "Email must be 50 characters or less";
      }
    }

    // Phone: 10-12 digits only
    if (!isUpdateMode || formData.phone) {
      if (!formData.phone || !/^\d{10,12}$/.test(formData.phone)) {
        newErrors.phone = "Phone number must be 10 to 12 digits";
      }
    }

    // First Name: Letters only, minimum 2 characters, max 20 characters
    if (!isUpdateMode || formData.firstName) {
      if (!formData.firstName || formData.firstName.length < 2) {
        newErrors.firstName = "First name must be at least 2 characters long";
      } else if (!/^[a-zA-Z]+$/.test(formData.firstName)) {
        newErrors.firstName = "First name must contain letters only";
      } else if (formData.firstName.length > 20) {
        newErrors.firstName = "First name must be 20 characters or less";
      }
    }

    // Last Name: Letters only, minimum 2 characters, max 20 characters
    if (!isUpdateMode || formData.lastName) {
      if (!formData.lastName || formData.lastName.length < 2) {
        newErrors.lastName = "Last name must be at least 2 characters long";
      } else if (!/^[a-zA-Z]+$/.test(formData.lastName)) {
        newErrors.lastName = "Last name must contain letters only";
      } else if (formData.lastName.length > 20) {
        newErrors.lastName = "Last name must be 20 characters or less";
      }
    }

    // Country Code: Must be selected
    if (!isUpdateMode || formData.countryCode) {
      if (!formData.countryCode) {
        newErrors.countryCode = "Please select a country code";
      }
    }

    // School ID: Must be selected
    if (!isUpdateMode || formData.schoolId) {
      if (!formData.schoolId) {
        newErrors.schoolId = "Please select a school";
      }
    }

    // SM Admin ID: Required in update mode, alphanumeric if provided, max 10 characters
    if (isUpdateMode) {
      if (!formData.smAdminId) {
        newErrors.smAdminId = "SM Admin ID is required for update";
      } else if (!/^[a-zA-Z0-9]+$/.test(formData.smAdminId)) {
        newErrors.smAdminId = "SM Admin ID must be alphanumeric";
      } else if (formData.smAdminId.length > 10) {
        newErrors.smAdminId = "SM Admin ID must be 10 characters or less";
      }
    } else if (formData.smAdminId) {
      if (!/^[a-zA-Z0-9]+$/.test(formData.smAdminId)) {
        newErrors.smAdminId = "SM Admin ID must be alphanumeric";
      } else if (formData.smAdminId.length > 10) {
        newErrors.smAdminId = "SM Admin ID must be 10 characters or less";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value.trim() });
    setErrors({ ...errors, [name]: undefined }); // Clear error on change
  };

  const resetForm = () => {
    setFormData({
      username: "",
      password: "",
      email: "",
      phone: "",
      firstName: "",
      lastName: "",
      countryCode: "IN",
      schoolId: "",
      smAdminId: "",
    });
    setIsUpdateMode(false);
    setExcelError(null);
    setErrors({});
  };

  const checkExistingAdmin = async (field: string, value: string) => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/check?${field}=${value}`,
        {
          headers: { Authorization: `Bearer ${getToken()}` },
        }
      );
      const data = await response.json();
      if (data.exists) {
        setAlertMessage(`This ${field} is already in use`);
        return false;
      }
      return true;
    } catch {
      setAlertMessage(`Error checking ${field}`);
      return false;
    }
  };

  const checkExcelDuplicates = (adminDataArray: AdminData[]) => {
    const seenUsernames = new Set<string>();
    const seenEmails = new Set<string>();
    const seenSmAdminIds = new Set<string>();

    for (let i = 0; i < adminDataArray.length; i++) {
      const admin = adminDataArray[i];
      if (seenUsernames.has(admin.username)) {
        setExcelError(`Row ${i + 2}: Duplicate username: ${admin.username}`);
        return false;
      }
      if (seenEmails.has(admin.email)) {
        setExcelError(`Row ${i + 2}: Duplicate email: ${admin.email}`);
        return false;
      }
      if (admin.smAdminId && seenSmAdminIds.has(admin.smAdminId)) {
        setExcelError(`Row ${i + 2}: Duplicate SM Admin ID: ${admin.smAdminId}`);
        return false;
      }
      seenUsernames.add(admin.username);
      seenEmails.add(admin.email);
      if (admin.smAdminId) seenSmAdminIds.add(admin.smAdminId);
    }
    return true;
  };

  // Show loading state while the page is initializing
  if (isPageLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-900">
        <h2 className="text-2xl font-semibold text-white">Loading Admin Registration...</h2>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Custom Alert Modal */}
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

          // Validate form inputs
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

          // Validate username and email for registration
          if (!isUpdateMode) {
            if (!(await checkExistingAdmin("username", formData.username))) {
              setIsSubmitting(false);
              return;
            }
            if (!(await checkExistingAdmin("email", formData.email))) {
              setIsSubmitting(false);
              return;
            }
          }

          try {
            if (isUpdateMode) {
              const updateBody: Partial<FormData> = {};
              if (formData.username) updateBody.username = formData.username;
              if (formData.password) updateBody.password = formData.password;
              if (formData.email) updateBody.email = formData.email.toLowerCase();
              if (formData.phone) updateBody.phone = formData.phone;
              if (formData.firstName) updateBody.firstName = formData.firstName;
              if (formData.lastName) updateBody.lastName = formData.lastName;
              if (formData.countryCode) updateBody.countryCode = formData.countryCode;
              if (formData.schoolId) updateBody.schoolId = formData.schoolId;
              if (formData.smAdminId) updateBody.smAdminId = formData.smAdminId;

              const response = await fetch(
                `${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/update/${formData.smAdminId}`,
                {
                  method: "PUT",
                  headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`,
                  },
                  body: JSON.stringify(updateBody),
                }
              );

              const responseText = await response.text();
              if (!response.ok) {
                throw new Error(responseText || "Update failed");
              }

              setAlertMessage(responseText);
              resetForm();
            } else {
              const registerBody: FormData = {
                username: formData.username,
                password: formData.password,
                email: formData.email.toLowerCase(),
                phone: formData.phone,
                firstName: formData.firstName,
                lastName: formData.lastName,
                countryCode: formData.countryCode,
                schoolId: formData.schoolId,
                smAdminId: formData.smAdminId || undefined,
              };

              const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/register`, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  "Authorization": `Bearer ${token}`,
                },
                body: JSON.stringify(registerBody),
              });

              const responseData = await response.json();
              if (!response.ok) {
                if (responseData.message.includes("Query did not return a unique result")) {
                  throw new Error(
                    "Registration failed: Username or Email already exists. Please use unique values."
                  );
                }
                throw new Error(responseData.message || "Registration failed");
              }

              setAlertMessage(`Registration successful: ${JSON.stringify(responseData)}`);
              resetForm();
            }
          } catch (error) {
            console.error("Error:", error);
            setAlertMessage(error instanceof Error ? error.message : `${isUpdateMode ? "Update" : "Registration"} failed`);
          } finally {
            setIsSubmitting(false);
          }
        }}
        className="space-y-6 bg-gray-900 p-6 rounded-lg max-w-2xl mx-auto"
      >
        <div className="text-2xl font-bold text-center text-white mb-4">
          Admin {isUpdateMode ? "Update" : "Registration"}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label htmlFor="username" className="text-gray-300">
              Username:
            </Label>
            <Input
              id="username"
              name="username"
              placeholder="Enter Username"
              value={formData.username}
              onChange={handleChange}
              maxLength={20}
              required={!isUpdateMode}
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.username ? "border-red-500" : ""}`}
            />
            {errors.username && <p className="text-red-500 text-sm">{errors.username}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="password" className="text-gray-300">
              Password:
            </Label>
            <Input
              id="password"
              name="password"
              type="password"
              placeholder="Enter Password"
              value={formData.password}
              onChange={handleChange}
              maxLength={20}
              required={!isUpdateMode}
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.password ? "border-red-500" : ""}`}
            />
            {errors.password && <p className="text-red-500 text-sm">{errors.password}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="email" className="text-gray-300">
              Email:
            </Label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="Enter Email"
              value={formData.email}
              onChange={handleChange}
              maxLength={50}
              required={!isUpdateMode}
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.email ? "border-red-500" : ""}`}
            />
            {errors.email && <p className="text-red-500 text-sm">{errors.email}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone" className="text-gray-300">
              Phone:
            </Label>
            <Input
              id="phone"
              name="phone"
              placeholder="Enter Phone"
              value={formData.phone}
              onChange={handleChange}
              maxLength={12}
              pattern="\d*"
              required={!isUpdateMode}
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.phone ? "border-red-500" : ""}`}
            />
            {errors.phone && <p className="text-red-500 text-sm">{errors.phone}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="firstName" className="text-gray-300">
              First Name:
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
              Last Name:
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
            <Label htmlFor="countryCode" className="text-gray-300">
              Country Code:
            </Label>
            <select
              id="countryCode"
              name="countryCode"
              value={formData.countryCode}
              onChange={handleChange}
              required={!isUpdateMode}
              className={`h-9 w-full p-0.5 text-white bg-gray-800/50 border border-gray-700 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition duration-200 ease-in-out ${errors.countryCode ? "border-red-500" : ""}`}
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
            {errors.countryCode && <p className="text-red-500 text-sm">{errors.countryCode}</p>}
          </div>
          <div className={`space-y-2 ${errors.schoolId ? "border border-red-500 rounded" : ""}`}>
            <Label htmlFor="schoolId" className="text-gray-300"></Label>
            <SchoolSelect
              value={formData.schoolId}
              onChange={(value) => {
                setFormData({ ...formData, schoolId: value });
                setErrors({ ...errors, schoolId: undefined });
              }}
            />
            {errors.schoolId && <p className="text-red-500 text-sm">{errors.schoolId}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="smAdminId" className="text-gray-300">
              SM Admin ID:
            </Label>
            <Input
              id="smAdminId"
              name="smAdminId"
              placeholder="Enter SM Admin ID"
              value={formData.smAdminId}
              onChange={handleChange}
              maxLength={10}
              required={isUpdateMode}
              className={`bg-gray-800/50 border-gray-700 text-white placeholder:text-gray-500 ${errors.smAdminId ? "border-red-500" : ""}`}
            />
            {errors.smAdminId && <p className="text-red-500 text-sm">{errors.smAdminId}</p>}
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
                    const requiredHeaders = [
                      "Username",
                      "Password",
                      "Email",
                      "Phone",
                      "First Name",
                      "Last Name",
                      "Country Code",
                      "School ID",
                    ];
                    const missingRequiredHeaders = requiredHeaders.filter(
                      (header) => !headers.includes(header)
                    );
                    if (missingRequiredHeaders.length > 0) {
                      setExcelError(`Missing required headers: ${missingRequiredHeaders.join(", ")}`);
                      return;
                    }

                    const adminDataArray: AdminData[] = [];
                    for (let i = 1; i < jsonData.length; i++) {
                      const row = jsonData[i];
                      if (!row || row.length === 0) continue;

                      const rowObject = headers.reduce((obj, header, index) => {
                        obj[header] = String(row[index] ?? "");
                        return obj;
                      }, {} as Record<string, string>);

                      if (
                        !rowObject["Username"] ||
                        !rowObject["Password"] ||
                        !rowObject["Email"] ||
                        !rowObject["Phone"] ||
                        !rowObject["First Name"] ||
                        !rowObject["Last Name"] ||
                        !rowObject["Country Code"] ||
                        !rowObject["School ID"]
                      ) {
                        setExcelError(
                          `Row ${i + 1}: Missing required fields (Username, Password, Email, Phone, First Name, Last Name, Country Code, School ID)`
                        );
                        return;
                      }

                      if (!countryCodes.some((code) => code.id === rowObject["Country Code"])) {
                        setExcelError(`Row ${i + 1}: Invalid Country Code: ${rowObject["Country Code"]}`);
                        return;
                      }

                      if (rowObject["Username"].length > 20) {
                        setExcelError(`Row ${i + 1}: Username must be 20 characters or less`);
                        return;
                      }
                      if (rowObject["Password"].length > 20) {
                        setExcelError(`Row ${i + 1}: Password must be 20 characters or less`);
                        return;
                      }
                      if (rowObject["Email"].length > 50) {
                        setExcelError(`Row ${i + 1}: Email must be 50 characters or less`);
                        return;
                      }
                      if (rowObject["Phone"].length > 12 || !/^\d*$/.test(rowObject["Phone"])) {
                        setExcelError(`Row ${i + 1}: Phone must be 12 digits or less and contain only numbers`);
                        return;
                      }
                      if (rowObject["First Name"].length > 20) {
                        setExcelError(`Row ${i + 1}: First Name must be 20 characters or less`);
                        return;
                      }
                      if (rowObject["Last Name"].length > 20) {
                        setExcelError(`Row ${i + 1}: Last Name must be 20 characters or less`);
                        return;
                      }
                      if (rowObject["SM Admin ID"] && rowObject["SM Admin ID"].length > 10) {
                        setExcelError(`Row ${i + 1}: SM Admin ID must be 10 characters or less`);
                        return;
                      }
                      if (rowObject["SM Admin ID"] && !/^[a-zA-Z0-9]+$/.test(rowObject["SM Admin ID"])) {
                        setExcelError(`Row ${i + 1}: SM Admin ID must be alphanumeric`);
                        return;
                      }

                      const action = rowObject["Action"] ? rowObject["Action"].toLowerCase() : "register";
                      if (action !== "register" && action !== "update") {
                        setExcelError(`Row ${i + 1}: Invalid Action value. Must be "Register" or "Update"`);
                        return;
                      }

                      adminDataArray.push({
                        username: rowObject["Username"].trim(),
                        password: rowObject["Password"],
                        email: rowObject["Email"].trim().toLowerCase(),
                        phone: rowObject["Phone"].trim(),
                        firstName: rowObject["First Name"].trim(),
                        lastName: rowObject["Last Name"].trim(),
                        countryCode: rowObject["Country Code"],
                        schoolId: rowObject["School ID"],
                        smAdminId: rowObject["SM Admin ID"]?.trim() || "",
                        action: action as "register" | "update",
                      });
                    }

                    if (adminDataArray.length === 0) {
                      setExcelError("Excel file contains no valid data rows.");
                      return;
                    }

                    if (!checkExcelDuplicates(adminDataArray)) {
                      setIsSubmitting(false);
                      return;
                    }

                    setIsSubmitting(true);
                    const failedRegistrations: string[] = [];
                    let successCount = 0;

                    for (const adminData of adminDataArray) {
                      try {
                        const isUpdate = adminData.action === "update";
                        const url = isUpdate
                          ? `${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/update/${adminData.smAdminId}`
                          : `${process.env.NEXT_PUBLIC_API_BASE_URL}/admin/register`;
                        const method = isUpdate ? "PUT" : "POST";

                        if (isUpdate && !adminData.smAdminId) {
                          failedRegistrations.push(`${adminData.username}: SM Admin ID required for update`);
                          continue;
                        }

                        const requestBody: Partial<FormData> = {
                          username: adminData.username,
                          password: adminData.password,
                          email: adminData.email.toLowerCase(),
                          phone: adminData.phone,
                          firstName: adminData.firstName,
                          lastName: adminData.lastName,
                          countryCode: adminData.countryCode,
                          schoolId: adminData.schoolId,
                        };

                        if (adminData.smAdminId) {
                          requestBody.smAdminId = adminData.smAdminId;
                        }

                        const response = await fetch(url, {
                          method,
                          headers: {
                            "Content-Type": "application/json",
                            "Authorization": `Bearer ${token}`,
                          },
                          body: JSON.stringify(requestBody),
                        });

                        if (isUpdate) {
                          const responseText = await response.text();
                          if (!response.ok) {
                            failedRegistrations.push(`${adminData.username}: ${responseText || "Update failed"}`);
                          } else {
                            successCount++;
                          }
                        } else {
                          const responseData = await response.json();
                          if (!response.ok) {
                            if (responseData.message.includes("Query did not return a unique result")) {
                              failedRegistrations.push(
                                `${adminData.username}: Username or Email already exists`
                              );
                            } else {
                              failedRegistrations.push(
                                `${adminData.username}: ${responseData.message || "Registration failed"}`
                              );
                            }
                          } else {
                            successCount++;
                          }
                        }
                      } catch {
                        failedRegistrations.push(`${adminData.username}: Network or unexpected error`);
                      }
                    }

                    setIsSubmitting(false);

                    if (failedRegistrations.length === 0) {
                      setAlertMessage(`${successCount} admins processed successfully`);
                      resetForm();
                      setExcelError(null);
                    } else {
                      const message = [
                        `${successCount} admins processed successfully`,
                        `Failed to process ${failedRegistrations.length} admins:`,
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
            disabled={isSubmitting || isUpdateMode}
          >
            {isSubmitting && !isUpdateMode ? "Registering..." : "Register"}
          </Button>
          <Button
            type="submit"
            onClick={() => !isUpdateMode && setIsUpdateMode(true)}
            className="w-full bg-blue-400 hover:bg-blue-500 text-black font-semibold py-2"
            disabled={isSubmitting}
          >
            {isSubmitting && isUpdateMode ? "Updating..." : "Update"}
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