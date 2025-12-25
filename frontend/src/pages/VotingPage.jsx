import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { FaCheckCircle, FaTimesCircle, FaStar, FaCamera, FaPaperPlane } from 'react-icons/fa'
import { toast } from 'react-hot-toast'
import { useAuth } from '../contexts/AuthContext'
import { votingAPI } from '../services/api'

const VotingPage = () => {
  const { workId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  
  const [vote, setVote] = useState(null)
  const [ratings, setRatings] = useState({
    quality: 0,
    completeness: 0,
    durability: 0,
    satisfaction: 0
  })
  const [comment, setComment] = useState('')
  const [photos, setPhotos] = useState([])
  const [votingData, setVotingData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (workId) {
      fetchVotingData()
    }
  }, [workId])

  const fetchVotingData = async () => {
    try {
      setLoading(true)
      const response = await votingAPI.getVotingDetails(workId)
      setVotingData(response.data)
    } catch (error) {
      console.error('Error fetching voting data:', error)
      toast.error('Failed to load voting details')
    } finally {
      setLoading(false)
    }
  }

  const handleVoteSelect = (type) => {
    setVote(type)
  }

  const handleRatingChange = (category, value) => {
    setRatings({
      ...ratings,
      [category]: value
    })
  }

  const handlePhotoUpload = (e) => {
    const files = Array.from(e.target.files)
    if (files.length + photos.length > 3) {
      toast.error('Maximum 3 photos allowed')
      return
    }
    
    const newPhotos = files.map(file => ({
      file,
      preview: URL.createObjectURL(file)
    }))
    
    setPhotos([...photos, ...newPhotos])
  }

  const removePhoto = (index) => {
    const newPhotos = photos.filter((_, i) => i !== index)
    setPhotos(newPhotos)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!vote) {
      toast.error('Please select Approve or Reject')
      return
    }

    if (!user) {
      toast.error('Please login to vote')
      navigate('/login')
      return
    }

    try {
      setSubmitting(true)
      
      const voteData = {
        voteType: vote,
        ratings: ratings,
        comment: comment.trim()
      }

      await votingAPI.submitVote(workId, voteData)
      
      toast.success('Vote submitted anonymously! Thank you for participating.')
      
      // Reset form
      setVote(null)
      setRatings({
        quality: 0,
        completeness: 0,
        durability: 0,
        satisfaction: 0
      })
      setComment('')
      setPhotos([])
      
      // Navigate to results page after 2 seconds
      setTimeout(() => {
        navigate(`/results/${workId}`)
      }, 2000)
      
    } catch (error) {
      toast.error(error.message || 'Failed to submit vote')
    } finally {
      setSubmitting(false)
    }
  }

  const renderStars = (category) => {
    return (
      <div className="flex space-x-1">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => handleRatingChange(category, value)}
            className={`text-2xl transition-transform hover:scale-125 ${
              value <= ratings[category] ? 'text-yellow-500' : 'text-gray-300'
            }`}
          >
            ★
          </button>
        ))}
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading voting details...</p>
        </div>
      </div>
    )
  }

  if (!votingData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-4xl mb-4">⚠️</div>
          <h3 className="text-xl font-semibold text-gray-800 mb-2">Voting Not Found</h3>
          <p className="text-gray-600">The voting session you're looking for doesn't exist</p>
        </div>
      </div>
    )
  }

  const work = votingData.work
  const currentStats = votingData.statistics || {}

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Community Voting</h1>
        <p className="text-gray-600">
          Vote anonymously on completed work. Your identity will not be revealed to anyone.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Work Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Work Info */}
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-2">{work.title}</h2>
            <p className="text-gray-600 mb-6">{work.description}</p>
            
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <h4 className="text-sm font-semibold text-gray-500 mb-1">Category</h4>
                <p className="font-medium capitalize">{work.complaint?.category}</p>
              </div>
              <div>
                <h4 className="text-sm font-semibold text-gray-500 mb-1">Cost</h4>
                <p className="font-medium">₹{work.costIncurred?.toLocaleString()}</p>
              </div>
              <div>
                <h4 className="text-sm font-semibold text-gray-500 mb-1">Completed By</h4>
                <p className="font-medium">{work.sarpanch?.name || 'Sarpanch'}</p>
              </div>
              <div>
                <h4 className="text-sm font-semibold text-gray-500 mb-1">Location</h4>
                <p className="font-medium">{work.complaint?.location}</p>
              </div>
            </div>
          </div>

          {/* Before & After Photos */}
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h3 className="text-xl font-bold text-gray-800 mb-6">Before & After Comparison</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h4 className="text-lg font-semibold text-red-600 mb-4 flex items-center">
                  <span className="mr-2">Before Work</span>
                </h4>
                <div className="space-y-4">
                  {work.beforePhotos?.map((photo, index) => (
                    <div key={index} className="rounded-lg overflow-hidden">
                      <img src={photo.url || photo} alt={`Before ${index + 1}`} className="w-full h-64 object-cover" />
                    </div>
                  ))}
                </div>
              </div>
              
              <div>
                <h4 className="text-lg font-semibold text-green-600 mb-4 flex items-center">
                  <span className="mr-2">After Work</span>
                </h4>
                <div className="space-y-4">
                  {work.afterPhotos?.map((photo, index) => (
                    <div key={index} className="rounded-lg overflow-hidden">
                      <img src={photo.url || photo} alt={`After ${index + 1}`} className="w-full h-64 object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Voting Form */}
        <div className="space-y-6">
          {/* Current Stats */}
          <div className="bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl p-6 text-white">
            <h3 className="text-xl font-bold mb-4">Voting Status</h3>
            
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span>Approval Progress</span>
                  <span>{currentStats.approvalRate || 0}%</span>
                </div>
                <div className="progress-bar h-3 bg-white/30">
                  <div 
                    className="progress-fill bg-green-400"
                    style={{ width: `${currentStats.approvalRate || 0}%` }}
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-3 bg-green-500/30 rounded-lg">
                  <div className="text-2xl font-bold">{currentStats.approveVotes || 0}</div>
                  <div className="text-sm">Approve</div>
                </div>
                <div className="text-center p-3 bg-red-500/30 rounded-lg">
                  <div className="text-2xl font-bold">{currentStats.rejectVotes || 0}</div>
                  <div className="text-sm">Reject</div>
                </div>
              </div>
              
              <div className="text-sm text-center">
                <div className="mb-1">Required: {work.voting?.requiredApprovalRate || 70}% approval</div>
                <div>Total Votes: {currentStats.totalVotes || 0}</div>
              </div>
            </div>
          </div>

          {/* Voting Form */}
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-lg p-6">
            <h3 className="text-xl font-bold text-gray-800 mb-6">Cast Your Vote</h3>
            
            {/* Vote Selection */}
            <div className="mb-8">
              <h4 className="font-medium text-gray-700 mb-4">Do you approve this work? *</h4>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => handleVoteSelect('approve')}
                  className={`p-4 rounded-xl border-2 flex flex-col items-center justify-center transition-all ${
                    vote === 'approve'
                      ? 'border-green-500 bg-green-50'
                      : 'border-gray-200 hover:border-green-300'
                  }`}
                >
                  <FaCheckCircle className={`text-3xl mb-2 ${
                    vote === 'approve' ? 'text-green-600' : 'text-gray-400'
                  }`} />
                  <span className={`font-semibold ${
                    vote === 'approve' ? 'text-green-600' : 'text-gray-700'
                  }`}>Approve</span>
                  <span className="text-sm text-gray-500 mt-1">Work is satisfactory</span>
                </button>
                
                <button
                  type="button"
                  onClick={() => handleVoteSelect('reject')}
                  className={`p-4 rounded-xl border-2 flex flex-col items-center justify-center transition-all ${
                    vote === 'reject'
                      ? 'border-red-500 bg-red-50'
                      : 'border-gray-200 hover:border-red-300'
                  }`}
                >
                  <FaTimesCircle className={`text-3xl mb-2 ${
                    vote === 'reject' ? 'text-red-600' : 'text-gray-400'
                  }`} />
                  <span className={`font-semibold ${
                    vote === 'reject' ? 'text-red-600' : 'text-gray-700'
                  }`}>Reject</span>
                  <span className="text-sm text-gray-500 mt-1">Needs improvement</span>
                </button>
              </div>
            </div>

            {/* Ratings */}
            <div className="mb-8">
              <h4 className="font-medium text-gray-700 mb-4">Rate the work (Optional)</h4>
              
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-gray-700">Quality of Work</span>
                    <span className="text-sm text-gray-500">{ratings.quality}/5</span>
                  </div>
                  {renderStars('quality')}
                </div>
                
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-gray-700">Completeness</span>
                    <span className="text-sm text-gray-500">{ratings.completeness}/5</span>
                  </div>
                  {renderStars('completeness')}
                </div>
                
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-gray-700">Durability</span>
                    <span className="text-sm text-gray-500">{ratings.durability}/5</span>
                  </div>
                  {renderStars('durability')}
                </div>
                
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-gray-700">Overall Satisfaction</span>
                    <span className="text-sm text-gray-500">{ratings.satisfaction}/5</span>
                  </div>
                  {renderStars('satisfaction')}
                </div>
              </div>
            </div>

            {/* Comments */}
            <div className="mb-8">
              <h4 className="font-medium text-gray-700 mb-4">Comments (Optional)</h4>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your feedback about the work..."
                rows="3"
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            {/* Photo Upload */}
            <div className="mb-8">
              <h4 className="font-medium text-gray-700 mb-4">
                <FaCamera className="inline mr-2" />
                Add Your Photos (Optional)
              </h4>
              
              <div className="grid grid-cols-3 gap-2 mb-4">
                {photos.map((photo, index) => (
                  <div key={index} className="relative">
                    <img
                      src={photo.preview}
                      alt={`Upload ${index + 1}`}
                      className="w-full h-24 object-cover rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => removePhoto(index)}
                      className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm hover:bg-red-600"
                    >
                      ×
                    </button>
                  </div>
                ))}
                
                {photos.length < 3 && (
                  <label className="border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-blue-500 transition h-24">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                    <FaCamera className="text-gray-400 mb-1" />
                    <span className="text-xs text-gray-500">Add Photo</span>
                  </label>
                )}
              </div>
            </div>

            {/* Privacy Notice */}
            <div className="mb-6 p-4 bg-blue-50 rounded-lg">
              <p className="text-blue-800 text-sm">
                <strong>Your vote is anonymous:</strong> No one will know how you voted, not even the Sarpanch.
                Your identity is protected throughout the voting process.
              </p>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={!vote || submitting}
              className={`w-full py-4 rounded-lg font-semibold text-lg flex items-center justify-center space-x-2 transition ${
                vote && !submitting
                  ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:opacity-90'
                  : 'bg-gray-200 text-gray-500 cursor-not-allowed'
              }`}
            >
              {submitting ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <FaPaperPlane />
                  <span>Submit Vote Anonymously</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default VotingPage