"use client"

import { NavigationBar } from "@/components/navigation-bar"
import NotificationPage from "@/components/notification"
import { Suspense } from "react"

export default function Notification() {
  return (
    <main className="min-h-screen bg-gray-900">
      {/* Navigation */}
      <NavigationBar />
      
      {/* Main Content */}
      <div className="container mx-auto px-4 py-8 sm:py-12">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-8 sm:mb-12 text-center">
            <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">
              School Bus Tracker
            </h1>
            <p className="text-gray-400 max-w-2xl mx-auto">
              Real-time monitoring of student pickup and drop activities
            </p>
          </div>
          
          {/* Notification Content */}
          <Suspense fallback={<div className="text-white text-center">Loading notifications...</div>}>
            <NotificationPage />
          </Suspense>
        </div>
      </div>
    </main>
  )
}