"use client"

import { useRouter } from 'next/navigation'
import { NavigationBar } from "@/components/navigation-bar"
import { useState, useEffect } from 'react'
import { Client } from '@stomp/stompjs'
import { Bell, X } from 'lucide-react'

interface Notification {
  id: string
  status: 'Valid' | 'Invalid'
  isValid: boolean
  confidence?: number
  message: string
  schoolId: string
  studentId: string
  timestamp: string
  base64?: string
}

export default function ChosenPage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [responseTime, setResponseTime] = useState(0)
  const [currentAlert, setCurrentAlert] = useState<Notification | null>(null)
  const [showPopup, setShowPopup] = useState(false)
  const [timeoutId, setTimeoutId] = useState<NodeJS.Timeout | null>(null)

  // WebSocket connection setup
  useEffect(() => {
    // Get token from localStorage
    const token = localStorage.getItem('authToken') || 'YOUR_AUTH_TOKEN'

    // Initialize STOMP client
    const client = new Client({
      brokerURL: `${process.env.NEXT_PUBLIC_API_BASE_URL2}/ws/student-validation`,
      connectHeaders: {
        Authorization: `Bearer ${token}`
      },
      webSocketFactory: () => new WebSocket(`${process.env.NEXT_PUBLIC_API_BASE_URL2}/ws/student-validation`),
      debug: (str) => console.log('[DEBUG]', str),
      reconnectDelay: 5000,
    })

    // Handle successful connection
    client.onConnect = () => {
      console.log('Connected to WebSocket STOMP broker')
      console.log('Subscribed to /topic/validation')

      // Subscribe to /topic/validation
      client.subscribe('/topic/validation', (message) => {
        try {
          const payload = JSON.parse(message.body)

          // Skip subscription confirmation messages
          if (typeof payload === 'string' && payload.includes('subscribed to /topic/validation')) {
            console.log(payload)
            return
          }

          // Process as a notification
          const newNotification: Notification = {
            ...payload,
            id: payload.id || Math.random().toString(36).substring(2), // Ensure id exists
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          }

          // Validate that this is a student verification message
          if (newNotification.studentId && newNotification.schoolId && newNotification.status) {
            setCurrentAlert(newNotification)
            setShowPopup(true)

            // Clear any existing timeout
            if (timeoutId) {
              clearTimeout(timeoutId)
            }

            // Remove popup after 10 seconds
            const id = setTimeout(() => {
              setShowPopup(false)
            }, 10000)

            setTimeoutId(id)
          }
        } catch (err) {
          console.error('Error parsing message:', err)
        }
      })
    }

    // Handle STOMP errors
    client.onStompError = (frame) => {
      console.error('STOMP error:', frame)
    }

    // Start the connection
    client.activate()
    client.activate()

    // Cleanup on component unmount
    return () => {
      if (client) {
        client.deactivate().then(() => {
          console.log('Disconnected cleanly.')
        })
      }
      if (timeoutId) clearTimeout(timeoutId)
    }
  }, [timeoutId])
  // Simulate API call and navigate
  const simulateApiCall = async (path: string) => {
    setIsLoading(true)
    const startTime = Date.now()
    
    const delay = Math.random() * 1000 + 500 // 500ms to 1500ms
    await new Promise(resolve => setTimeout(resolve, delay))
    
    const endTime = Date.now()
    const timeTaken = (endTime - startTime) / 1000
    setResponseTime(timeTaken)
    
    router.push(path)
  }

  const handleRegistrationClick = () => {
    simulateApiCall('/registration-forms')
  }

  const handleSwappedListClick = () => {
    simulateApiCall('/student-swapped-list')
  }

  const handleResetPasswordClick = () => {
    simulateApiCall('/reset-password')
  }

  const handleImageUploadClick = () => {
    simulateApiCall('/image-upload')
  }

  // Handle navigation to notification page with the current alert data
  const handleNotificationClick = () => {
    if (currentAlert) {
      // Serialize the notification data to pass via query parameters
      const notificationData = encodeURIComponent(JSON.stringify(currentAlert))
      setShowPopup(false)
      router.push(`/notification?alert=${notificationData}`)
    }
  }

  return (
    <div className="min-h-screen bg-[#1F2937] relative overflow-hidden">
      <NavigationBar />

      {/* Notification Popup */}
      {showPopup && currentAlert && (
        <div 
          className={`fixed top-4 right-4 z-50 w-80 animate-fade-in-up cursor-pointer`} 
          onClick={handleNotificationClick}
        >
          <div className={`relative p-4 rounded-xl shadow-2xl border-l-4 ${
            currentAlert.isValid 
              ? 'border-green-500 bg-gradient-to-r from-green-900/50 to-gray-800'
              : 'border-red-500 bg-gradient-to-r from-red-900/50 to-gray-800'
          }`}>
            <button 
              onClick={(e) => {
                e.stopPropagation() // Prevent navigation when closing
                setShowPopup(false)
              }}
              className="absolute top-2 right-2 text-gray-300 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            
            <div className="flex items-start gap-3">
              <div className={`p-2 rounded-full ${
                currentAlert.isValid 
                  ? 'bg-green-500/20 text-green-400' 
                  : 'bg-red-500/20 text-red-400'
              }`}>
                <Bell className="w-6 h-6" />
              </div>
              
              <div className="flex-1">
                <div className="flex justify-between items-start">
                  <h3 className="font-bold text-white">
                    New Verification Alert
                  </h3>
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    currentAlert.isValid 
                      ? 'bg-green-500/20 text-green-400' 
                      : 'bg-red-500/20 text-red-400'
                  }`}>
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

      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute w-full h-full bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAwIiBoZWlnaHQ9IjEwMDAiPjxkZWZzPjxmaWx0ZXIgaWQ9ImEiIHg9IjAiIHk9IjAiPjxmZVR1cmJ1bGVuY2UgdHlwZT0iZnJhY3RhbE5vaXNlIiBiYXNlRnJlcXVlbmN5PSIuNyIgbnVtT2N0YXZlcz0iMSIgc3RpdGNoVGlsZXM9InN0aXRjaCIvPjxGZVNwZWN1bGFyTGlnaHRpbmcgaW5wdXRUZXh0dXJlPSJzb3VyY2VHcmFwaGljIiBsaWdodENvbG9yPSIjZmZmIiBzdXJmYWNlU2NhbGU9IjEiIHNwZWN1bGFyQ29uc3RhbnQ9IjEiIHNwZWN1bGFyRXhwb25lbnQ9IjEwIiB4PSIwJSIgeT0iMCUiIHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiLz48L2ZpbHRlcj48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMDAiIGhlaWdodD0iMTAwMCIgZmlsbD0iIzAwMCIgZmlsdGVyPSJ1cmwoI2EpIiBvcGFjaXR5PSIwLjMiLz48L3N2Zz4=')] opacity-30 animate-twinkle"></div>
      </div>
      <div className="container mx-auto px-4 py-16 relative z-10">
        <h1 className="text-6xl font-extrabold text-center text-[#FFD700] mb-16 animate-glow tracking-tight">
          Control Hub
        </h1>
        
        {isLoading && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
            <div className="flex flex-col items-center">
              <div className="relative w-16 h-16">
                <svg
                  width="64"
                  height="64"
                  viewBox="0 0 64 64"
                  className="absolute"
                  style={{
                    animation: `spin ${responseTime || 0.5}s linear infinite`,
                  }}
                >
                  <circle
                    cx="32"
                    cy="32"
                    r="28"
                    fill="none"
                    stroke="url(#loaderGradient)"
                    strokeWidth="8"
                    strokeDasharray="150 100"
                    strokeDashoffset="0"
                  />
                  <defs>
                    <linearGradient id="loaderGradient" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#FFD700" />
                      <stop offset="1" stopColor="#f59e0b" />
                    </linearGradient>
                  </defs>
                </svg>
                <svg
                  width="32"
                  height="32"
                  viewBox="0 0 32 32"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2"
                >
                  <rect x="6" y="4" width="20" height="20" rx="2" fill="#2D3748" />
                  <rect x="8" y="2" width="16" height="2" fill="#f59e0b" />
                  <rect x="8" y="6" width="16" height="8" fill="#FFD700" />
                  <rect x="16" y="6" width="1" height="8" fill="#2D3748" />
                  <circle cx="10" cy="20" r="2" fill="#f59e0b" />
                  <circle cx="22" cy="20" r="2" fill="#f59e0b" />
                  <circle cx="10" cy="28" r="3" fill="#f59e0b" />
                  <circle cx="22" cy="28" r="3" fill="#f59e0b" />
                </svg>
              </div>
              <p className="mt-4 text-[#FFD700] text-lg font-semibold">
                Navigating...
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-8 max-w-4xl mx-auto">
          <button
            onClick={handleSwappedListClick}
            disabled={isLoading}
            className="relative group flex items-center justify-center w-full h-48 bg-[#2D3748] clip-hexagon transition-all duration-500 hover:bg-[#f59e0b] hover:scale-105 disabled:opacity-50"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-[#FFD700]/20 to-[#f59e0b]/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <div className="text-center">
              <svg className="w-10 h-10 text-[#FFD700] mx-auto mb-3 group-hover:animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path>
              </svg>
              <h2 className="text-2xl font-bold text-[#FFD700] group-hover:text-[#2D3748]">Swiped List</h2>
              <p className="text-white/70 text-sm mt-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">Manage student records seamlessly</p>
            </div>
            <div className="absolute inset-0 border-2 border-[#FFD700]/30 group-hover:border-[#FFD700]/70 rounded-[inherit] clip-hexagon"></div>
          </button>

          <button
            onClick={handleRegistrationClick}
            disabled={isLoading}
            className="relative group flex items-center justify-center w-full h-48 bg-[#2D3748] clip-hexagon transition-all duration-500 hover:bg-[#f59e0b] hover:scale-105 disabled:opacity-50"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-[#FFD700]/20 to-[#f59e0b]/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <div className="text-center">
              <svg className="w-10 h-10 text-[#FFD700] mx-auto mb-3 group-hover:animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
              </svg>
              <h2 className="text-2xl font-bold text-[#FFD700] group-hover:text-[#2D3748]">Registration</h2>
              <p className="text-white/70 text-sm mt-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">Process forms efficiently</p>
            </div>
            <div className="absolute inset-0 border-2 border-[#FFD700]/30 group-hover:border-[#FFD700]/70 rounded-[inherit] clip-hexagon"></div>
          </button>

          <button
            onClick={handleResetPasswordClick}
            disabled={isLoading}
            className="relative group flex items-center justify-center w-full h-48 bg-[#2D3748] clip-hexagon transition-all duration-500 hover:bg-[#f59e0b] hover:scale-105 disabled:opacity-50"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-[#FFD700]/20 to-[#f59e0b]/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <div className="text-center">
              <svg className="w-10 h-10 text-[#FFD700] mx-auto mb-3 group-hover:animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2h6a2 2 0 002-2V7zM15 7h4l-3 3-3-3z"></path>
              </svg>
              <h2 className="text-2xl font-bold text-[#FFD700] group-hover:text-[#2D3748]">Reset Password</h2>
              <p className="text-white/70 text-sm mt-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">Secure account management</p>
            </div>
            <div className="absolute inset-0 border-2 border-[#FFD700]/30 group-hover:border-[#FFD700]/70 rounded-[inherit] clip-hexagon"></div>
          </button>

          <button
            onClick={handleImageUploadClick}
            disabled={isLoading}
            className="relative group flex items-center justify-center w-full h-48 bg-[#2D3748] clip-hexagon transition-all duration-500 hover:bg-[#f59e0b] hover:scale-105 disabled:opacity-50"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-[#FFD700]/20 to-[#f59e0b]/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <div className="text-center">
              <svg className="w-10 h-10 text-[#FFD700] mx-auto mb-3 group-hover:animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4-4h6l4 4m-14 4h16m-8-8v8"></path>
              </svg>
              <h2 className="text-2xl font-bold text-[#FFD700] group-hover:text-[#2D3748]">Photo Upload</h2>
              <p className="text-white/70 text-sm mt-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">Upload student photos</p>
            </div>
            <div className="absolute inset-0 border-2 border-[#FFD700]/30 group-hover:border-[#FFD700]/70 rounded-[inherit] clip-hexagon"></div>
          </button>
        </div>
      </div>

      <style jsx>{`
        .clip-hexagon {
          clip-path: polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%);
        }
        @keyframes spin {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }
        @keyframes glow {
          0%, 100% {
            text-shadow: 0 0 10px #FFD700, 0 0 20px #f59e0b, 0 0 30px #f59e0b;
          }
          50% {
            text-shadow: 0 0 20px #FFD700, 0 0 30px #f59e0b, 0 0 40px #f59e0b;
          }
        }
        @keyframes twinkle {
          0%, 100% {
            opacity: 0.3;
          }
          50% {
            opacity: 0.5;
          }
        }
      `}</style>
    </div>
  )
}