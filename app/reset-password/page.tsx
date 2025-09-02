"use client"

import { useState } from 'react'
import { NavigationBar } from "@/components/navigation-bar"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function ResetPasswordPage() {
  const [resetData, setResetData] = useState({ username: '', password: '' })
  const [isResetting, setIsResetting] = useState(false)

  const handleResetPassword = async () => {
    if (!resetData.username || !resetData.password) {
      alert('Please fill in both username and password')
      return
    }

    setIsResetting(true)

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/resetpassword`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userName: resetData.username,
          password: resetData.password
        }),
      })

      if (!response.ok) {
        throw new Error('Password reset failed')
      }

      //const result = await response.json()
      setIsResetting(false)
      alert('Your password has been successfully changed')
      setResetData({ username: '', password: '' })
    } catch (error) {
      setIsResetting(false)
      // Use the error message to provide more specific feedback
      const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred'
      alert(`Failed to reset password: ${errorMessage}. Please try again.`)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#2D3748] to-[#1A202C] flex flex-col">
      <NavigationBar />
      <div className="flex-grow flex items-center justify-center py-16">
        <Card className="w-full max-w-md bg-white/95 backdrop-blur-md shadow-2xl rounded-2xl border border-[#FFD700]/20">
          <CardHeader className="text-center py-8">
            <CardTitle className="text-4xl font-bold text-[#2D3748] tracking-tight">
              Reset Password
            </CardTitle>
            <p className="text-[#f59e0b] mt-2 text-lg font-medium">
              Update your login credentials securely
            </p>
          </CardHeader>
          <CardContent className="space-y-6 px-8 pb-10">
            <div className="space-y-2">
              <label htmlFor="username" className="text-sm font-medium text-[#2D3748]">
                Username
              </label>
              <Input
                id="username"
                type="text"
                placeholder="Enter username"
                value={resetData.username}
                onChange={(e) => setResetData({ ...resetData, username: e.target.value })}
                className="w-full bg-gray-100 border-gray-300 text-[#2D3748] focus:ring-[#FFD700] focus:border-[#FFD700] rounded-xl py-6 transition-all duration-300"
                disabled={isResetting}
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium text-[#2D3748]">
                New Password
              </label>
              <Input
                id="password"
                type="password"
                placeholder="Enter new password"
                value={resetData.password}
                onChange={(e) => setResetData({ ...resetData, password: e.target.value })}
                className="w-full bg-gray-100 border-gray-300 text-[#2D3748] focus:ring-[#FFD700] focus:border-[#FFD700] rounded-xl py-6 transition-all duration-300"
                disabled={isResetting}
              />
            </div>
            <Button
              onClick={handleResetPassword}
              disabled={isResetting}
              className="w-full bg-[#f59e0b] text-white font-semibold py-6 rounded-xl hover:bg-[#FFD700] hover:text-[#2D3748] transition-all duration-300 transform hover:scale-105 shadow-md hover:shadow-lg disabled:opacity-50"
            >
              {isResetting ? 'Resetting...' : 'Reset Password'}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}