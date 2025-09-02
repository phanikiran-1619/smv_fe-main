"use client"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import * as XLSX from 'xlsx'
import { NavigationBar } from "@/components/navigation-bar"
import { MapPin, BarChart3 } from 'lucide-react'

interface School {
  id: string
  name: string
}

interface Route {
  id: number
  smRouteId: string
  routeName: string
}

interface Student {
  id: number
  smStudentId: string
  firstName: string
}

interface SwipeRecord {
  studentId: string
  schoolId: string
  routeId: string
  latitude: string
  longitude: string
  timestamp: string
  reserv: string
}

interface AnalyticsData {
  totalSwipes: number
  mismatchedCount: number
  dateRange: string
  duplicateCount: number
  matchedCount: number
  swipeType?: string
  timeRange?: string
}

export default function StudentSwipeRecords() {
  const [schools, setSchools] = useState<School[]>([])
  const [routes, setRoutes] = useState<Route[]>([])
  const [students, setStudents] = useState<Student[]>([])
  const [schoolId, setSchoolId] = useState<string>("")
  const [routeId, setRouteId] = useState<string>("")
  const [studentId, setStudentId] = useState<string>("")
  const [startDate, setStartDate] = useState<string>(new Date().toISOString().split('T')[0])
  const [endDate, setEndDate] = useState<string>(new Date().toISOString().split('T')[0])
  const [resultFilter, setResultFilter] = useState<string>("all")
  const [sessionFilter, setSessionFilter] = useState<string>("all")
  const [swipeRecords, setSwipeRecords] = useState<SwipeRecord[]>([])
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState<boolean>(false)
  const [schoolsLoading, setSchoolsLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedLocation, setSelectedLocation] = useState<{ lat: string; lng: string } | null>(null)
  const [sortColumn, setSortColumn] = useState<string>("studentId")
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc")
  const [showAnalytics, setShowAnalytics] = useState<boolean>(false)
  const [showAnalyticsPopup, setShowAnalyticsPopup] = useState<boolean>(false)
  const [searchSchool, setSearchSchool] = useState<string>("")
  const [searchRoute, setSearchRoute] = useState<string>("")
  const [searchStudent, setSearchStudent] = useState<string>("")
  const [schoolIdError, setSchoolIdError] = useState<boolean>(false)
  const [routeIdError, setRouteIdError] = useState<boolean>(false)

  useEffect(() => {
    const fetchSchools = async () => {
      try {
        setSchoolsLoading(true)
        setError(null)
        const token = localStorage.getItem("adminToken") || "YOUR_AUTH_TOKEN"
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/school`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        })
        if (!response.ok) throw new Error(`Failed to fetch schools (${response.status})`)
        const data = await response.json()
        if (!Array.isArray(data)) throw new Error('Invalid schools data format')
        setSchools(data)
      } catch (error) {
        console.error('Schools fetch error:', error)
        setError(error instanceof Error ? error.message : 'Failed to load schools')
      } finally {
        setSchoolsLoading(false)
      }
    }
    fetchSchools()
  }, [])

  useEffect(() => {
    // Reset all dropdowns and date inputs when schoolId changes
    setRouteId("")
    setStudentId("")
    setSessionFilter("all")
    setResultFilter("all")
    setStartDate(new Date().toISOString().split('T')[0])
    setEndDate(new Date().toISOString().split('T')[0])
    setRoutes([])
    setStudents([])
    setSwipeRecords([])
    setAnalyticsData(null)
    setRouteIdError(false)
    setSearchRoute("")
    setSearchStudent("")

    const fetchRoutes = async () => {
      if (!schoolId) {
        setRoutes([])
        return
      }
      try {
        const token = localStorage.getItem("adminToken") || "YOUR_AUTH_TOKEN"
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/route/school/${schoolId}`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        })
        if (!response.ok) throw new Error(`Failed to fetch routes (${response.status})`)
        const data = await response.json()
        if (!Array.isArray(data)) throw new Error('Invalid routes data format')
        const filteredRoutes = data.map((route: { id: number; smRouteId: string; routeName: string }) => ({
          id: route.id,
          smRouteId: route.smRouteId,
          routeName: route.routeName
        }))
        setRoutes(filteredRoutes)
      } catch (error) {
        console.error('Routes fetch error:', error)
        setError(error instanceof Error ? error.message : 'Failed to load routes')
        setRoutes([])
      }
    }
    fetchRoutes()
  }, [schoolId])

  useEffect(() => {
    const fetchStudents = async () => {
      if (!routeId) {
        setStudents([])
        return
      }
      try {
        const token = localStorage.getItem("adminToken") || "YOUR_AUTH_TOKEN"
        const selectedRoute = routes.find(route => route.smRouteId === routeId)
        if (!selectedRoute) throw new Error('Route not found')
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/student/route/${selectedRoute.id}`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        })
        if (!response.ok) throw new Error(`Failed to fetch students (${response.status})`)
        const data = await response.json()
        if (!Array.isArray(data)) throw new Error('Invalid students data format')
        const filteredStudents = data.map((student: { id: number; smStudentId: string; firstName: string }) => ({
          id: student.id,
          smStudentId: student.smStudentId,
          firstName: student.firstName
        }))
        setStudents(filteredStudents)
      } catch (error) {
        console.error('Students fetch error:', error)
        setError(error instanceof Error ? error.message : 'Failed to load students')
        setStudents([])
      }
    }
    fetchStudents()
  }, [routeId, routes])

  useEffect(() => {
    setSwipeRecords([])
    setAnalyticsData(null)
    setError(null)
  }, [routeId, studentId])

  const getResultLabel = (reserv: string): string => {
    const code = reserv.substring(0, 2).toUpperCase()
    if (code === "00") return "Matched"
    if (code === "AA") return "Duplicate"
    if (["01", "02", "03", "04", "05", "06", "07"].includes(code)) return "Mismatched"
    return reserv
  }

  const fetchSwipeRecords = async () => {
    if (!schoolId) {
      setSchoolIdError(true)
      setError("Please select a School ID")
      return
    }
    if (!routeId) {
      setRouteIdError(true)
      setError("Please select a Route ID")
      return
    }
    if (!startDate || !endDate) {
      setError("Please select both Start and End dates")
      return
    }
    setSchoolIdError(false)
    setRouteIdError(false)
    setLoading(true)
    setError(null)
    setSwipeRecords([])
    setAnalyticsData(null)
    setShowAnalytics(false)

    try {
      const token = localStorage.getItem("adminToken") || "YOUR_AUTH_TOKEN"
      const params = new URLSearchParams({
        schoolId: schoolId,
        startDate: startDate,
        endDate: endDate,
        routeId: routeId,
        studentId: studentId || "",
      })
      
      if (resultFilter !== "all") {
        params.append("result", resultFilter)
      }

      let apiUrl = ""
      if (sessionFilter === "morning") {
        apiUrl = `${process.env.NEXT_PUBLIC_API_BASE_URL}/swipe-students/morning-swipes`
      } else if (sessionFilter === "evening") {
        apiUrl = `${process.env.NEXT_PUBLIC_API_BASE_URL}/swipe-students/evening-swipes`
      } else {
        apiUrl = `${process.env.NEXT_PUBLIC_API_BASE_URL}/swipe-students/ids-by-date`
      }

      const response = await fetch(
        `${apiUrl}?${params.toString()}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      )

      if (response.status === 204) {
        setSwipeRecords([])
        setError("No records found for the selected filters")
        return
      }

      if (!response.ok) {
        const errorText = await response.text().catch(() => "")
        throw new Error(errorText || `Failed to fetch records (${response.status})`)
      }

      const text = await response.text()
      let data = []
      if (text) {
        try {
          data = JSON.parse(text)
        } catch (e) {
          console.error("JSON parse error:", e)
          throw new Error("Invalid response from server")
        }
      }

      if (data.swipes && Array.isArray(data.swipes)) {
        setSwipeRecords(data.swipes)
        const matchedCount = data.swipes.filter((record: SwipeRecord) => record.reserv.substring(0, 2) === "00").length
        const mismatchedCount = data.swipes.filter((record: SwipeRecord) => 
          ["01", "02", "03", "04", "05", "06", "07"].includes(record.reserv.substring(0, 2))).length
        const duplicateCount = data.swipes.filter((record: SwipeRecord) => record.reserv.substring(0, 2) === "AA").length
        setAnalyticsData({
          totalSwipes: data.totalSwipes || data.swipes.length,
          mismatchedCount: mismatchedCount,
          dateRange: data.dateRange || `${startDate} to ${endDate}`,
          duplicateCount: duplicateCount,
          matchedCount: matchedCount,
          swipeType: data.swipeType,
          timeRange: data.timeRange
        })
      } else if (Array.isArray(data)) {
        setSwipeRecords(data)
        const matchedCount = data.filter((record: SwipeRecord) => record.reserv.substring(0, 2) === "00").length
        const mismatchedCount = data.filter((record: SwipeRecord) => 
          ["01", "02", "03", "04", "05", "06", "07"].includes(record.reserv.substring(0, 2))).length
        const duplicateCount = data.filter((record: SwipeRecord) => record.reserv.substring(0, 2) === "AA").length
        setAnalyticsData({
          totalSwipes: data.length,
          mismatchedCount: mismatchedCount,
          dateRange: `${startDate} to ${endDate}`,
          duplicateCount: duplicateCount,
          matchedCount: matchedCount
        })
      } else {
        throw new Error("Invalid swipe records data format")
      }

      if (data.length === 0 || (data.swipes && data.swipes.length === 0)) {
        setError("No records found for the selected filters")
      } else if (analyticsData) {
        setShowAnalyticsPopup(true)
      }
    } catch (error) {
      console.error("Error fetching swipe records:", error)
      setError(error instanceof Error ? error.message : "Failed to load swipe records")
      setSwipeRecords([])
      setAnalyticsData(null)
    } finally {
      setLoading(false)
    }
  }

  const handleLocationClick = (latitude: string, longitude: string) => {
    setSelectedLocation({ lat: latitude, lng: longitude })
  }

  const exportToExcel = () => {
    const worksheetData = swipeRecords.map(record => ({
      "Student ID": record.studentId,
      "School ID": record.schoolId,
      "Route ID": record.routeId,
      "Latitude": record.latitude,
      "Longitude": record.longitude,
      "Timestamp": record.timestamp,
      "Result": getResultLabel(record.reserv),
    }))
    const worksheet = XLSX.utils.json_to_sheet(worksheetData)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, "Swipe Records")
    XLSX.writeFile(workbook, `Student_Swipe_Records_${startDate}_to_${endDate}.xlsx`)
  }

  const handleSort = (column: string) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc")
    } else {
      setSortColumn(column)
      setSortDirection("asc")
    }
  }

  const sortedSwipeRecords = [...swipeRecords].sort((a, b) => {
    const aValue = a[sortColumn as keyof SwipeRecord]
    const bValue = b[sortColumn as keyof SwipeRecord]
    if (aValue < bValue) return sortDirection === "asc" ? -1 : 1
    if (aValue > bValue) return sortDirection === "asc" ? 1 : -1
    return 0
  })

  const renderAnalytics = () => {
    if (!analyticsData) return null

    const { totalSwipes, mismatchedCount, matchedCount, duplicateCount } = analyticsData
    
    return (
      <div className="mt-8 bg-gray-800 p-6 rounded-2xl shadow-xl border-4 border-yellow-500">
        <h3 className="text-2xl font-bold text-yellow-400 mb-6 text-center">Swipe Analytics</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-gray-700 p-4 rounded-xl">
            <h4 className="text-lg font-semibold text-yellow-300 mb-4 text-center">Swipe Results Distribution</h4>
            <div className="relative w-64 h-64 mx-auto">
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <div className="text-2xl font-bold text-white">{totalSwipes}</div>
                  <div className="text-sm text-gray-300">Total Swipes</div>
                </div>
              </div>
              <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="20"
                  strokeDasharray={`${(matchedCount / totalSwipes) * 251.2} 251.2`}
                />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  stroke="#EF4444"
                  strokeWidth="20"
                  strokeDasharray={`${(mismatchedCount / totalSwipes) * 251.2} 251.2`}
                  strokeDashoffset={-((matchedCount / totalSwipes) * 251.2)}
                />
                {duplicateCount > 0 && (
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="20"
                    strokeDasharray={`${(duplicateCount / totalSwipes) * 251.2} 251.2`}
                    strokeDashoffset={-(((matchedCount + mismatchedCount) / totalSwipes) * 251.2)}
                  />
                )}
              </svg>
            </div>
            <div className="mt-4 flex justify-center space-x-4">
              <div className="flex items-center">
                <div className="w-4 h-4 bg-green-500 rounded mr-2"></div>
                <span className="text-sm text-gray-300">Matched: {matchedCount}</span>
              </div>
              <div className="flex items-center">
                <div className="w-4 h-4 bg-red-500 rounded mr-2"></div>
                <span className="text-sm text-gray-300">Mismatched: {mismatchedCount}</span>
              </div>
              {duplicateCount > 0 && (
                <div className="flex items-center">
                  <div className="w-4 h-4 bg-yellow-500 rounded mr-2"></div>
                  <span className="text-sm text-gray-300">Duplicates: {duplicateCount}</span>
                </div>
              )}
            </div>
          </div>

          <div className="bg-gray-700 p-4 rounded-xl">
            <h4 className="text-lg font-semibold text-yellow-300 mb-4 text-center">Swipe Results Comparison</h4>
            <div className="h-64 flex items-end justify-center space-x-4">
              <div className="flex flex-col items-center">
                <div 
                  className="w-12 bg-green-500 rounded-t transition-all" 
                  style={{ height: `${(matchedCount / totalSwipes) * 200}px` }}
                ></div>
                <div className="text-xs text-gray-300 mt-2">Matched</div>
                <div className="text-xs text-gray-300">{matchedCount}</div>
              </div>
              <div className="flex flex-col items-center">
                <div 
                  className="w-12 bg-red-500 rounded-t transition-all" 
                  style={{ height: `${(mismatchedCount / totalSwipes) * 200}px` }}
                ></div>
                <div className="text-xs text-gray-300 mt-2">Mismatched</div>
                <div className="text-xs text-gray-300">{mismatchedCount}</div>
              </div>
              {duplicateCount > 0 && (
                <div className="flex flex-col items-center">
                  <div 
                    className="w-12 bg-yellow-500 rounded-t transition-all" 
                    style={{ height: `${(duplicateCount / totalSwipes) * 200}px` }}
                  ></div>
                  <div className="text-xs text-gray-300 mt-2">Duplicates</div>
                  <div className="text-xs text-gray-300">{duplicateCount}</div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-gray-900 p-4 rounded-xl text-center">
            <div className="text-2xl font-bold text-yellow-400">{totalSwipes}</div>
            <div className="text-sm text-gray-300">Total Swipes</div>
          </div>
          <div className="bg-gray-900 p-4 rounded-xl text-center">
            <div className="text-2xl font-bold text-green-400">{matchedCount}</div>
            <div className="text-sm text-gray-300">Matched</div>
          </div>
          <div className="bg-gray-900 p-4 rounded-xl text-center">
            <div className="text-2xl font-bold text-red-400">{mismatchedCount}</div>
            <div className="text-sm text-gray-300">Mismatched</div>
          </div>
          <div className="bg-gray-900 p-4 rounded-xl text-center">
            <div className="text-2xl font-bold text-yellow-400">{duplicateCount}</div>
            <div className="text-sm text-gray-300">Duplicates</div>
          </div>
        </div>

        {analyticsData.swipeType && (
          <div className="mt-4 text-center text-gray-300">
            Session: {analyticsData.swipeType.toUpperCase()} {analyticsData.timeRange && `(${analyticsData.timeRange})`}
          </div>
        )}
      </div>
    )
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-700">
      <NavigationBar />
      <div className="container mx-auto px-4 py-12">
        <div className="bg-gray-800 p-8 rounded-2xl shadow-xl border-4 border-yellow-500">
          <div className="flex items-center space-x-3 mb-6">
            {/* <svg className="w-8 h-8 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path>
            </svg> */}
            <h3 className="text-2xl font-bold text-yellow-400">Student Swiped List</h3>
          </div>
          <p className="text-gray-300 mb-6">Easily view and manage student swipe records.</p>

          {error && (
            <div className="mb-4 p-4 bg-red-500/10 border border-red-500 text-red-300 rounded-xl">
              <p className="font-bold">Error:</p>
              <p>{error}</p>
              <button onClick={() => setError(null)} className="mt-2 text-sm text-red-400 hover:text-red-300">
                Dismiss
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">School ID *</label>
              <Select 
                onValueChange={(value) => {
                  setSchoolId(value)
                  setSchoolIdError(false)
                }} 
                disabled={schoolsLoading} 
                value={schoolId}
              >
                <SelectTrigger className={`border-gray-600 focus:ring-yellow-400 focus:border-yellow-400 rounded-xl text-gray-300 bg-gray-700 transition-all w-full ${schoolIdError ? 'border-red-500' : ''}`}>
                  <SelectValue placeholder={schoolsLoading ? "Loading schools..." : "Select School ID"} />
                </SelectTrigger>
                <SelectContent className="max-h-60 overflow-auto">
                  <Input
                    type="text"
                    placeholder="Search Schools..."
                    value={searchSchool}
                    onChange={(e) => setSearchSchool(e.target.value)}
                    className="border-gray-600 focus:ring-yellow-400 focus:border-yellow-400 rounded-xl text-gray-300 bg-gray-700 mb-2 w-full px-2 py-1"
                  />
                  {schools
                    .filter(school => 
                      school.name.toLowerCase().includes(searchSchool.toLowerCase()) || 
                      school.id.toLowerCase().includes(searchSchool.toLowerCase())
                    )
                    .map((school) => (
                      <SelectItem key={school.id} value={school.id}>
                        {school.name} ({school.id})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Route ID *</label>
              <Select 
                onValueChange={(value) => {
                  setRouteId(value)
                  setRouteIdError(false)
                }} 
                disabled={!schoolId || routes.length === 0} 
                value={routeId}
              >
                <SelectTrigger className={`border-gray-600 focus:ring-yellow-400 focus:border-yellow-400 rounded-xl text-gray-300 bg-gray-700 transition-all w-full ${routeIdError ? 'border-red-500' : ''}`}>
                  <SelectValue placeholder={routes.length === 0 ? "No routes available" : "Select Route ID"} />
                </SelectTrigger>
                <SelectContent className="max-h-60 overflow-auto">
                  <Input
                    type="text"
                    placeholder="Search Routes..."
                    value={searchRoute}
                    onChange={(e) => setSearchRoute(e.target.value)}
                    className="border-gray-600 focus:ring-yellow-400 focus:border-yellow-400 rounded-xl text-gray-300 bg-gray-700 mb-2 w-full px-2 py-1"
                  />
                  {routes
                    .filter(route => 
                      route.smRouteId.toLowerCase().includes(searchRoute.toLowerCase()) || 
                      route.routeName.toLowerCase().includes(searchRoute.toLowerCase())
                    )
                    .map((route) => (
                      <SelectItem key={route.id} value={route.smRouteId}>
                        {route.smRouteId} - {route.routeName}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Student ID</label>
              <Select onValueChange={setStudentId} disabled={!routeId || students.length === 0} value={studentId}>
                <SelectTrigger className="border-gray-600 focus:ring-yellow-400 focus:border-yellow-400 rounded-xl text-gray-300 bg-gray-700 transition-all w-full">
                  <SelectValue placeholder={students.length === 0 ? "No students available" : "Select Student ID"} />
                </SelectTrigger>
                <SelectContent className="max-h-60 overflow-auto">
                  <Input
                    type="text"
                    placeholder="Search Students..."
                    value={searchStudent}
                    onChange={(e) => setSearchStudent(e.target.value)}
                    className="border-gray-600 focus:ring-yellow-400 focus:border-yellow-400 rounded-xl text-gray-300 bg-gray-700 mb-2 w-full px-2 py-1"
                  />
                  {students
                    .filter(student => 
                      student.smStudentId.toLowerCase().includes(searchStudent.toLowerCase()) || 
                      student.firstName.toLowerCase().includes(searchStudent.toLowerCase())
                    )
                    .map((student) => (
                      <SelectItem key={student.id} value={student.smStudentId}>
                        {student.smStudentId} - {student.firstName}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Start Date</label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="border-gray-600 focus:ring-yellow-400 focus:border-yellow-400 rounded-xl text-gray-300 bg-gray-700 transition-all w-full"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">End Date</label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="border-gray-600 focus:ring-yellow-400 focus:border-yellow-400 rounded-xl text-gray-300 bg-gray-700 transition-all w-full"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Session</label>
              <Select onValueChange={setSessionFilter} value={sessionFilter}>
                <SelectTrigger className="border-gray-600 focus:ring-yellow-400 focus:border-yellow-400 rounded-xl text-gray-300 bg-gray-700 transition-all w-full">
                  <SelectValue placeholder="Select Session" />
                </SelectTrigger>
                <SelectContent className="max-h-60 overflow-auto">
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="morning">Pickup session</SelectItem>
                  <SelectItem value="evening">drop session</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Result</label>
              <Select onValueChange={setResultFilter} value={resultFilter}>
                <SelectTrigger className="border-gray-600 focus:ring-yellow-400 focus:border-yellow-400 rounded-xl text-gray-300 bg-gray-700 transition-all w-full">
                  <SelectValue placeholder="Select Result" />
                </SelectTrigger>
                <SelectContent className="max-h-60 overflow-auto">
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="matched">Matched</SelectItem>
                  <SelectItem value="mismatched">Mismatched</SelectItem>
                  <SelectItem value="duplicate">Duplicate</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end">
              <Button
                onClick={fetchSwipeRecords}
                disabled={loading}
                className="w-full bg-yellow-500 text-white font-semibold py-3 rounded-xl hover:bg-yellow-600 transition-all"
              >
                {loading ? (
                  <span className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Loading...
                  </span>
                ) : "Submit"}
              </Button>
            </div>
          </div>
        </div>

        {swipeRecords.length > 0 && analyticsData && (
          <div className="mt-12">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold text-yellow-400">Swipe Records</h3>
              <div className="flex space-x-4">
                <Button
                  onClick={() => setShowAnalytics(!showAnalytics)}
                  className="bg-blue-500 text-white font-semibold py-2 px-4 rounded-xl hover:bg-blue-600 transition-all flex items-center"
                >
                  <BarChart3 className="w-4 h-4 mr-2" />
                  {showAnalytics ? "Hide Analytics" : "Show Analytics"}
                </Button>
                <Button
                  onClick={exportToExcel}
                  className="bg-green-500 text-white font-semibold py-2 px-4 rounded-xl hover:bg-green-600 transition-all"
                >
                  Export to Excel
                </Button>
              </div>
            </div>

            {showAnalytics && renderAnalytics()}

            <div className="bg-gray-800 p-6 rounded-2xl shadow-xl border-4 border-yellow-500 mt-6">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-700 text-gray-200">
                    <TableHead onClick={() => handleSort("studentId")} className="cursor-pointer">
                      Student ID {sortColumn === "studentId" && (sortDirection === "asc" ? "↑" : "↓")}
                    </TableHead>
                    <TableHead onClick={() => handleSort("schoolId")} className="cursor-pointer">
                      School ID {sortColumn === "schoolId" && (sortDirection === "asc" ? "↑" : "↓")}
                    </TableHead>
                    <TableHead onClick={() => handleSort("routeId")} className="cursor-pointer">
                      Route ID {sortColumn === "routeId" && (sortDirection === "asc" ? "↑" : "↓")}
                    </TableHead>
                    <TableHead onClick={() => handleSort("latitude")} className="cursor-pointer">
                      Latitude {sortColumn === "latitude" && (sortDirection === "asc" ? "↑" : "↓")}
                    </TableHead>
                    <TableHead onClick={() => handleSort("longitude")} className="cursor-pointer">
                      Longitude {sortColumn === "longitude" && (sortDirection === "asc" ? "↑" : "↓")}
                    </TableHead>
                    <TableHead onClick={() => handleSort("timestamp")} className="cursor-pointer">
                      Timestamp {sortColumn === "timestamp" && (sortDirection === "asc" ? "↑" : "↓")}
                    </TableHead>
                    <TableHead onClick={() => handleSort("reserv")} className="cursor-pointer">
                      Result {sortColumn === "reserv" && (sortDirection === "asc" ? "↑" : "↓")}
                    </TableHead>
                    <TableHead>Location</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedSwipeRecords.map((record, index) => (
                    <TableRow key={index} className="border-b border-gray-600 text-gray-300 hover:bg-gray-700 transition-colors">
                      <TableCell>{record.studentId}</TableCell>
                      <TableCell>{record.schoolId}</TableCell>
                      <TableCell>{record.routeId}</TableCell>
                      <TableCell>{record.latitude}</TableCell>
                      <TableCell>{record.longitude}</TableCell>
                      <TableCell>{record.timestamp}</TableCell>
                      <TableCell>{getResultLabel(record.reserv)}</TableCell>
                      <TableCell>
                        <MapPin 
                          onClick={() => handleLocationClick(record.latitude, record.longitude)}
                          className="w-6 h-6 text-yellow-400 hover:text-yellow-300 cursor-pointer"
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        {!loading && swipeRecords.length === 0 && analyticsData && (
          <div className="text-center mt-12">
            <p className="text-gray-400 text-xl font-semibold bg-gray-800 p-4 rounded-xl border-2 border-yellow-500 inline-block">
              No records found
            </p>
          </div>
        )}

        {showAnalyticsPopup && analyticsData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="bg-gray-800 p-6 rounded-2xl shadow-xl border-4 border-yellow-500 max-w-md w-full mx-4 text-center">
              <h3 className="text-2xl font-bold text-yellow-400 mb-4">Analytics Available!</h3>
              <p className="text-gray-300 mb-4">Data analytics for {analyticsData.totalSwipes} swipes is ready. Click Show Analytics to view detailed charts.</p>
              <Button
                onClick={() => {
                  setShowAnalytics(true)
                  setShowAnalyticsPopup(false)
                }}
                className="bg-blue-500 text-white font-semibold py-2 px-4 rounded-xl hover:bg-blue-600 transition-all mr-2"
              >
                Show Analytics
              </Button>
              <Button
                onClick={() => setShowAnalyticsPopup(false)}
                className="bg-red-500 text-white font-semibold py-2 px-4 rounded-xl hover:bg-red-600 transition-all"
              >
                Close
              </Button>
            </div>
          </div>
        )}
      </div>

      {selectedLocation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="relative bg-gray-800 rounded-xl shadow-2xl max-w-2xl w-full p-6 border-4 border-yellow-500">
            <button
              onClick={() => setSelectedLocation(null)}
              className="absolute top-4 right-4 text-yellow-400 hover:text-yellow-300 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
              </svg>
            </button>
            <h3 className="text-2xl font-bold text-yellow-400 mb-4 text-center">Student Location</h3>
            <iframe
              width="100%"
              height="400"
              style={{ border: 0, borderRadius: '0.75rem' }}
              loading="lazy"
              allowFullScreen
              src={`https://www.google.com/maps/embed/v1/place?key=${process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}&q=${selectedLocation.lat},${selectedLocation.lng}`}
            ></iframe>
          </div>
        </div>
      )}
    </main>
  )
}