import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { FaFilter, FaSearch, FaClock, FaFire } from 'react-icons/fa'
import VotingCard from '../components/VotingCard'
import { votingAPI } from '../services/api'

const ActiveVotings = () => {
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [votings, setVotings] = useState([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    activeVotings: 0,
    totalVotes: 0,
    approvedWorks: 0,
    endingSoon: 0
  })

  useEffect(() => {
    fetchVotingsData()
  }, [])

  const fetchVotingsData = async () => {
    try {
      setLoading(true)
      const response = await votingAPI.getActiveVotings()
      setVotings(response.data || [])
      
      // Calculate stats
      const activeVotings = response.data?.length || 0
      const endingSoon = response.data?.filter(v => {
        const endDate = new Date(v.voting?.endDate)
        const now = new Date()
        const daysLeft = (endDate - now) / (1000 * 60 * 60 * 24)
        return daysLeft <= 2
      }).length || 0
      
      setStats({
        activeVotings,
        totalVotes: 0, // You might need to calculate this from backend
        approvedWorks: 0, // You might need to fetch this from backend
        endingSoon
      })
      
    } catch (error) {
      console.error('Error fetching votings:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredVotings = votings.filter(voting => {
    if (filter !== 'all' && voting.complaint?.category !== filter) return false
    if (search && !voting.title.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading active votings...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Active Community Votings</h1>
        <p className="text-gray-600">
          Vote on completed works. Your vote decides if the work is approved or needs improvement.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <FaClock className="text-blue-600 text-2xl" />
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-800">{stats.activeVotings}</div>
              <div className="text-gray-600">Active Votings</div>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <span className="text-green-600 text-2xl font-bold">85</span>
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-800">{stats.totalVotes}</div>
              <div className="text-gray-600">Total Votes</div>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <span className="text-purple-600 text-2xl font-bold">78%</span>
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-800">{stats.approvedWorks}</div>
              <div className="text-gray-600">Approved Works</div>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
              <FaFire className="text-red-600 text-2xl" />
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-800">{stats.endingSoon}</div>
              <div className="text-gray-600">Ending Soon</div>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="bg-white p-6 rounded-xl shadow-lg">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search votings..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          
          <div className="flex items-center space-x-4">
            <FaFilter className="text-gray-600" />
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="all">All Categories</option>
              <option value="infrastructure">Infrastructure</option>
              <option value="water">Water</option>
              <option value="cleanliness">Cleanliness</option>
              <option value="education">Education</option>
              <option value="health">Health</option>
            </select>
          </div>
        </div>
      </div>

      {/* Voting Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredVotings.map(voting => (
          <VotingCard key={voting._id || voting.id} voting={voting} />
        ))}
      </div>

      {/* No Results */}
      {filteredVotings.length === 0 && (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">📝</div>
          <h3 className="text-xl font-semibold text-gray-800 mb-2">No Active Votings</h3>
          <p className="text-gray-600">Check back later for new community votings</p>
        </div>
      )}

      {/* Voting Guide */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl p-8">
        <h3 className="text-2xl font-bold text-gray-800 mb-6">How Community Voting Works</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-xl">
            <div className="text-4xl mb-4">1️⃣</div>
            <h4 className="text-lg font-semibold mb-2">Sarpanch Completes Work</h4>
            <p className="text-gray-600">After complaint, Sarpanch completes the work and submits for community approval</p>
          </div>
          <div className="bg-white p-6 rounded-xl">
            <div className="text-4xl mb-4">2️⃣</div>
            <h4 className="text-lg font-semibold mb-2">Community Votes</h4>
            <p className="text-gray-600">All village members vote anonymously - Approve or Reject the completed work</p>
          </div>
          <div className="bg-white p-6 rounded-xl">
            <div className="text-4xl mb-4">3️⃣</div>
            <h4 className="text-lg font-semibold mb-2">Impact Village Rating</h4>
            <p className="text-gray-600">If 70% approve, village rating increases. If rejected, work needs redoing</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ActiveVotings