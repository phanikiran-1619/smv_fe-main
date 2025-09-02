"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { NavigationBar } from "@/components/navigation-bar"
import AdminOptions from "@/components/admin-options"
import { Client } from "@stomp/stompjs"
import { Bell, X } from "lucide-react"

interface Notification {
  id: string
  status: "Valid" | "Invalid"
  isValid: boolean
  confidence?: number
  message: string
  schoolId: string
  studentId: string
  timestamp: string
  base64?: string
}

export default function AdminSelection() {
  const router = useRouter()
  const [currentAlert, setCurrentAlert] = useState<Notification | null>(null)
  const [showPopup, setShowPopup] = useState(false)
  const [timeoutId, setTimeoutId] = useState<NodeJS.Timeout | null>(null)

  useEffect(() => {
    const token = localStorage.getItem("authToken") || "YOUR_AUTH_TOKEN"

    const client = new Client({
      brokerURL: `${process.env.NEXT_PUBLIC_API_BASE_URL2}/ws/student-validation`,
      connectHeaders: {
        Authorization: `Bearer ${token}`,
      },
      webSocketFactory: () =>
        new WebSocket(
          `${process.env.NEXT_PUBLIC_API_BASE_URL2}/ws/student-validation`
        ),
      debug: (str) => console.log("[DEBUG]", str),
      reconnectDelay: 5000,
    })

    client.onConnect = () => {
      console.log("Connected to WebSocket")
      client.subscribe("/topic/validation", (message) => {
        try {
          const payload = JSON.parse(message.body)
          if (
            typeof payload === "string" &&
            payload.includes("subscribed to /topic/validation")
          )
            return

          const newNotification: Notification = {
            ...payload,
            id: payload.id || Math.random().toString(36).substring(2),
            timestamp: new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            }),
          }

          if (
            newNotification.studentId &&
            newNotification.schoolId &&
            newNotification.status
          ) {
            setCurrentAlert(newNotification)
            setShowPopup(true)

            if (timeoutId) clearTimeout(timeoutId)
            const id = setTimeout(() => setShowPopup(false), 10000)
            setTimeoutId(id)
          }
        } catch (err) {
          console.error("Error parsing message:", err)
        }
      })
    }

    client.onStompError = (frame) => {
      console.error("STOMP error:", frame)
    }

    client.activate()

    return () => {
      client.deactivate().then(() => console.log("Disconnected cleanly."))
      if (timeoutId) clearTimeout(timeoutId)
    }
  }, [timeoutId])

  const handleNotificationClick = () => {
    if (currentAlert) {
      const notificationData = encodeURIComponent(
        JSON.stringify(currentAlert)
      )
      setShowPopup(false)
      router.push(`/notification?alert=${notificationData}`)
    }
  }

  return (
    <main className="min-h-screen bg-[#1F2937] relative overflow-hidden">
      <NavigationBar />

      {/* Notification Popup */}
      {showPopup && currentAlert && (
        <div
          className="fixed top-4 right-4 z-50 w-80 animate-fade-in-up cursor-pointer"
          onClick={handleNotificationClick}
        >
          <div
            className={`relative p-4 rounded-xl shadow-2xl border-l-4 ${
              currentAlert.isValid
                ? "border-green-500 bg-gradient-to-r from-green-900/50 to-gray-800"
                : "border-red-500 bg-gradient-to-r from-red-900/50 to-gray-800"
            }`}
          >
            <button
              onClick={(e) => {
                e.stopPropagation()
                setShowPopup(false)
              }}
              className="absolute top-2 right-2 text-gray-300 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-start gap-3">
              <div
                className={`p-2 rounded-full ${
                  currentAlert.isValid
                    ? "bg-green-500/20 text-green-400"
                    : "bg-red-500/20 text-red-400"
                }`}
              >
                <Bell className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-start">
                  <h3 className="font-bold text-white">
                    New Verification Alert
                  </h3>
                  <span
                    className={`text-xs px-2 py-1 rounded-full ${
                      currentAlert.isValid
                        ? "bg-green-500/20 text-green-400"
                        : "bg-red-500/20 text-red-400"
                    }`}
                  >
                    {currentAlert.status}
                  </span>
                </div>
                <p className="text-sm text-gray-200 mt-1">
                  {currentAlert.studentId} - {currentAlert.schoolId}
                </p>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xs text-gray-400">
                    Click to view details
                  </span>
                  <span className="text-xs text-gray-400">
                    {currentAlert.timestamp}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Removed Glow / Twinkle Background */}

      <div className="container mx-auto px-4 py-16 relative z-10">
        <h1 className="text-6xl font-extrabold text-center text-yellow-400 mb-16 tracking-tight">
          Admin Control Panel
        </h1>
        <AdminOptions />
      </div>
    </main>
  )
}
