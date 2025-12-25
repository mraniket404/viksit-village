import { Link, useLocation, useNavigate } from 'react-router-dom'
import { 
  FaHome, 
  FaPlusCircle, 
  FaVoteYea, 
  FaChartBar, 
  FaUser, 
  FaUserTie,
  FaBell,
  FaSignOutAlt,
  FaCog,
  FaTimes,
  FaCheckCircle
} from 'react-icons/fa'
import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useSocket } from '../contexts/SocketContext'
import { toast } from 'react-hot-toast'

const Navbar = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout, getUserPoints } = useAuth()
  const { notifications, unreadCount, markAllAsRead, markAsRead, clearNotifications } = useSocket()
  
  const [showNotifications, setShowNotifications] = useState(false)
  const notificationsRef = useRef(null)

  const navItems = [
    { path: '/', label: 'Home', icon: <FaHome /> },
    { path: '/submit-complaint', label: 'Submit Complaint', icon: <FaPlusCircle /> },
    { path: '/active-votings', label: 'Active Votings', icon: <FaVoteYea /> },
    ...(user?.role === 'sarpanch' || user?.role === 'admin' ? [
      { path: '/sarpanch', label: 'Sarpanch', icon: <FaUserTie /> }
    ] : []),
    { path: '/profile', label: 'Profile', icon: <FaUser /> },
  ]

  const handleLogout = async () => {
    try {
      await logout()
      navigate('/login')
    } catch (error) {
      toast.error('Logout failed')
    }
  }

  // Close notifications when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setShowNotifications(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const formatTimeAgo = (timestamp) => {
    if (!timestamp) return 'Just now'
    
    const date = new Date(timestamp)
    const now = new Date()
    const diffMs = now - date
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short'
    })
  }

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'new_complaint':
        return <span className="text-blue-500 text-lg">📢</span>
      case 'new_voting':
        return <span className="text-green-500 text-lg">🗳️</span>
      case 'voting_result':
        return <span className="text-yellow-500 text-lg">🎉</span>
      case 'comment_added':
        return <span className="text-purple-500 text-lg">💬</span>
      case 'complaint_supported':
        return <span className="text-pink-500 text-lg">👍</span>
      default:
        return <span className="text-gray-500 text-lg">📢</span>
    }
  }

  return (
    <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-md shadow-lg">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center py-4">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-xl">ग्राम</span>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-blue-600">Gram Samadhan</h1>
              <p className="text-sm text-gray-600">Community Powered Development</p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-6">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all ${
                  location.pathname === item.path
                    ? 'bg-blue-100 text-blue-600'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <span>{item.icon}</span>
                <span className="font-medium">{item.label}</span>
              </Link>
            ))}
            
            {/* User Info */}
            {user && (
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center">
                    <span className="text-white font-bold">
                      {user.name?.charAt(0) || 'U'}
                    </span>
                  </div>
                  <div>
                    <div className="text-sm font-medium">{user.name || 'Villager'}</div>
                    <div className="text-xs text-gray-500">{getUserPoints()} points</div>
                  </div>
                </div>
                
                {/* Notification Bell with Dropdown */}
                <div className="relative" ref={notificationsRef}>
                  <button 
                    onClick={() => setShowNotifications(!showNotifications)}
                    className="relative p-2 hover:bg-gray-100 rounded-lg"
                  >
                    <FaBell className="text-gray-600" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>
                  
                  {/* Notifications Dropdown */}
                  {showNotifications && (
                    <div className="absolute right-0 mt-2 w-96 bg-white rounded-xl shadow-2xl border border-gray-200 max-h-96 overflow-hidden flex flex-col">
                      {/* Header */}
                      <div className="p-4 border-b border-gray-200 flex justify-between items-center">
                        <h3 className="font-bold text-gray-800">Notifications</h3>
                        <div className="flex space-x-2">
                          <button
                            onClick={markAllAsRead}
                            className="text-xs text-blue-600 hover:text-blue-800"
                          >
                            Mark all read
                          </button>
                          <button
                            onClick={clearNotifications}
                            className="text-xs text-red-600 hover:text-red-800"
                          >
                            Clear all
                          </button>
                        </div>
                      </div>
                      
                      {/* Notifications List */}
                      <div className="flex-1 overflow-y-auto">
                        {notifications.length > 0 ? (
                          notifications.map((notification) => (
                            <div
                              key={notification.id}
                              className={`p-4 border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition ${
                                notification.read ? 'opacity-75' : 'bg-blue-50'
                              }`}
                              onClick={() => {
                                markAsRead(notification.id)
                                // Navigate based on notification type
                                if (notification.data?.complaintId) {
                                  navigate(`/complaints/${notification.data.complaintId}`)
                                } else if (notification.data?.workId) {
                                  navigate(`/vote/${notification.data.workId}`)
                                }
                                setShowNotifications(false)
                              }}
                            >
                              <div className="flex items-start space-x-3">
                                <div className="mt-1">
                                  {getNotificationIcon(notification.type)}
                                </div>
                                <div className="flex-1">
                                  <div className="flex justify-between items-start">
                                    <h4 className="font-medium text-gray-800">
                                      {notification.title}
                                    </h4>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        markAsRead(notification.id)
                                      }}
                                      className="text-gray-400 hover:text-gray-600"
                                    >
                                      <FaTimes className="w-3 h-3" />
                                    </button>
                                  </div>
                                  <p className="text-sm text-gray-600 mt-1">
                                    {notification.message}
                                  </p>
                                  <div className="flex justify-between items-center mt-2">
                                    <span className="text-xs text-gray-500">
                                      {formatTimeAgo(notification.timestamp)}
                                    </span>
                                    {!notification.read && (
                                      <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="p-8 text-center">
                            <div className="text-4xl mb-4">📭</div>
                            <p className="text-gray-600">No notifications yet</p>
                            <p className="text-sm text-gray-500 mt-1">Stay tuned for updates!</p>
                          </div>
                        )}
                      </div>
                      
                      {/* Footer */}
                      <div className="p-3 border-t border-gray-200 text-center">
                        <Link
                          to="/profile"
                          onClick={() => setShowNotifications(false)}
                          className="text-sm text-blue-600 hover:text-blue-800"
                        >
                          View all notifications
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
                
                {/* Logout Button */}
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-2 px-4 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition"
                >
                  <FaSignOutAlt />
                  <span className="font-medium">Logout</span>
                </button>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button className="md:hidden text-2xl text-gray-700">
            ☰
          </button>
        </div>
      </div>
    </nav>
  )
}

export default Navbar