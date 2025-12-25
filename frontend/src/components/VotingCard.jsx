import { FaClock, FaUsers, FaCheckCircle, FaTimesCircle } from 'react-icons/fa'
import { Link } from 'react-router-dom'

const VotingCard = ({ voting }) => {
  const calculateProgress = () => {
    return (voting.currentVotes / voting.requiredVotes) * 100
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-xl font-bold text-gray-800 mb-2">{voting.title}</h3>
          <p className="text-gray-600">{voting.description}</p>
        </div>
        <span className={`px-3 py-1 rounded-full text-sm font-medium ${
          voting.status === 'active' ? 'bg-green-100 text-green-600' :
          voting.status === 'ending' ? 'bg-yellow-100 text-yellow-600' :
          'bg-gray-100 text-gray-600'
        }`}>
          {voting.status}
        </span>
      </div>
      
      {/* Work Details */}
      <div className="mb-6 p-4 bg-gray-50 rounded-lg">
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <h4 className="text-sm font-semibold text-gray-500 mb-1">Before</h4>
            <div className="grid grid-cols-2 gap-2">
              {voting.beforePhotos.map((photo, index) => (
                <img key={index} src={photo} alt="Before" className="w-full h-20 object-cover rounded" />
              ))}
            </div>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-gray-500 mb-1">After</h4>
            <div className="grid grid-cols-2 gap-2">
              {voting.afterPhotos.map((photo, index) => (
                <img key={index} src={photo} alt="After" className="w-full h-20 object-cover rounded" />
              ))}
            </div>
          </div>
        </div>
        
        <div className="flex justify-between text-sm text-gray-600">
          <div className="flex items-center space-x-1">
            <span>Cost:</span>
            <span className="font-semibold">₹{voting.cost}</span>
          </div>
          <div className="flex items-center space-x-1">
            <FaClock className="text-gray-400" />
            <span>Completed: {voting.completedDate}</span>
          </div>
        </div>
      </div>
      
      {/* Voting Progress */}
      <div className="mb-4">
        <div className="flex justify-between text-sm text-gray-600 mb-2">
          <span>Approval Progress</span>
          <span>{voting.approvalRate}% ({voting.currentVotes}/{voting.requiredVotes} votes)</span>
        </div>
        <div className="progress-bar h-3">
          <div 
            className="progress-fill bg-gradient-to-r from-green-500 to-emerald-600"
            style={{ width: `${calculateProgress()}%` }}
          />
        </div>
      </div>
      
      {/* Quick Stats */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="text-center p-3 bg-green-50 rounded-lg">
          <div className="flex items-center justify-center space-x-2">
            <FaCheckCircle className="text-green-500" />
            <span className="text-2xl font-bold text-green-600">{voting.approveVotes}</span>
          </div>
          <p className="text-sm text-gray-600 mt-1">Approve</p>
        </div>
        <div className="text-center p-3 bg-red-50 rounded-lg">
          <div className="flex items-center justify-center space-x-2">
            <FaTimesCircle className="text-red-500" />
            <span className="text-2xl font-bold text-red-600">{voting.rejectVotes}</span>
          </div>
          <p className="text-sm text-gray-600 mt-1">Reject</p>
        </div>
      </div>
      
      {/* Action Buttons */}
      <div className="flex space-x-3">
        <Link
          to={`/vote/${voting.id}`}
          className="flex-1 bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 rounded-lg font-semibold text-center hover:opacity-90 transition"
        >
          Vote Now
        </Link>
        <button className="px-4 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition">
          <FaUsers />
        </button>
      </div>
    </div>
  )
}

export default VotingCard