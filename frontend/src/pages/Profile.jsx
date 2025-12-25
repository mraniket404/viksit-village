import { useState, useEffect } from 'react';
import { 
  FaUser, 
  FaMapMarkerAlt, 
  FaPhone, 
  FaCalendarAlt, 
  FaTrophy,
  FaStar,
  FaVoteYea,
  FaHistory,
  FaEdit,
  FaShieldAlt
} from 'react-icons/fa';
import { toast } from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';
import { authAPI } from '../services/api';

const Profile = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [userData, setUserData] = useState(null);
  const [votingHistory, setVotingHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      fetchProfileData();
    }
  }, [user]);

  const fetchProfileData = async () => {
    try {
      setLoading(true);
      
      // Fetch user profile
      const profileRes = await authAPI.getProfile();
      
      if (!profileRes || !profileRes.user) {
        throw new Error('Profile data not found');
      }
      
      setUserData(profileRes.user);
      
      // Note: Voting history API might need to be adjusted based on your backend
      // For now, we'll set empty array
      setVotingHistory([]);
      
    } catch (error) {
      console.error('Error fetching profile data:', error);
      toast.error('Failed to load profile data');
      
      // Use auth context data as fallback
      if (user) {
        setUserData({
          ...user,
          name: user.name || 'Village Resident',
          phone: user.phone || '',
          role: user.role || 'villager',
          communityPoints: user.communityPoints || 0,
          totalVotes: user.totalVotes || 0,
          votingAccuracy: user.votingAccuracy || 0,
          ward: user.ward || '',
          address: user.address || '',
          createdAt: user.createdAt || new Date().toISOString(),
          badges: user.badges || []
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: '📊' },
    { id: 'voting', label: 'Voting History', icon: '🗳️' },
    { id: 'privacy', label: 'Privacy', icon: '🔒' }
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!userData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-4xl mb-4">⚠️</div>
          <h3 className="text-xl font-semibold text-gray-800 mb-2">Profile Not Found</h3>
          <p className="text-gray-600">Unable to load profile data</p>
          <button
            onClick={fetchProfileData}
            className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const calculateVotingAccuracy = () => {
    if (!votingHistory.length) return 0;
    const matchedVotes = votingHistory.filter(vote => vote.matchWithMajority).length;
    return Math.round((matchedVotes / votingHistory.length) * 100);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Profile Header */}
      <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl p-8 text-white">
        <div className="flex flex-col md:flex-row items-center md:items-start space-y-6 md:space-y-0 md:space-x-8">
          {/* Avatar */}
          <div className="flex-shrink-0">
            <div className="w-32 h-32 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center text-6xl">
              {userData.name?.charAt(0)?.toUpperCase() || '👤'}
            </div>
          </div>
          
          {/* Profile Info */}
          <div className="flex-1 text-center md:text-left">
            <h1 className="text-3xl font-bold mb-2">{userData.name || 'Village Resident'}</h1>
            <div className="flex flex-wrap justify-center md:justify-start gap-3 mb-4">
              <span className="px-3 py-1 bg-white/20 rounded-full capitalize">
                {userData.role || 'Resident'}
              </span>
              <span className="px-3 py-1 bg-white/20 rounded-full">
                {userData.village?.name || 'Village'}
              </span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center space-x-3">
                <FaPhone className="text-blue-200" />
                <span>{userData.phone ? `+91 ${userData.phone}` : 'Phone not provided'}</span>
              </div>
              <div className="flex items-center space-x-3">
                <FaMapMarkerAlt className="text-blue-200" />
                <span>{userData.address || 'Address not provided'}</span>
              </div>
              <div className="flex items-center space-x-3">
                <FaCalendarAlt className="text-blue-200" />
                <span>Joined {formatDate(userData.createdAt)}</span>
              </div>
              <div className="flex items-center space-x-3">
                <FaShieldAlt className="text-blue-200" />
                <span>Voting Anonymously</span>
              </div>
            </div>
          </div>
          
          {/* Edit Button */}
          <button 
            onClick={() => {/* Add edit functionality */}}
            className="px-6 py-3 bg-white text-blue-600 rounded-lg font-semibold hover:bg-blue-50 transition flex items-center space-x-2"
          >
            <FaEdit />
            <span>Edit Profile</span>
          </button>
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
                      <p className="text-gray-600 text-sm">Total Votes</p>
                      <p className="text-3xl font-bold mt-2">{userData.totalVotes || 0}</p>
                    </div>
                    <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                      <FaVoteYea className="text-blue-600 text-2xl" />
                    </div>
                  </div>
                </div>
                
                <div className="bg-white border border-gray-200 rounded-xl p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-600 text-sm">Community Points</p>
                      <p className="text-3xl font-bold mt-2">{userData.communityPoints || 0}</p>
                    </div>
                    <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                      <FaStar className="text-green-600 text-2xl" />
                    </div>
                  </div>
                </div>
                
                <div className="bg-white border border-gray-200 rounded-xl p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-600 text-sm">Voting Accuracy</p>
                      <p className="text-3xl font-bold mt-2">{userData.votingAccuracy || 0}%</p>
                    </div>
                    <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                      <span className="text-purple-600 text-2xl font-bold">🎯</span>
                    </div>
                  </div>
                </div>
                
                <div className="bg-white border border-gray-200 rounded-xl p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-600 text-sm">Ward</p>
                      <p className="text-3xl font-bold mt-2">{userData.ward || 'N/A'}</p>
                    </div>
                    <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                      <FaTrophy className="text-yellow-600 text-2xl" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Badges Section */}
              <div className="bg-white border border-gray-200 rounded-xl p-6">
                <h3 className="text-xl font-bold text-gray-800 mb-6">Badges Earned</h3>
                <div className="flex flex-wrap gap-3">
                  {userData.badges && userData.badges.length > 0 ? (
                    userData.badges.map((badge, index) => (
                      <span
                        key={index}
                        className="px-4 py-2 bg-gradient-to-r from-blue-100 to-purple-100 text-blue-600 rounded-lg font-medium"
                      >
                        {badge.name || badge}
                      </span>
                    ))
                  ) : (
                    <div className="text-center w-full py-4">
                      <div className="text-4xl mb-2">🏆</div>
                      <p className="text-gray-600">No badges earned yet. Start voting to earn badges!</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'voting' && (
            <div className="space-y-6">
              <h3 className="text-xl font-bold text-gray-800">Your Voting History</h3>
              
              {votingHistory.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="py-3 px-4 text-left text-gray-600 font-semibold">Work</th>
                        <th className="py-3 px-4 text-left text-gray-600 font-semibold">Your Vote</th>
                        <th className="py-3 px-4 text-left text-gray-600 font-semibold">Result</th>
                        <th className="py-3 px-4 text-left text-gray-600 font-semibold">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {votingHistory.map((vote, index) => (
                        <tr key={index} className="border-b hover:bg-gray-50">
                          <td className="py-4 px-4">
                            <div className="font-medium text-gray-800">{vote.work?.title || 'Unknown Work'}</div>
                          </td>
                          <td className="py-4 px-4">
                            <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                              vote.voteType === 'approve' 
                                ? 'bg-green-100 text-green-600' 
                                : 'bg-red-100 text-red-600'
                            }`}>
                              {vote.voteType || 'Unknown'}
                            </span>
                          </td>
                          <td className="py-4 px-4">
                            <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                              vote.work?.status === 'community_approved' 
                                ? 'bg-green-100 text-green-600' 
                                : 'bg-red-100 text-red-600'
                            }`}>
                              {vote.work?.status === 'community_approved' ? 'Approved' : 'Rejected'}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-gray-600">
                            {formatDate(vote.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="text-4xl mb-4">🗳️</div>
                  <h4 className="text-lg font-semibold text-gray-800 mb-2">No Voting History</h4>
                  <p className="text-gray-600">You haven't voted on any work yet. Visit Active Votings to start participating!</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'privacy' && (
            <div className="space-y-6">
              <h3 className="text-xl font-bold text-gray-800">Privacy Settings</h3>
              
              <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6">
                <h4 className="text-lg font-semibold text-yellow-800 mb-2">Your Privacy is Protected</h4>
                <p className="text-yellow-700">
                  In the Gram Samadhan system, all your votes are completely anonymous. 
                  No one can see how you voted, not even the Sarpanch or system administrators.
                </p>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <h5 className="font-semibold text-gray-800">Phone Number Visibility</h5>
                    <p className="text-gray-600 text-sm">Your phone number is only visible to system administrators</p>
                  </div>
                  <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-sm">Protected</span>
                </div>
                
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <h5 className="font-semibold text-gray-800">Voting History</h5>
                    <p className="text-gray-600 text-sm">Only you can see your complete voting history</p>
                  </div>
                  <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-sm">Private</span>
                </div>
                
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <h5 className="font-semibold text-gray-800">Complaint Submissions</h5>
                    <p className="text-gray-600 text-sm">Complaints are anonymous to other villagers</p>
                  </div>
                  <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-sm">Anonymous</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;