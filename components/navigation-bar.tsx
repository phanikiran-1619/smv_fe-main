"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { useState } from "react";

export function NavigationBar() {
  const pathname = usePathname();
  const router = useRouter();

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const handleLogout = () => {
    localStorage.clear();
    sessionStorage.clear();
    router.push("/");
  };

  const confirmLogout = () => {
    setShowLogoutConfirm(true);
  };

  const showLogoutButton = pathname !== "/" && !pathname.includes("login");
  const isAdminSelectionPage = pathname === "/admin-selection";
  const isNotificationPage = pathname === "/chosen";
  const hideBackButton = ["/chosen", "/student-selection", "/admin-selection"].includes(pathname);

  return (
    <>
      <nav className="bg-gray-900/80 backdrop-blur-sm text-white py-4 shadow-md">
        <div className="container mx-auto px-4 flex justify-between items-center">
          {/* Logo */}
          <Link href="/">
            <h1 className="text-2xl font-bold">
              <span className="text-yellow-400">School Bus</span> Tracker
            </h1>
          </Link>

          {/* Conditional Buttons */}
          <div className="flex gap-4 items-center">
            {isAdminSelectionPage && (
              <Link href="/notification">
                <button
                  className={`p-2 rounded-full transition-colors duration-300 ${
                    isNotificationPage
                      ? "bg-purple-600 text-purple-200"
                      : "bg-gray-750 hover:bg-gray-600"
                  }`}
                >
                  <Bell
                    className={`w-6 h-6 ${
                      isNotificationPage
                        ? "text-purple-200"
                        : "text-purple-400 hover:text-purple-300"
                    }`}
                  />
                </button>
              </Link>
            )}

            {!hideBackButton && pathname !== "/" && (
              <button
                onClick={() => router.back()}
                className="bg-gray-750 hover:bg-gray-600 px-4 py-2 rounded-full"
              >
                Back
              </button>
            )}

            {showLogoutButton && (
              <button
                onClick={confirmLogout}
                className="bg-red-600 hover:bg-red-500 px-4 py-2 rounded-full"
              >
                Logout
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* Logout Confirmation Popup */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
          <div className="bg-gray-800 text-white p-6 rounded-xl shadow-lg w-80">
            <h2 className="text-lg font-bold mb-4">Confirm Logout</h2>
            <p className="mb-4">Do you really want to logout?</p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="bg-gray-600 hover:bg-gray-500 px-4 py-2 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleLogout}
                className="bg-red-600 hover:bg-red-500 px-4 py-2 rounded-lg"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}