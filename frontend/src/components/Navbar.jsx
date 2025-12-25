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
  FaCog
} from 'react-icons/fa'
import { useAuth } from '../contexts/AuthContext'
import { toast } from 'react-hot-toast'

const Navbar = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout, getUserPoints } = useAuth()
  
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
                
                {/* Notification Bell */}
                <button className="relative p-2 hover:bg-gray-100 rounded-lg">
                  <FaBell className="text-gray-600" />
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    3
                  </span>
                </button>
                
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