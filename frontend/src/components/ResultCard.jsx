import { FaTrophy, FaArrowUp, FaStar, FaAward } from 'react-icons/fa'

const ResultCard = ({ result }) => {
  const isApproved = result.approvalRate >= 70
  
  return (
    <div className={`rounded-2xl p-6 ${isApproved ? 'bg-gradient-to-br from-green-50 to-emerald-100' : 'bg-gradient-to-br from-red-50 to-rose-100'}`}>
      {/* Header */}
      <div className="flex justify-between items-start mb-6">
        <div>
          <h3 className="text-2xl font-bold text-gray-800">{result.title}</h3>
          <p className="text-gray-600">{result.description}</p>
        </div>
        {isApproved ? (
          <div className="flex items-center space-x-2 text-green-600">
            <FaTrophy className="text-3xl" />
            <span className="text-xl font-bold">APPROVED</span>
          </div>
        ) : (
          <div className="flex items-center space-x-2 text-red-600">
            <span className="text-xl font-bold">REJECTED</span>
          </div>
        )}
      </div>
      
      {/* Result Bars */}
      <div className="mb-8">
        <div className="flex justify-between mb-2">
          <span className="text-gray-700">Approval Rate</span>
          <span className={`font-bold ${isApproved ? 'text-green-600' : 'text-red-600'}`}>
            {result.approvalRate}%
          </span>
        </div>
        <div className="progress-bar h-4 bg-gray-200">
          <div 
            className={`progress-fill h-4 ${isApproved ? 'bg-green-500' : 'bg-red-500'}`}
            style={{ width: `${result.approvalRate}%` }}
          />
        </div>
        
        <div className="grid grid-cols-2 gap-4 mt-4">
          <div className="text-center p-3 bg-green-100 rounded-lg">
            <div className="text-3xl font-bold text-green-600">{result.approveVotes}</div>
            <div className="text-green-700">Approve Votes</div>
          </div>
          <div className="text-center p-3 bg-red-100 rounded-lg">
            <div className="text-3xl font-bold text-red-600">{result.rejectVotes}</div>
            <div className="text-red-700">Reject Votes</div>
          </div>
        </div>
      </div>
      
      {/* Impact Section */}
      {isApproved && (
        <div className="mb-6">
          <h4 className="text-lg font-semibold text-gray-800 mb-4">Village Impact</h4>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white p-4 rounded-lg shadow-sm">
              <div className="flex items-center space-x-2 mb-2">
                <FaStar className="text-yellow-500" />
                <span className="font-bold">Village Rating</span>
              </div>
              <div className="flex items-baseline space-x-2">
                <span className="text-2xl font-bold text-gray-800">{result.newRating}</span>
                <span className="text-green-600 flex items-center">
                  <FaArrowUp />
                  +{result.ratingIncrease}
                </span>
              </div>
            </div>
            
            <div className="bg-white p-4 rounded-lg shadow-sm">
              <div className="flex items-center space-x-2 mb-2">
                <FaAward className="text-purple-500" />
                <span className="font-bold">Leaderboard</span>
              </div>
              <div className="flex items-baseline space-x-2">
                <span className="text-2xl font-bold text-gray-800">#{result.newRank}</span>
                <span className="text-green-600">+{result.rankImprovement}</span>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Feedback Summary */}
      <div className="pt-6 border-t">
        <h4 className="text-lg font-semibold text-gray-800 mb-3">Community Feedback</h4>
        <div className="space-y-3">
          {result.topFeedback.map((feedback, index) => (
            <div key={index} className="flex items-start space-x-3">
              <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
                <span className="text-sm">👤</span>
              </div>
              <div>
                <p className="text-gray-700">{feedback.comment}</p>
                <div className="flex items-center space-x-1 mt-1">
                  {[...Array(5)].map((_, i) => (
                    <span key={i} className={i < feedback.rating ? 'star-rating' : 'star-empty'}>
                      ★
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default ResultCard