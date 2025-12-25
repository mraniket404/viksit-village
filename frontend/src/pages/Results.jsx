import { useParams } from 'react-router-dom'
import { FaTrophy, FaArrowUp, FaStar, FaAward, FaUsers, FaChartBar } from 'react-icons/fa'
import ResultCard from '../components/ResultCard'

const Results = () => {
  const { workId } = useParams()

  const resultData = {
    id: workId,
    title: "Road Repair Work",
    description: "Road repair completed near Hanuman Temple",
    status: "approved",
    approvalRate: 78,
    approveVotes: 66,
    rejectVotes: 19,
    totalVotes: 85,
    requiredApproval: 70,
    votingEnded: "January 28, 2024",
    
    // Impact data
    newRating: 4.3,
    oldRating: 4.2,
    ratingIncrease: 0.1,
    newRank: 3,
    oldRank: 5,
    rankImprovement: 2,
    
    // Quality ratings
    averageRatings: {
      quality: 4.2,
      completeness: 4.5,
      durability: 3.8,
      satisfaction: 4.1
    },
    
    // Top feedback
    topFeedback: [
      {
        comment: "Good work! Road is much smoother now",
        rating: 5,
        timeAgo: "2 days ago"
      },
      {
        comment: "Quality could be better, but acceptable",
        rating: 3,
        timeAgo: "2 days ago"
      },
      {
        comment: "Happy with the repair work",
        rating: 4,
        timeAgo: "1 day ago"
      }
    ],
    
    // Category impact
    categoryImpacts: [
      {
        name: "Infrastructure Rating",
        oldValue: 3.8,
        newValue: 4.0,
        change: "+0.2"
      },
      {
        name: "Road Quality",
        oldValue: 3.5,
        newValue: 4.2,
        change: "+0.7"
      }
    ]
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Voting Results</h1>
        <p className="text-gray-600">
          See how the community voted and its impact on village rating
        </p>
      </div>

      {/* Main Result Card */}
      <ResultCard result={resultData} />

      {/* Detailed Statistics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Vote Distribution */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-6">Vote Distribution</h3>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-green-600 font-medium">Approve Votes</span>
                <span className="font-semibold">{resultData.approveVotes} ({resultData.approvalRate}%)</span>
              </div>
              <div className="progress-bar h-3 bg-gray-200">
                <div 
                  className="progress-fill h-3 bg-green-500"
                  style={{ width: `${resultData.approvalRate}%` }}
                />
              </div>
            </div>
            
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-red-600 font-medium">Reject Votes</span>
                <span className="font-semibold">{resultData.rejectVotes} ({100 - resultData.approvalRate}%)</span>
              </div>
              <div className="progress-bar h-3 bg-gray-200">
                <div 
                  className="progress-fill h-3 bg-red-500"
                  style={{ width: `${100 - resultData.approvalRate}%` }}
                />
              </div>
            </div>
          </div>
          
          <div className="mt-6 pt-6 border-t">
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-800">{resultData.totalVotes}</div>
                <div className="text-gray-600">Total Votes</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{resultData.approvalRate}%</div>
                <div className="text-gray-600">Approval Rate</div>
              </div>
            </div>
          </div>
        </div>

        {/* Quality Ratings */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-6">Quality Ratings</h3>
          <div className="space-y-4">
            {Object.entries(resultData.averageRatings).map(([key, value]) => (
              <div key={key} className="flex justify-between items-center">
                <span className="text-gray-700 capitalize">{key}</span>
                <div className="flex items-center space-x-2">
                  <div className="flex">
                    {[...Array(5)].map((_, i) => (
                      <span
                        key={i}
                        className={`text-xl ${i < Math.floor(value) ? 'text-yellow-500' : 'text-gray-300'}`}
                      >
                        ★
                      </span>
                    ))}
                  </div>
                  <span className="font-bold">{value.toFixed(1)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Impact Summary */}
        <div className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl p-6 text-white">
          <h3 className="text-xl font-bold mb-6">Village Impact</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                  <FaStar className="text-yellow-300" />
                </div>
                <div>
                  <div className="text-sm">Village Rating</div>
                  <div className="text-2xl font-bold">{resultData.newRating}</div>
                </div>
              </div>
              <div className="text-green-200 font-bold">+{resultData.ratingIncrease}</div>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                  <FaAward className="text-yellow-300" />
                </div>
                <div>
                  <div className="text-sm">Leaderboard Rank</div>
                  <div className="text-2xl font-bold">#{resultData.newRank}</div>
                </div>
              </div>
              <div className="text-green-200 font-bold">+{resultData.rankImprovement}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Category Impacts */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-xl font-bold text-gray-800 mb-6">Category Improvements</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {resultData.categoryImpacts.map((category, index) => (
            <div key={index} className="border border-gray-200 rounded-lg p-4">
              <h4 className="font-semibold text-gray-800 mb-2">{category.name}</h4>
              <div className="flex justify-between items-center">
                <div>
                  <div className="text-2xl font-bold text-gray-800">{category.newValue}</div>
                  <div className="text-sm text-gray-500">from {category.oldValue}</div>
                </div>
                <div className={`px-3 py-1 rounded-full font-semibold ${
                  category.change.startsWith('+') 
                    ? 'bg-green-100 text-green-600' 
                    : 'bg-red-100 text-red-600'
                }`}>
                  {category.change}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Community Feedback */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-xl font-bold text-gray-800 mb-6">Community Feedback</h3>
        <div className="space-y-4">
          {resultData.topFeedback.map((feedback, index) => (
            <div key={index} className="flex items-start space-x-4 p-4 bg-gray-50 rounded-lg">
              <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0">
                <span className="text-lg">👤</span>
              </div>
              <div className="flex-1">
                <p className="text-gray-700 mb-2">{feedback.comment}</p>
                <div className="flex items-center justify-between">
                  <div className="flex">
                    {[...Array(5)].map((_, i) => (
                      <span
                        key={i}
                        className={`text-lg ${i < feedback.rating ? 'text-yellow-500' : 'text-gray-300'}`}
                      >
                        ★
                      </span>
                    ))}
                  </div>
                  <span className="text-sm text-gray-500">{feedback.timeAgo}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Next Steps */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl p-8">
        <h3 className="text-2xl font-bold text-gray-800 mb-4">What Happens Next?</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-xl">
            <div className="text-4xl mb-4">🏆</div>
            <h4 className="text-lg font-semibold mb-2">Village Rating Updated</h4>
            <p className="text-gray-600">Village rating increased based on community satisfaction</p>
          </div>
          <div className="bg-white p-6 rounded-xl">
            <div className="text-4xl mb-4">📊</div>
            <h4 className="text-lg font-semibold mb-2">Leaderboard Impact</h4>
            <p className="text-gray-600">Village moved up in district leaderboard ranking</p>
          </div>
          <div className="bg-white p-6 rounded-xl">
            <div className="text-4xl mb-4">🚀</div>
            <h4 className="text-lg font-semibold mb-2">New Work Started</h4>
            <p className="text-gray-600">Sarpanch can now focus on next community complaint</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Results