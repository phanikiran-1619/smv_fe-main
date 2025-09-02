"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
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

export function SchoolLoginBox() {
  const router = useRouter();
  const [showOTP, setShowOTP] = React.useState(false);
  const [otp, setOTP] = React.useState(["", "", "", "", "", ""]);
  const [data, setData] = React.useState({ username: "", password: "" });
  const [showModal, setShowModal] = React.useState(false);
  const [modalType, setModalType] = React.useState<"error" | "forgot" | "reset" | "unauthorized" | null>(null);
  const [token, setToken] = React.useState("");
  const [username, setUsername] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);
  const [resetData, setResetData] = React.useState({ username: "", password: "" });
  const [isResetting, setIsResetting] = React.useState(false);

  const signinHandler = async () => {
    setIsLoading(true);
    setShowModal(false);

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/signin`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Client-Type": "web",
        },
        body: JSON.stringify({ 
          userName: data.username, 
          password: data.password 
        }),
      });

      if (!response.ok) {
        throw new Error("School sign-in failed");
      }

      const result = await response.json();

      if (result.token) {
        localStorage.setItem("adminToken", result.token);
      }

      if (result.twoFactorAuthentication) {
        setShowOTP(true);
        setToken(result.token);
        setUsername(result.username);
        setIsLoading(false);
      } else if (result.roles && result.roles.includes("SUPERADMIN")) {
        router.push("/chosen");
      } else {
        setModalType("unauthorized");
        setShowModal(true);
        setIsLoading(false);
        throw new Error("Unauthorized access");
      }
    } catch {
      setModalType("error");
      setShowModal(true);
      setIsLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    await signinHandler();
  };

  const handleOTPChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;

    const newOTP = [...otp];
    newOTP[index] = value;
    setOTP(newOTP);

    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`) as HTMLInputElement;
      if (nextInput) nextInput.focus();
    }
  };

  const handleVerifyOTP = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/otp/verify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Client-Type": "web",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({
          username: username,
          otp: otp.join(""),
        }),
      });
      if (!response.ok) {
        throw new Error("OTP verification failed");
      }
      const result = await response.json();
      if (result.roles && result.roles.includes("SUPERADMIN")) {
        router.push("/chosen");
      } else {
        setModalType("unauthorized");
        setShowModal(true);
        throw new Error("Unauthorized access");
      }
    } catch {
      setModalType("error");
      setShowModal(true);
    }
  };

  const handleResendOTP = () => {
    console.log("Resending OTP");
  };

  const handleForgotPassword = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setModalType("reset");
    setShowModal(true);
  };

  const handleResetPassword = async () => {
    if (!resetData.username || !resetData.password) {
      alert("Please fill in both username and password");
      return;
    }

    setIsResetting(true);

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/resetpassword`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userName: resetData.username,
          password: resetData.password,
        }),
      });

      if (!response.ok) {
        throw new Error("Password reset failed");
      }

      setIsResetting(false);
      alert("Your password has been successfully changed");
      setShowModal(false);
      setResetData({ username: "", password: "" });
      setData({ username: "", password: "" });
      setShowOTP(false);
    } catch {
      setIsResetting(false);
      setModalType("error");
      setShowModal(true);
    }
  };

  return (
    <div className="relative w-full">
      <div className="absolute inset-0 bg-yellow-400 rounded-lg blur opacity-30 animate-pulse"></div>
      <Card className="relative w-full bg-gray-800/90 backdrop-blur-sm text-white border-2 border-yellow-400 shadow-xl animate-fade-in-up animation-delay-600">
        <CardHeader className="space-y-2">
          <CardTitle className="text-3xl font-bold text-center">
            Super-admin
          </CardTitle>
          <CardDescription className="text-gray-300 text-center text-lg">
            {showOTP ? "Enter the OTP sent to your device" : "Enter your credentials to access your account"}
          </CardDescription>
        </CardHeader>
        {!showOTP ? (
          <form onSubmit={handleLogin}>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <label htmlFor="username" className="text-sm font-medium text-gray-300">
                  Username:
                </label>
                <Input 
                  id="username" 
                  type="text" 
                  required 
                  placeholder="Enter your Username"
                  value={data.username}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setData({ ...data, username: e.target.value })}
                  className="w-full bg-gray-700/90 border-gray-600 text-white focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
                  disabled={isLoading}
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
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setData({ ...data, password: e.target.value })}
                  className="w-full bg-gray-700/90 border-gray-600 text-white focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
                  disabled={isLoading}
                />
              </div>
              <div className="text-right">
                <Link href="#" onClick={handleForgotPassword} className="text-sm text-yellow-400 hover:underline">
                  Forgot password?
                </Link>
              </div>
            </CardContent>
            <CardFooter>
              <Button 
                type="submit"
                className="w-full bg-yellow-400 text-black hover:bg-yellow-500 transition-all duration-300 transform hover:scale-105"
                disabled={isLoading}
              >
                {isLoading ? "Logging In..." : "Login"}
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
                  />
                ))}
              </div>
              <div className="text-center">
                <button
                  type="button"
                  onClick={handleResendOTP}
                  className="text-sm text-yellow-400 hover:underline"
                >
                  Resend OTP
                </button>
              </div>
            </CardContent>
            <CardFooter>
              <Button 
                onClick={handleVerifyOTP}
                className="w-full bg-yellow-400 text-black hover:bg-yellow-500 transition-all duration-300 transform hover:scale-105"
              >
                Verify OTP
              </Button>
            </CardFooter>
          </form>
        )}

        {/* Alert Modal */}
        {showModal && (
          <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50">
            <div className="bg-white p-6 rounded-lg shadow-lg text-center w-96">
              {modalType === "error" ? (
                <>
                  <div className="text-2xl font-bold text-gray-800">❌ Login Failed</div>
                  <p className="text-gray-600 mt-2">Invalid username or password. Please try again.</p>
                  <button
                    onClick={() => setShowModal(false)}
                    className="mt-4 bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 transition-all"
                  >
                    Okay
                  </button>
                </>
              ) : modalType === "unauthorized" ? (
                <>
                  <div className="text-2xl font-bold text-gray-800">🚫 Unauthorized Access</div>
                  <p className="text-gray-600 mt-2">You are not authorized to access the admin panel.</p>
                  <button
                    onClick={() => setShowModal(false)}
                    className="mt-4 bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 transition-all"
                  >
                    Okay
                  </button>
                </>
              ) : modalType === "forgot" ? (
                <>
                  <div className="text-2xl font-bold text-gray-800">🔒 Forgot Password?</div>
                  <p className="text-gray-600 mt-2">
                    Please consult the super admin for password recovery assistance.
                  </p>
                  <button
                    onClick={() => setShowModal(false)}
                    className="mt-4 bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 transition-all"
                  >
                    Okay
                  </button>
                </>
              ) : (
                <>
                  <div className="text-2xl font-bold text-gray-800">🔑 Reset Password</div>
                  <div className="space-y-4 mt-4">
                    <Input
                      type="text"
                      placeholder="Enter Username"
                      value={resetData.username}
                      onChange={(e) => setResetData({ ...resetData, username: e.target.value })}
                      className="w-full border-gray-300 text-black"
                      disabled={isResetting}
                    />
                    <Input
                      type="password"
                      placeholder="Enter New Password"
                      value={resetData.password}
                      onChange={(e) => setResetData({ ...resetData, password: e.target.value })}
                      className="w-full border-gray-300 text-black"
                      disabled={isResetting}
                    />
                  </div>
                  <div className="mt-4 flex justify-center space-x-4">
                    <Button
                      onClick={handleResetPassword}
                      className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600 transition-all"
                      disabled={isResetting}
                    >
                      {isResetting ? "Resetting..." : "Reset"}
                    </Button>
                    <Button
                      onClick={() => setShowModal(false)}
                      className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600 transition-all"
                      disabled={isResetting}
                    >
                      Cancel
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}