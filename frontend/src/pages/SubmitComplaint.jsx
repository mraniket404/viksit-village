import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FaCamera, FaMapMarkerAlt, FaPaperPlane } from 'react-icons/fa'
import { toast } from 'react-hot-toast'
import { useAuth } from '../contexts/AuthContext'
import { complaintAPI } from '../services/api'

const SubmitComplaint = () => {
  const [formData, setFormData] = useState({
    title: '',
    category: 'infrastructure',
    description: '',
    location: '',
    priority: 'medium',
    photos: []
  })
  
  const [loading, setLoading] = useState(false)
  const { user } = useAuth()
  const navigate = useNavigate()

  const categories = [
    { value: 'infrastructure', label: 'Infrastructure (Roads, Buildings)' },
    { value: 'water', label: 'Water Supply' },
    { value: 'electricity', label: 'Electricity' },
    { value: 'cleanliness', label: 'Cleanliness & Sanitation' },
    { value: 'education', label: 'Education' },
    { value: 'health', label: 'Health' },
    { value: 'other', label: 'Other' }
  ]

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handlePhotoUpload = (e) => {
    const files = Array.from(e.target.files)
    if (files.length + formData.photos.length > 3) {
      toast.error('Maximum 3 photos allowed')
      return
    }
    
    const newPhotos = files.map(file => ({
      file,
      preview: URL.createObjectURL(file)
    }))
    
    setFormData({
      ...formData,
      photos: [...formData.photos, ...newPhotos]
    })
  }

  const removePhoto = (index) => {
    const newPhotos = formData.photos.filter((_, i) => i !== index)
    setFormData({ ...formData, photos: newPhotos })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!formData.title || !formData.description || !formData.location) {
      toast.error('Please fill all required fields')
      return
    }

    if (!user) {
      toast.error('Please login to submit a complaint')
      navigate('/login')
      return
    }

    try {
      setLoading(true)
      
      const complaintData = new FormData()
      complaintData.append('title', formData.title)
      complaintData.append('category', formData.category)
      complaintData.append('description', formData.description)
      complaintData.append('location', formData.location)
      complaintData.append('priority', formData.priority)
      
      // Add photos
      formData.photos.forEach(photo => {
        complaintData.append('photos', photo.file)
      })

      await complaintAPI.submitComplaint(complaintData)
      
      toast.success('Complaint submitted successfully!')
      
      // Reset form
      setFormData({
        title: '',
        category: 'infrastructure',
        description: '',
        location: '',
        priority: 'medium',
        photos: []
      })
      
      // Navigate to home after 2 seconds
      setTimeout(() => {
        navigate('/')
      }, 2000)
      
    } catch (error) {
      toast.error(error.message || 'Failed to submit complaint')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Submit New Complaint</h1>
        <p className="text-gray-600">
          Report issues in your village. Your complaint will be reviewed by Sarpanch and community.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-lg p-6">
        {/* Title */}
        <div className="mb-6">
          <label className="block text-gray-700 font-medium mb-2">
            Complaint Title *
          </label>
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleChange}
            placeholder="e.g., Road repair needed near temple"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            required
          />
        </div>

        {/* Category and Priority */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <label className="block text-gray-700 font-medium mb-2">
              Category *
            </label>
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              {categories.map(cat => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-gray-700 font-medium mb-2">
              Priority *
            </label>
            <select
              name="priority"
              value={formData.priority}
              onChange={handleChange}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="low">Low Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="high">High Priority</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
        </div>

        {/* Description */}
        <div className="mb-6">
          <label className="block text-gray-700 font-medium mb-2">
            Description *
          </label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            placeholder="Describe the issue in detail..."
            rows="4"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            required
          />
        </div>

        {/* Location */}
        <div className="mb-6">
          <label className="block text-gray-700 font-medium mb-2">
            <FaMapMarkerAlt className="inline mr-2" />
            Location *
          </label>
          <input
            type="text"
            name="location"
            value={formData.location}
            onChange={handleChange}
            placeholder="e.g., Near Hanuman Temple, Ward 3"
            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            required
          />
        </div>

        {/* Photo Upload */}
        <div className="mb-8">
          <label className="block text-gray-700 font-medium mb-2">
            <FaCamera className="inline mr-2" />
            Upload Photos (Optional, Max 3)
          </label>
          
          <div className="grid grid-cols-3 gap-4 mb-4">
            {formData.photos.map((photo, index) => (
              <div key={index} className="relative">
                <img
                  src={photo.preview}
                  alt={`Upload ${index + 1}`}
                  className="w-full h-40 object-cover rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => removePhoto(index)}
                  className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-8 h-8 flex items-center justify-center hover:bg-red-600"
                >
                  ×
                </button>
              </div>
            ))}
            
            {formData.photos.length < 3 && (
              <label className="border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-blue-500 transition h-40">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <FaCamera className="text-3xl text-gray-400 mb-2" />
                <span className="text-gray-600">Add Photo</span>
                <span className="text-sm text-gray-500">PNG, JPG (max 5MB)</span>
              </label>
            )}
          </div>
        </div>

        {/* Privacy Notice */}
        <div className="mb-6 p-4 bg-blue-50 rounded-lg">
          <p className="text-blue-800">
            <strong>Privacy Notice:</strong> Your identity will remain anonymous to other villagers. 
            Only Sarpanch will know who submitted the complaint for follow-up purposes.
          </p>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white py-4 rounded-lg font-semibold text-lg hover:opacity-90 transition flex items-center justify-center space-x-2 disabled:opacity-50"
        >
          {loading ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span>Submitting...</span>
            </>
          ) : (
            <>
              <FaPaperPlane />
              <span>Submit Complaint Anonymously</span>
            </>
          )}
        </button>
      </form>
    </div>
  )
}

export default SubmitComplaint