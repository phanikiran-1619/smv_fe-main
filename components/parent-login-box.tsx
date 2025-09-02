"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { setParentToken } from "@/lib/parent_token";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

// Define types for state and API response
interface LoginData {
  userName: string;
  password: string;
}

interface AuthResponse {
  token: string;
  roles: string[];
}

interface ApiError {
  message: string;
}

export function ParentLoginBox() {
  const router = useRouter();
  const [data, setData] = React.useState<LoginData>({ userName: "", password: "" });
  const [showModal, setShowModal] = React.useState(false);
  const [modalType, setModalType] = React.useState<"error" | "forgot" | "unauthorized" | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState("");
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
        throw new Error(errorData.message || "Parent sign-in failed");
      }

      const result: AuthResponse = await response.json();

      if (!result.roles || !result.roles.includes("PARENT")) {
        setErrorMessage("You are not authorized to access the parent portal.");
        setModalType("unauthorized");
        setShowModal(true);
        setIsLoading(false);
        throw new Error("Unauthorized access");
      }

      setParentToken(result.token);

      // Wait for remaining time to ensure 2-second minimum animation
      if (remainingTime > 0) {
        await new Promise((resolve) => setTimeout(resolve, remainingTime));
      }
      router.push("/student-selection");
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : "Invalid username or password.";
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

  return (
    <div className="relative w-full max-w-md mx-auto">
      <div className="absolute inset-0 bg-yellow-400 rounded-lg blur opacity-30"></div>
      <Card className="relative w-full bg-gray-800/90 backdrop-blur-sm text-white border-2 border-yellow-400 shadow-xl transition-all duration-300 animate-fade-in-up">
        <CardHeader className="space-y-2">
          <CardTitle className="text-3xl font-bold text-center">Parent Login</CardTitle>
          <CardDescription className="text-gray-300 text-center text-lg">
            Enter your credentials to access your account
          </CardDescription>
        </CardHeader>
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
                placeholder="Enter your username"
                value={data.userName}
                onChange={(e) => setData({ ...data, userName: e.target.value })}
                className="w-full bg-gray-700/90 border-gray-600 text-white focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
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
                placeholder="Enter your password"
                value={data.password}
                onChange={(e) => setData({ ...data, password: e.target.value })}
                className="w-full bg-gray-700/90 border-gray-600 text-white focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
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
                Forgot Password?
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
                <div id="modal-title" className="text-2xl font-bold text-gray-800">❌ Login Failed</div>
                <p className="text-gray-600 mt-2">{errorMessage}</p>
              </>
            ) : modalType === "unauthorized" ? (
              <>
                <div id="modal-title" className="text-2xl font-bold text-gray-800">🚫 Unauthorized Access</div>
                <p className="text-gray-600 mt-2">{errorMessage}</p>
              </>
            ) : (
              <>
                <div id="modal-title" className="text-2xl font-bold text-gray-800">🔒 Forgot Password?</div>
                <p className="text-gray-600 mt-2">
                  Please consult the school admin for password recovery assistance.
                </p>
              </>
            )}
            <div className="mt-4 flex justify-center">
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