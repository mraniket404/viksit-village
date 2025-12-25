import { FaCheckCircle, FaTimesCircle, FaClock, FaUsers } from 'react-icons/fa'

const VotingProgress = ({ voting }) => {
  const progress = (voting.currentVotes / voting.requiredVotes) * 100
  
  return (
    <div className="glass-effect rounded-2xl p-6">
      <h3 className="text-xl font-bold text-white mb-6">Live Voting Progress</h3>
      
      {/* Progress Bar */}
      <div className="mb-6">
        <div className="flex justify-between text-white mb-2">
          <span>Community Approval</span>
          <span>{progress.toFixed(1)}%</span>
        </div>
        <div className="progress-bar h-4">
          <div 
            className="progress-fill bg-gradient-to-r from-green-400 to-emerald-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
      
      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-green-500/20 p-4 rounded-xl">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
              <FaCheckCircle className="text-white text-xl" />
            </div>
            <div>
              <div className="text-2xl font-bold text-white">{voting.approveVotes}</div>
              <div className="text-green-200 text-sm">Approve Votes</div>
            </div>
          </div>
        </div>
        
        <div className="bg-red-500/20 p-4 rounded-xl">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-red-500 rounded-lg flex items-center justify-center">
              <FaTimesCircle className="text-white text-xl" />
            </div>
            <div>
              <div className="text-2xl font-bold text-white">{voting.rejectVotes}</div>
              <div className="text-red-200 text-sm">Reject Votes</div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Additional Info */}
      <div className="space-y-3">
        <div className="flex justify-between text-gray-300">
          <div className="flex items-center space-x-2">
            <FaUsers />
            <span>Total Votes</span>
          </div>
          <span className="font-semibold">{voting.totalVotes}</span>
        </div>
        
        <div className="flex justify-between text-gray-300">
          <div className="flex items-center space-x-2">
            <FaClock />
            <span>Time Left</span>
          </div>
          <span className="font-semibold">{voting.timeLeft}</span>
        </div>
        
        <div className="flex justify-between text-gray-300">
          <span>Required Approval</span>
          <span className="font-semibold text-yellow-300">70%</span>
        </div>
      </div>
      
      {/* Needed Votes */}
      {progress < 70 && (
        <div className="mt-6 p-4 bg-yellow-500/20 rounded-lg">
          <p className="text-yellow-200 text-center">
            Need {voting.requiredVotes - voting.currentVotes} more approve votes to reach 70%
          </p>
        </div>
      )}
    </div>
  )
}

export default VotingProgress