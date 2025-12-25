import { useState } from 'react'
import { 
  FaCheckCircle, 
  FaTimesCircle, 
  FaClock, 
  FaChartLine, 
  FaMoneyBillWave,
  FaUsers,
  FaStar,
  FaTrophy
} from 'react-icons/fa'

const SarpanchDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview')

  const dashboardStats = {
    overview: {
      totalComplaints: 25,
      completedWorks: 12,
      pendingWorks: 3,
      communityApprovalRate: 78,
      averageQualityRating: 4.2,
      totalBudgetManaged: '₹5,20,000',
      villageRatingImpact: '+0.8',
      leaderboardRank: 3
    },
    
    activeWorks: [
      {
        id: 1,
        title: "Road Repair - Temple Area",
        complaintId: "CMP-001",
        startDate: "Jan 20, 2024",
        deadline: "Feb 5, 2024",
        budget: "₹45,000",
        status: "in_progress",
        progress: 65
      },
      {
        id: 2,
        title: "Drainage Cleaning - Ward 4",
        complaintId: "CMP-002",
        startDate: "Jan 25, 2024",
        deadline: "Feb 10, 2024",
        budget: "₹25,000",
        status: "planning",
        progress: 30
      }
    ],
    
    pendingVotings: [
      {
        id: 1,
        title: "Road Repair Work",
        votes: { approve: 29, reject: 16, total: 45 },
        approvalRate: 64,
        deadline: "3 days left",
        status: "voting_active"
      }
    ],
    
    recentResults: [
      {
        id: 1,
        title: "Street Light Installation",
        result: "approved",
        approvalRate: 85,
        date: "Jan 22, 2024",
        ratingImpact: "+0.15"
      },
      {
        id: 2,
        title: "Water Pipe Repair",
        result: "rejected",
        approvalRate: 65,
        date: "Jan 20, 2024",
        ratingImpact: "0.00"
      }
    ]
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: '📊' },
    { id: 'active', label: 'Active Works', icon: '🛠️' },
    { id: 'votings', label: 'Pending Votings', icon: '🗳️' },
    { id: 'history', label: 'History', icon: '📜' }
  ]

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Sarpanch Dashboard</h1>
          <p className="text-gray-600">Manage complaints, complete works, and track community approval</p>
        </div>
        <div className="flex items-center space-x-2 mt-4 md:mt-0">
          <span className="px-4 py-2 bg-blue-100 text-blue-600 rounded-lg font-semibold">
            Amarapur Village
          </span>
          <span className="px-4 py-2 bg-green-100 text-green-600 rounded-lg font-semibold">
            Rating: 4.2 ⭐
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <div className="flex border-b">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 py-4 text-center font-medium transition ${
                activeTab === tab.id
                  ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <span className="mr-2">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {activeTab === 'overview' && (
            <div className="space-y-8">
              {/* Stats Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div className="bg-white border border-gray-200 rounded-xl p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-600 text-sm">Total Complaints</p>
                      <p className="text-3xl font-bold mt-2">{dashboardStats.overview.totalComplaints}</p>
                    </div>
                    <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                      <FaChartLine className="text-blue-600 text-2xl" />
                    </div>
                  </div>
                </div>
                
                <div className="bg-white border border-gray-200 rounded-xl p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-600 text-sm">Completed Works</p>
                      <p className="text-3xl font-bold mt-2">{dashboardStats.overview.completedWorks}</p>
                    </div>
                    <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                      <FaCheckCircle className="text-green-600 text-2xl" />
                    </div>
                  </div>
                </div>
                
                <div className="bg-white border border-gray-200 rounded-xl p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-600 text-sm">Approval Rate</p>
                      <p className="text-3xl font-bold mt-2">{dashboardStats.overview.communityApprovalRate}%</p>
                    </div>
                    <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                      <FaUsers className="text-purple-600 text-2xl" />
                    </div>
                  </div>
                </div>
                
                <div className="bg-white border border-gray-200 rounded-xl p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-600 text-sm">Quality Rating</p>
                      <p className="text-3xl font-bold mt-2">{dashboardStats.overview.averageQualityRating}</p>
                    </div>
                    <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                      <FaStar className="text-yellow-600 text-2xl" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Performance Metrics */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl p-6 text-white">
                  <h3 className="text-xl font-bold mb-6">Financial Overview</h3>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center space-x-3">
                        <FaMoneyBillWave className="text-2xl" />
                        <div>
                          <div className="text-sm">Total Budget Managed</div>
                          <div className="text-2xl font-bold">{dashboardStats.overview.totalBudgetManaged}</div>
                        </div>
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <div className="flex items-center space-x-3">
                        <FaTrophy className="text-2xl" />
                        <div>
                          <div className="text-sm">Village Rating Impact</div>
                          <div className="text-2xl font-bold">{dashboardStats.overview.villageRatingImpact}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="bg-white border border-gray-200 rounded-xl p-6">
                  <h3 className="text-xl font-bold text-gray-800 mb-6">Quick Actions</h3>
                  <div className="space-y-3">
                    <button className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition">
                      View New Complaints (3)
                    </button>
                    <button className="w-full bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 transition">
                      Submit Completed Work
                    </button>
                    <button className="w-full border border-gray-300 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-50 transition">
                      Check Voting Results
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'active' && (
            <div className="space-y-6">
              <h3 className="text-xl font-bold text-gray-800">Active Works in Progress</h3>
              {dashboardStats.activeWorks.map(work => (
                <div key={work.id} className="bg-white border border-gray-200 rounded-xl p-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between mb-4">
                    <div>
                      <h4 className="text-lg font-semibold text-gray-800">{work.title}</h4>
                      <p className="text-gray-600 text-sm">Complaint ID: {work.complaintId}</p>
                    </div>
                    <div className="flex items-center space-x-2 mt-2 md:mt-0">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                        work.status === 'in_progress' ? 'bg-blue-100 text-blue-600' :
                        work.status === 'planning' ? 'bg-yellow-100 text-yellow-600' :
                        'bg-gray-100 text-gray-600'
                      }`}>
                        {work.status.replace('_', ' ')}
                      </span>
                      <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-sm font-medium">
                        Budget: {work.budget}
                      </span>
                    </div>
                  </div>
                  
                  <div className="mb-4">
                    <div className="flex justify-between text-sm text-gray-600 mb-2">
                      <span>Progress</span>
                      <span>{work.progress}%</span>
                    </div>
                    <div className="progress-bar h-3 bg-gray-200">
                      <div 
                        className="progress-fill h-3 bg-green-500"
                        style={{ width: `${work.progress}%` }}
                      />
                    </div>
                  </div>
                  
                  <div className="flex flex-wrap justify-between items-center text-sm text-gray-600">
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-1">
                        <FaClock className="text-gray-400" />
                        <span>Started: {work.startDate}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <span>Deadline: {work.deadline}</span>
                      </div>
                    </div>
                    
                    <div className="flex space-x-3 mt-3 md:mt-0">
                      <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">
                        Update Progress
                      </button>
                      <button className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition">
                        Mark Complete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'votings' && (
            <div className="space-y-6">
              <h3 className="text-xl font-bold text-gray-800">Pending Community Voting</h3>
              {dashboardStats.pendingVotings.map(voting => (
                <div key={voting.id} className="bg-white border border-gray-200 rounded-xl p-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between mb-6">
                    <div>
                      <h4 className="text-lg font-semibold text-gray-800">{voting.title}</h4>
                      <p className="text-gray-600">Awaiting community approval</p>
                    </div>
                    <div className="flex items-center space-x-2 mt-2 md:mt-0">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                        voting.status === 'voting_active' ? 'bg-green-100 text-green-600' :
                        'bg-gray-100 text-gray-600'
                      }`}>
                        {voting.status.replace('_', ' ')}
                      </span>
                      <span className="px-3 py-1 bg-red-100 text-red-600 rounded-full text-sm font-medium">
                        {voting.deadline}
                      </span>
                    </div>
                  </div>
                  
                  <div className="mb-6">
                    <div className="flex justify-between text-sm text-gray-600 mb-2">
                      <span>Approval Progress</span>
                      <span>{voting.approvalRate}% ({voting.votes.approve}/{voting.votes.total} votes)</span>
                    </div>
                    <div className="progress-bar h-3 bg-gray-200">
                      <div 
                        className="progress-fill h-3 bg-green-500"
                        style={{ width: `${voting.approvalRate}%` }}
                      />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 mt-4">
                      <div className="text-center p-3 bg-green-50 rounded-lg">
                        <div className="text-2xl font-bold text-green-600">{voting.votes.approve}</div>
                        <div className="text-green-700 text-sm">Approve Votes</div>
                      </div>
                      <div className="text-center p-3 bg-red-50 rounded-lg">
                        <div className="text-2xl font-bold text-red-600">{voting.votes.reject}</div>
                        <div className="text-red-700 text-sm">Reject Votes</div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <div className="text-sm text-gray-600">
                      Minimum 70% required for approval
                    </div>
                    <button className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition">
                      View Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'history' && (
            <div className="space-y-6">
              <h3 className="text-xl font-bold text-gray-800">Recent Voting Results</h3>
              {dashboardStats.recentResults.map(result => (
                <div key={result.id} className="bg-white border border-gray-200 rounded-xl p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h4 className="text-lg font-semibold text-gray-800">{result.title}</h4>
                      <p className="text-gray-600">Completed on {result.date}</p>
                    </div>
                    <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                      result.result === 'approved' 
                        ? 'bg-green-100 text-green-600' 
                        : 'bg-red-100 text-red-600'
                    }`}>
                      {result.result.toUpperCase()}
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                    <div className="text-center p-3 bg-gray-50 rounded-lg">
                      <div className="text-xl font-bold">{result.approvalRate}%</div>
                      <div className="text-gray-600 text-sm">Approval Rate</div>
                    </div>
                    <div className="text-center p-3 bg-gray-50 rounded-lg">
                      <div className="text-xl font-bold">{result.ratingImpact}</div>
                      <div className="text-gray-600 text-sm">Rating Impact</div>
                    </div>
                  </div>
                  
                  <div className="flex justify-between items-center text-sm">
                    <div className="text-gray-600">
                      {result.result === 'approved' 
                        ? '✅ Village rating increased' 
                        : '❌ Work needs redoing'}
                    </div>
                    <button className="text-blue-600 hover:text-blue-700 font-medium">
                      View Details →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default SarpanchDashboard