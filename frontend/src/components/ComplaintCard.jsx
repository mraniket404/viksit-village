import { useState } from 'react';
import { FaUser, FaClock, FaThumbsUp, FaComment, FaMapMarkerAlt } from 'react-icons/fa';
import { complaintAPI } from '../services/api';
import { toast } from 'react-hot-toast';

const ComplaintCard = ({ complaint }) => {
  const [supportCount, setSupportCount] = useState(complaint.supportCount || 0);
  const [hasSupported, setHasSupported] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSupport = async () => {
    if (hasSupported || loading) return;
    
    try {
      setLoading(true);
      await complaintAPI.support(complaint._id);
      
      setSupportCount(prev => prev + 1);
      setHasSupported(true);
      toast.success('Complaint supported!');
    } catch (error) {
      toast.error(error.message || 'Failed to support complaint');
    } finally {
      setLoading(false);
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'urgent': return 'bg-red-100 text-red-600';
      case 'high': return 'bg-orange-100 text-orange-600';
      case 'medium': return 'bg-yellow-100 text-yellow-600';
      default: return 'bg-blue-100 text-blue-600';
    }
  };

  const getCategoryIcon = (category) => {
    const icons = {
      infrastructure: '🛣️',
      water: '💧',
      electricity: '⚡',
      cleanliness: '🧹',
      education: '📚',
      health: '🏥',
      other: '📋'
    };
    return icons[category] || '📋';
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-IN');
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow">
      <div className="flex justify-between items-start mb-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xl">{getCategoryIcon(complaint.category)}</span>
            <h3 className="text-xl font-bold text-gray-800">{complaint.title}</h3>
          </div>
          
          <div className="flex items-center space-x-2 mt-2">
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${getPriorityColor(complaint.priority)}`}>
              {complaint.priority}
            </span>
            <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-sm">
              {complaint.category}
            </span>
            {complaint.status && (
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                complaint.status === 'completed' ? 'bg-green-100 text-green-600' :
                complaint.status === 'in_progress' ? 'bg-blue-100 text-blue-600' :
                'bg-yellow-100 text-yellow-600'
              }`}>
                {complaint.status}
              </span>
            )}
          </div>
        </div>
        
        <div className="flex items-center space-x-1 text-gray-500">
          <FaClock />
          <span className="text-sm">{formatDate(complaint.createdAt)}</span>
        </div>
      </div>
      
      <p className="text-gray-600 mb-4">{complaint.description}</p>
      
      {/* Location */}
      {complaint.location && (
        <div className="flex items-start space-x-2 text-gray-600 mb-4">
          <FaMapMarkerAlt className="mt-1 flex-shrink-0" />
          <span className="text-sm">{complaint.location}</span>
        </div>
      )}
      
      {/* Photos Preview */}
      {complaint.photos && complaint.photos.length > 0 && (
        <div className="grid grid-cols-3 gap-2 mb-4">
          {complaint.photos.slice(0, 3).map((photo, index) => (
            <div key={index} className="h-24 rounded-lg bg-gray-200 overflow-hidden">
              <img 
                src={photo.url || photo} 
                alt={`Complaint ${index + 1}`} 
                className="w-full h-full object-cover"
              />
            </div>
          ))}
        </div>
      )}
      
      {/* Stats and Actions */}
      <div className="flex justify-between items-center pt-4 border-t">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-1 text-gray-600">
            <FaUser className="text-gray-400" />
            <span className="text-sm">
              {complaint.user?.name || 'Anonymous'}
              {complaint.user?.ward ? ` (${complaint.user.ward})` : ''}
            </span>
          </div>
          
          <button
            onClick={handleSupport}
            disabled={hasSupported || loading}
            className={`flex items-center space-x-1 ${
              hasSupported ? 'text-green-600' : 'text-gray-600 hover:text-green-600'
            }`}
          >
            <FaThumbsUp />
            <span className="text-sm">{supportCount} supports</span>
          </button>
          
          {complaint.commentsCount > 0 && (
            <div className="flex items-center space-x-1 text-gray-600">
              <FaComment className="text-blue-500" />
              <span className="text-sm">{complaint.commentsCount} comments</span>
            </div>
          )}
        </div>
        
        <button
          onClick={handleSupport}
          disabled={hasSupported || loading}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            hasSupported
              ? 'bg-green-100 text-green-600 cursor-default'
              : 'bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:opacity-90'
          }`}
        >
          {loading ? 'Supporting...' : hasSupported ? '✓ Supported' : 'Support This Issue'}
        </button>
      </div>
    </div>
  );
};

export default ComplaintCard;