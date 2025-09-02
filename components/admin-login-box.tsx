"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";

// Define types for state and API response
interface LoginData {
  userName: string;
  password: string;
}

interface EntityObj {
  id: number;
  firstName: string;
  lastName: string;
  status: string | null;
  schoolId: string;
}

interface AuthResponse {
  twoFactorAuthentication: boolean;
  token: string;
  username: string;
  id: number;
  roles: string[];
  entityObj: EntityObj;
}

interface ApiError {
  message: string;
}

export function AdminLoginBox() {
  const router = useRouter();
  const [showOTP, setShowOTP] = React.useState(false);
  const [otp, setOTP] = React.useState(["", "", "", "", "", ""]);
  const [data, setData] = React.useState<LoginData>({ userName: "", password: "" });
  const [token, setToken] = React.useState("");
  const [username, setUsername] = React.useState("");
  const [showModal, setShowModal] = React.useState(false);
  const [modalType, setModalType] = React.useState<"error" | "forgot" | "notAdmin" | "">("");
  const [errorMessage, setErrorMessage] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);
  const modalRef = React.useRef<HTMLDivElement>(null);

  // Handle Escape key to close modal and focus trapping
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowModal(false);
      }
    };

    const handleFocusTrap = (e: KeyboardEvent) => {
      if (!modalRef.current || !showModal) return;
      const focusableElements = modalRef.current.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      const firstElement = focusableElements[0] as HTMLElement;
      const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

      if (e.key === "Tab") {
        if (e.shiftKey && document.activeElement === firstElement) {
          e.preventDefault();
          lastElement.focus();
        } else if (!e.shiftKey && document.activeElement === lastElement) {
          e.preventDefault();
          firstElement.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keydown", handleFocusTrap);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keydown", handleFocusTrap);
    };
  }, [showModal]);

  // Validate environment variable
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!API_BASE_URL) {
    console.error("NEXT_PUBLIC_API_BASE_URL is not defined");
    throw new Error("API base URL is not configured");
  }

  // Handle sign-in request with minimum 2-second animation
  const signinHandler = async () => {
    try {
      // Basic input validation
      if (!data.userName.trim() || !data.password) {
        setErrorMessage("Username and password are required.");
        setModalType("error");
        setShowModal(true);
        return;
      }

      setIsLoading(true);
      const startTime = performance.now();
      const response = await fetch(`${API_BASE_URL}/auth/signin`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Client-Type": "web",
        },
        body: JSON.stringify({
          userName: data.userName.trim(),
          password: data.password,
        }),
      });

      const endTime = performance.now();
      const duration = endTime - startTime;
      const minAnimationTime = 2000; // 2 seconds
      const remainingTime = minAnimationTime - duration;

      if (!response.ok) {
        const errorData: ApiError = await response.json();
        throw new Error(errorData.message || "Sign-in failed");
      }

      const result: AuthResponse = await response.json();

      // Check if user has ADMIN role
      if (!result.roles.includes("ADMIN")) {
        setErrorMessage("You are not authorized to access the admin panel.");
        setModalType("notAdmin");
        setShowModal(true);
        setIsLoading(false);
        return;
      }

      // Store schoolId and token in localStorage
      if (result.entityObj?.schoolId) {
        localStorage.setItem("schoolId", result.entityObj.schoolId);
      }
      localStorage.setItem("adminToken", result.token);

      if (result.twoFactorAuthentication) {
        setShowOTP(true);
        setToken(result.token);
        setUsername(result.username);
        setIsLoading(false);
      } else {
        // Wait for remaining time to ensure 2-second minimum animation
        if (remainingTime > 0) {
          await new Promise((resolve) => setTimeout(resolve, remainingTime));
        }
        router.push("/admin-selection");
      }
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred.";
      setErrorMessage(errorMessage);
      setModalType("error");
      setShowModal(true);
      setIsLoading(false);
    }
  };

  // Handle form submission
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    await signinHandler();
  };

  // Handle OTP input change
  const handleOTPChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value) || value.length > 1) return;

    const newOTP = [...otp];
    newOTP[index] = value;
    setOTP(newOTP);

    // Auto-focus next input
    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`) as HTMLInputElement;
      nextInput?.focus();
    }
  };

  // Handle OTP verification with minimum 2-second animation
  const handleVerifyOTP = async () => {
    try {
      const otpValue = otp.join("");
      if (otpValue.length !== 6 || !/^\d{6}$/.test(otpValue)) {
        setErrorMessage("Please enter a valid 6-digit OTP.");
        setModalType("error");
        setShowModal(true);
        return;
      }

      setIsLoading(true);
      const startTime = performance.now();
      const response = await fetch(`${API_BASE_URL}/otp/verify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Client-Type": "web",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          username,
          otp: otpValue,
        }),
      });

      const endTime = performance.now();
      const duration = endTime - startTime;
      const minAnimationTime = 2000; // 2 seconds
      const remainingTime = minAnimationTime - duration;

      if (!response.ok) {
        const errorData: ApiError = await response.json();
        throw new Error(errorData.message || "OTP verification failed");
      }

      const result: AuthResponse = await response.json();

      // Check if user has ADMIN role
      if (!result.roles.includes("ADMIN")) {
        setErrorMessage("You are not authorized to access the admin panel.");
        setModalType("notAdmin");
        setShowModal(true);
        setIsLoading(false);
        return;
      }

      // Store token and schoolId in localStorage
      localStorage.setItem("adminToken", result.token);
      if (result.entityObj?.schoolId) {
        localStorage.setItem("schoolId", result.entityObj.schoolId);
      }

      // Wait for remaining time to ensure 2-second minimum animation
      if (remainingTime > 0) {
        await new Promise((resolve) => setTimeout(resolve, remainingTime));
      }
      router.push("/admin-selection");
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : "Invalid OTP. Please try again.";
      setErrorMessage(errorMessage);
      setModalType("error");
      setShowModal(true);
      setIsLoading(false);
    }
  };

  return (
    <div className="relative w-full max-w-md mx-auto">
      <div className="absolute inset-0 bg-yellow-400 rounded-lg blur opacity-30"></div>
      <Card className="relative w-full bg-gray-800/90 backdrop-blur-sm text-white border-2 border-yellow-400 shadow-xl transition-all duration-300 animate-fade-in-up">
        <CardHeader className="space-y-2">
          <CardTitle className="text-3xl font-bold text-center">School-Admin</CardTitle>
          <CardDescription className="text-gray-300 text-center text-lg">
            {showOTP ? "Enter the OTP sent to your device" : "Enter your credentials to access your account"}
          </CardDescription>
        </CardHeader>

        {!showOTP ? (
          <form onSubmit={handleLogin}>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <label htmlFor="userName" className="text-sm font-medium text-gray-300">
                  Username:
                </label>
                <Input
                  id="userName"
                  type="text"
                  required
                  placeholder="Enter your Username"
                  value={data.userName}
                  onChange={(e) => setData({ ...data, userName: e.target.value })}
                  className="w-full bg-gray-700/90 border-gray-600 text-white focus:ring-yellow-400 focus:border-yellow-400 placeholder-gray-400 transition-all duration-300"
                  disabled={isLoading}
                  aria-invalid={!!errorMessage && modalType === "error"}
                  aria-describedby="username-error"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="password" className="text-sm font-medium text-gray-300">
                  Password:
                </label>
                <Input
                  id="password"
                  type="password"
                  required
                  placeholder="Enter your Password"
                  value={data.password}
                  onChange={(e) => setData({ ...data, password: e.target.value })}
                  className="w-full bg-gray-700/90 border-gray-600 text-white focus:ring-yellow-400 focus:border-yellow-400 placeholder-gray-400 transition-all duration-300"
                  disabled={isLoading}
                  aria-invalid={!!errorMessage && modalType === "error"}
                  aria-describedby="password-error"
                />
              </div>

              <div className="text-right">
                <button
                  type="button"
                  onClick={() => {
                    setModalType("forgot");
                    setShowModal(true);
                  }}
                  className="text-sm text-yellow-400 hover:underline focus:outline-none focus:ring-2 focus:ring-yellow-400 transition-all duration-300"
                >
                  Forgot password?
                </button>
              </div>
            </CardContent>

            <CardFooter>
              <Button
                type="submit"
                disabled={isLoading}
                className={`w-full bg-yellow-400 text-black hover:bg-yellow-500 focus:outline-none focus:ring-2 focus:ring-yellow-400 transition-all duration-300 transform hover:scale-105 ${
                  isLoading ? "animate-pulse" : ""
                }`}
              >
                {isLoading ? "Logging in..." : "Login"}
              </Button>
            </CardFooter>
          </form>
        ) : (
          <form onSubmit={(e) => e.preventDefault()}>
            <CardContent className="space-y-6">
              <div className="flex justify-between space-x-2">
                {otp.map((digit, index) => (
                  <Input
                    key={index}
                    id={`otp-${index}`}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOTPChange(index, e.target.value)}
                    className="w-12 h-12 text-center text-2xl bg-gray-700/90 border-gray-600 text-white focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
                    disabled={isLoading}
                    aria-label={`OTP digit ${index + 1}`}
                  />
                ))}
              </div>
            </CardContent>

            <CardFooter>
              <Button
                onClick={handleVerifyOTP}
                disabled={isLoading}
                className={`w-full bg-yellow-400 text-black hover:bg-yellow-500 focus:outline-none focus:ring-2 focus:ring-yellow-400 transition-all duration-300 transform hover:scale-105 ${
                  isLoading ? "animate-pulse" : ""
                }`}
              >
                {isLoading ? "Verifying..." : "Verify OTP"}
              </Button>
            </CardFooter>
          </form>
        )}
      </Card>

      {/* Alert Modal */}
      {showModal && (
        <div
          ref={modalRef}
          className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50"
          role="dialog"
          aria-labelledby="modal-title"
          aria-modal="true"
        >
          <div className="bg-white p-6 rounded-lg shadow-lg text-center w-96">
            {modalType === "error" ? (
              <>
                <div id="modal-title" className="text-2xl font-bold text-gray-800">
                  ❌ Login Failed
                </div>
                <p className="text-gray-600 mt-2">{errorMessage}</p>
              </>
            ) : modalType === "notAdmin" ? (
              <>
                <div id="modal-title" className="text-2xl font-bold text-gray-800">
                  🚫 Unauthorized Access
                </div>
                <p className="text-gray-600 mt-2">{errorMessage}</p>
              </>
            ) : (
              <>
                <div id="modal-title" className="text-2xl font-bold text-gray-800">
                  🔒 Forgot Password?
                </div>
                <p className="text-gray-600 mt-2">
                  Please consult the school admin for password recovery assistance.
                </p>
              </>
            )}
            <div className="mt-4">
              <button
                onClick={() => setShowModal(false)}
                className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 transition-all duration-300"
                aria-label="Close modal"
              >
                Okay
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}