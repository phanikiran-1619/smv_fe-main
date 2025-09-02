"use client"

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { Bell, Clock, School, User, CheckCircle2, XCircle, X } from 'lucide-react'
import { Client } from '@stomp/stompjs'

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
  feeStatus?: string
}

interface ActiveAlert {
  notification: Notification
  timeoutId: NodeJS.Timeout
}

export default function NotificationPage() {
  const searchParams = useSearchParams()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [activeAlerts, setActiveAlerts] = useState<ActiveAlert[]>([])
  const [recentAlert, setRecentAlert] = useState<Notification | null>(null)

  const generateNotificationId = (notification: Omit<Notification, 'id'>): string => {
    const preciseTimestamp = new Date().toISOString()
    return `${notification.studentId}-${notification.schoolId}-${preciseTimestamp}`
  }

  const isValidBase64 = (str?: string): boolean => {
    if (!str) return false
    try {
      atob(str)
      return true
    } catch {
      return false
    }
  }

  const getStatusMessage = (messageCode: string): string => {
    switch(messageCode) {
      case '00':
        return 'Successfully verified'
      case '01':
        return 'Face not matched - Invalid'
      case '02':
        return 'Student ID not found'
      case '03':
        return 'No face found in image'
      case '04':
        return 'Image is too blurry'
      case '05':
        return 'No face encodings found'
      default:
        return messageCode
    }
  }

  const addNotification = (newNotification: Notification) => {
    setNotifications((prev) => {
      if (prev.some((notif) => notif.id === newNotification.id)) {
        console.warn(`Duplicate notification ID: ${newNotification.id}`)
        return prev
      }
      return [newNotification, ...prev.slice(0, 49)]
    })
  }

  const addPopup = (newNotification: Notification) => {
    setActiveAlerts((prev) => {
      if (prev.some((alert) => alert.notification.id === newNotification.id)) {
        return prev
      }

      const timeoutId = setTimeout(() => {
        setActiveAlerts((current) =>
          current.filter((alert) => alert.notification.id !== newNotification.id)
        )
      }, 10000)

      return [...prev, { notification: newNotification, timeoutId }]
    })
  }

  useEffect(() => {
    if (!searchParams) return;

    const alertData = searchParams.get('alert')
    if (alertData) {
      try {
        const parsedAlert = JSON.parse(decodeURIComponent(alertData))

        if (
          parsedAlert &&
          parsedAlert.studentId &&
          parsedAlert.schoolId &&
          parsedAlert.message
        ) {
          const isValid = parsedAlert.message === '00'
          const status = isValid ? 'Valid' : 'Invalid'  //change made
          
          const displayMessage = getStatusMessage(parsedAlert.message)
          
          const notificationWithId: Notification = {
            ...parsedAlert,
            id: parsedAlert.id || generateNotificationId(parsedAlert),
            timestamp: parsedAlert.timestamp || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            isValid,
            status,
            message: displayMessage,
            confidence: parsedAlert.confidence,
            base64: isValidBase64(parsedAlert.base64) ? parsedAlert.base64 : undefined,
          }

          addNotification(notificationWithId)
          addPopup(notificationWithId)
          setRecentAlert(notificationWithId)
        } else {
          console.error(`Invalid alert format in URL: ${JSON.stringify(parsedAlert)}`)
        }
      } catch (err) {
        console.error(`Error parsing alert from URL: ${err}`)
      }
    }
  }, [searchParams])

  useEffect(() => {
    const token = localStorage.getItem('authToken') || process.env.NEXT_PUBLIC_DEFAULT_AUTH_TOKEN || 'YOUR_AUTH_TOKEN'

    const client = new Client({
      brokerURL: `${process.env.NEXT_PUBLIC_API_BASE_URL2}/ws/student-validation`,
      connectHeaders: {
        Authorization: `Bearer ${token}`,
      },
      webSocketFactory: () =>
        new WebSocket(`${process.env.NEXT_PUBLIC_API_BASE_URL2}/ws/student-validation`),
      debug: (str) => console.log('[DEBUG]', str),
      reconnectDelay: 5000,
    })

    client.onConnect = () => {
      console.log('Connected to WebSocket STOMP broker')
      client.subscribe('/topic/validation', (message) => {
        try {
          const payload = JSON.parse(message.body)

          if (
            payload &&
            payload.studentId &&
            payload.schoolId &&
            payload.message
          ) {
            const isValid = payload.message === '00'
            const status = isValid ? 'Valid' : 'Invalid'    //change made
            
            const displayMessage = getStatusMessage(payload.message)
            
            const newNotification: Notification = {
              ...payload,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
              id: payload.id || generateNotificationId({
                ...payload,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
              }),
              isValid,
              status,
              message: displayMessage,
              confidence: payload.confidence,
              base64: isValidBase64(payload.base64) ? payload.base64 : undefined,
            }

            addNotification(newNotification)
            addPopup(newNotification)
            setRecentAlert(newNotification)
          } else {
            console.warn(`Received invalid payload: ${JSON.stringify(payload)}`)
          }
        } catch (err) {
          console.error(`Error parsing WebSocket message: ${err}`)
        }
      })
    }

    client.onStompError = (frame) => {
      console.error(`STOMP error: ${frame}`)
    }

    client.activate()

    return () => {
      client.deactivate().then(() => {
        console.log('Disconnected cleanly.')
      })
      activeAlerts.forEach((alert) => clearTimeout(alert.timeoutId))
    }
  }, [activeAlerts])

  const closePopup = (notificationId: string) => {
    setActiveAlerts((prev) => {
      const alertToClose = prev.find((alert) => alert.notification.id === notificationId)
      if (alertToClose) {
        clearTimeout(alertToClose.timeoutId)
      }
      return prev.filter((alert) => alert.notification.id !== notificationId)
    })
  }

  const getAlertStyles = (notification: Notification) => {
    if (notification.isValid) {
      if (notification.feeStatus === 'Fee Paid') {
        return {
          border: 'border-green-500',
          bg: 'bg-gray-800/90',
          text: 'text-green-400',
          messageBg: 'bg-green-500/30',
          messageBorder: 'border-green-600'
        }
      } else {
        return {
          border: 'border-yellow-500',
          bg: 'bg-gray-800/90',
          text: 'text-yellow-400',
          messageBg: 'bg-yellow-500/30',
          messageBorder: 'border-yellow-600'
        }
      }
    }
    return {
      border: 'border-red-500',
      bg: 'bg-gray-800/90',
      text: 'text-red-400',
      messageBg: 'bg-red-500/30',
      messageBorder: 'border-red-600',
      messageText: 'text-red-400'
    }
  }

  return (
    <div className="relative min-h-screen bg-gray-900">
      {/* Popup Alerts */}
      {activeAlerts.map((alert, index) => {
        const styles = getAlertStyles(alert.notification)
        return (
          <div
            key={alert.notification.id}
            className="fixed right-4 z-50 w-80 animate-fade-in-up transition-all duration-300"
            style={{ top: `${4 + index * 2.5}rem` }}
          >
            <div className={`relative p-4 rounded-2xl shadow-xl border-l-4 ${styles.border} ${styles.bg} hover:shadow-lg transform hover:-translate-y-1 transition-all duration-200`}>
              <button 
                onClick={() => closePopup(alert.notification.id)}
                className="absolute top-2 right-2 text-gray-300 hover:text-white transition-colors duration-150"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="flex items-start gap-3">
                <div className={`p-1.5 rounded-full ${styles.bg} ${styles.text} animate-pulse`}>
                  {alert.notification.isValid ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <XCircle className="w-5 h-5" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="font-bold text-white text-base">
                      {alert.notification.studentId}
                    </h3>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${styles.bg} ${styles.text} font-medium`}>
                      {alert.notification.status}
                    </span>
                  </div>
                  {alert.notification.base64 && (
                    <div className="mt-1 mb-2">
                      <img 
                        src={`data:image/jpeg;base64,${alert.notification.base64}`} 
                        alt="Student verification"
                        className="w-32 h-32 object-cover rounded-lg border border-gray-900"
                        onError={() => console.error(`Failed to render image for notification ${alert.notification.id}`)}
                      />
                    </div>
                  )}
                  <div className={`text-xs p-2 rounded-lg border ${styles.messageBg} ${styles.messageBorder} space-y-1`}>
                    <p className={styles.messageText || 'text-white'}>{alert.notification.message}</p>
                    {alert.notification.feeStatus && alert.notification.isValid && (
                      <p className="text-white">Fee Status: {alert.notification.feeStatus}</p>
                    )}
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    {alert.notification.confidence && (
                      <span className={`text-xs font-mono ${alert.notification.confidence >= 70 ? 'text-green-400' : 'text-red-400'}`}>
                        Confidence: {alert.notification.confidence.toFixed(1)}%
                      </span>
                    )}
                    <span className="text-xs text-gray-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {alert.notification.timestamp}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )
      })}

      {/* Main Grid UI (Table + Panel) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6 max-w-7xl mx-auto">
        {/* Left - History Table */}
        <div className="lg:col-span-2">
          <div className="bg-gray-800/90 backdrop-blur-sm rounded-2xl p-6 shadow-2xl border border-gray-700">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-400" />
                Verification History
              </h2>
              <div className="text-xs text-gray-400">
                Showing {notifications.length} records
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-700 text-gray-400 text-sm">
                    <th className="py-3 px-4 text-left font-medium">
                      <div className="flex items-center gap-1">
                        <School className="w-4 h-4" /> School ID
                      </div>
                    </th>
                    <th className="py-3 px-4 text-left font-medium">
                      <div className="flex items-center gap-1">
                        <User className="w-4 h-4" /> Student ID
                      </div>
                    </th>
                    <th className="py-3 px-4 text-left font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {notifications.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-4 text-center text-gray-400">
                        No verifications recorded yet
                      </td>
                    </tr>
                  ) : (
                    notifications.map((notification) => (
                      <tr
                        key={notification.id}
                        className="hover:bg-gray-700/50 transition-colors duration-150"
                      >
                        <td className="py-3 px-4 text-white font-mono text-sm">
                          {notification.schoolId}
                        </td>
                        <td className="py-3 px-4 text-white font-mono text-sm">
                          {notification.studentId}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              notification.isValid
                                ? notification.feeStatus === 'Fee Paid'
                                  ? 'bg-green-900 text-green-300'
                                  : 'bg-yellow-900 text-yellow-300'
                                : 'bg-red-900 text-red-300'
                            }`}
                          >
                            {notification.isValid ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : (
                              <XCircle className="w-3 h-3" />
                            )}
                            {notification.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right - Live Alert Panel */}
        <div className="lg:col-span-1">
          <div className="bg-gray-800/90 backdrop-blur-sm rounded-2xl p-6 shadow-2xl border border-gray-700 sticky top-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <Bell className="w-5 h-5 text-blue-400 animate-pulse" />
                Recent Verification
              </h2>
              <span className={`text-xs px-3 py-1 rounded-full ${
                recentAlert?.isValid 
                  ? recentAlert?.feeStatus === 'Fee Paid' 
                    ? 'bg-green-500/20 text-green-400'
                    : 'bg-yellow-500/20 text-yellow-400'
                  : 'bg-red-500/20 text-red-400'
              } font-medium`}>
                {recentAlert ? recentAlert.status : 'Waiting'}
              </span>
            </div>
            {recentAlert ? (
              <div className={`p-4 rounded-2xl border-l-4 ${
                recentAlert.isValid 
                  ? recentAlert.feeStatus === 'Fee Paid'
                    ? 'border-green-500 bg-green-500/10'
                    : 'border-yellow-500 bg-yellow-500/10'
                  : 'border-red-500 bg-red-500/10'
              } transition-all duration-300 hover:shadow-lg`}>
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-start gap-3">
                    {recentAlert.base64 && (
                      <img 
                        src={`data:image/jpeg;base64,${recentAlert.base64}`} 
                        alt="Student verification"
                        className="w-12 h-12 object-cover rounded-lg border border-gray-700"
                        onError={() => console.error(`Failed to render recent alert image for ${recentAlert.id}`)}
                      />
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-gray-300" />
                        <p className="font-mono text-white text-base">{recentAlert.studentId}</p>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="w-4 h-4 text-gray-300"><School className="w-4 h-4" /></span>
                        <p className="font-mono text-xs text-gray-500">{recentAlert.schoolId}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {recentAlert.confidence && (
                      <span className={`text-xs font-mono ${
                        recentAlert.confidence >= 70 
                          ? 'text-green-400' 
                          : 'text-red-400'
                      }`}>
                        {recentAlert.confidence.toFixed(1)}%
                      </span>
                    )}
                    {recentAlert.isValid ? (
                      <CheckCircle2 className="w-4 h-4 text-green-600" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-600" />
                    )}
                  </div>
                </div>
                <div className={`p-3 rounded-lg border ${
                  recentAlert.isValid
                    ? recentAlert.feeStatus === 'Fee Paid'
                      ? 'bg-green-500/30 border-green-600'
                      : 'bg-yellow-500/30 border-yellow-600'
                    : 'bg-red-500/30 border-red-600'
                } space-y-2`}>
                  <p className={recentAlert.isValid ? 'text-white' : 'text-red-400'}>{recentAlert.message}</p>
                  {recentAlert.feeStatus && recentAlert.isValid && (
                    <p className="text-white">Fee Status: {recentAlert.feeStatus}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-400 mt-3">
                  <div className="w-3"><Clock className="w-3 h-3" /></div>
                  <div>{recentAlert.timestamp}</div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="text-gray-400 mb-2">No recent verifications</div>
                <div className="text-xs text-gray-500">Next verification will appear here</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}