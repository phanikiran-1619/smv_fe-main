"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, Map, Users, Bell } from "lucide-react"

export default function AdminOptions() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [isLoading, setIsLoading] = useState(false)

  const handleNavigation = (path: string) => {
    setIsLoading(true)
    startTransition(() => {
      router.push(path)
      // once navigation completes, React will end the transition → isPending = false
      // we mirror that to hide loader
      setTimeout(() => setIsLoading(false), 0)
    })
  }

  return (
    <div className="relative">
      {(isLoading || isPending) && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 border-4 border-[#FFD700]/40 border-t-[#FFD700] rounded-full animate-spin"></div>
            <p className="mt-4 text-[#FFD700] text-lg font-semibold">
              Navigating...
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-10 max-w-5xl mx-auto">
        {/* Route */}
        <button
          onClick={() => handleNavigation("/map-view")}
          disabled={isLoading || isPending}
          className="relative group flex items-center justify-center w-full h-48 bg-[#2D3748] clip-hexagon transition-all duration-500 hover:bg-[#f59e0b] hover:scale-105"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-[#FFD700]/20 to-[#f59e0b]/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <div className="text-center">
            <Map className="w-10 h-10 text-[#FFD700] mx-auto mb-3 group-hover:animate-pulse" />
            <h2 className="text-2xl font-bold text-[#FFD700] group-hover:text-[#2D3748]">
              By Route
            </h2>
            <p className="text-white/70 text-sm mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
              Manage and track routes efficiently
            </p>
          </div>
          <ArrowRight className="absolute bottom-4 right-4 w-6 h-6 text-[#FFD700]/70 group-hover:text-[#2D3748]" />
        </button>

        {/* Driver */}
        <button
          onClick={() => handleNavigation("/driver-tracker")}
          disabled={isLoading || isPending}
          className="relative group flex items-center justify-center w-full h-48 bg-[#2D3748] clip-hexagon transition-all duration-500 hover:bg-[#f59e0b] hover:scale-105"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-[#FFD700]/20 to-[#f59e0b]/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <div className="text-center">
            <Users className="w-10 h-10 text-[#FFD700] mx-auto mb-3 group-hover:animate-pulse" />
            <h2 className="text-2xl font-bold text-[#FFD700] group-hover:text-[#2D3748]">
              By Driver
            </h2>
            <p className="text-white/70 text-sm mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
              Monitor driver activities and status
            </p>
          </div>
          <ArrowRight className="absolute bottom-4 right-4 w-6 h-6 text-[#FFD700]/70 group-hover:text-[#2D3748]" />
        </button>

        {/* Swipe */}
        <button
          onClick={() => handleNavigation("/notification")}
          disabled={isLoading || isPending}
          className="relative group flex items-center justify-center w-full h-48 bg-[#2D3748] clip-hexagon transition-all duration-500 hover:bg-[#f59e0b] hover:scale-105"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-[#FFD700]/20 to-[#f59e0b]/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <div className="text-center">
            <Bell className="w-10 h-10 text-[#FFD700] mx-auto mb-3 group-hover:animate-pulse" />
            <h2 className="text-2xl font-bold text-[#FFD700] group-hover:text-[#2D3748]">
              End to End Swipe
            </h2>
            <p className="text-white/70 text-sm mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
              Track swipe notifications in real-time
            </p>
          </div>
          <ArrowRight className="absolute bottom-4 right-4 w-6 h-6 text-[#FFD700]/70 group-hover:text-[#2D3748]" />
        </button>
      </div>

      <style jsx>{`
        .clip-hexagon {
          clip-path: polygon(
            25% 0%,
            75% 0%,
            100% 50%,
            75% 100%,
            25% 100%,
            0% 50%
          );
        }
      `}</style>
    </div>
  )
}
