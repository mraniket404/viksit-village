import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  FaPlusCircle, 
  FaVoteYea, 
  FaChartBar, 
  FaStar, 
  FaUsers,
  FaExclamationCircle
} from 'react-icons/fa';
import { useAuth } from '../contexts/AuthContext';
import ComplaintCard from '../components/ComplaintCard';
import VotingCard from '../components/VotingCard';
import StatsCard from '../components/StatsCard';
import { complaintAPI, votingAPI, villageAPI } from '../services/api';

const Home = () => {
  const { user, village, isAuthenticated } = useAuth();
  const [recentComplaints, setRecentComplaints] = useState([]);
  const [activeVotings, setActiveVotings] = useState([]);
  const [villageStats, setVillageStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isAuthenticated()) {
      fetchHomeData();
    }
  }, [isAuthenticated, user]);

  const fetchHomeData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch complaints
      const complaintsRes = await complaintAPI.getComplaints({ 
        limit: 5, 
        page: 1 
      });
      setRecentComplaints(complaintsRes.data || []);

      // Fetch active votings
      const votingsRes = await votingAPI.getActiveVotings();
      setActiveVotings(votingsRes.data || []);

      // Fetch village stats
      const statsRes = await villageAPI.getVillageStats();
      setVillageStats(statsRes.data);

    } catch (error) {
      console.error('Error fetching home data:', error);
      setError('Failed to load data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading village data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-4xl mb-4">⚠️</div>
          <h3 className="text-xl font-semibold text-gray-800 mb-2">Error Loading Data</h3>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={fetchHomeData}
            className="inline-block bg-blue-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!isAuthenticated()) {
    return (
      <div className="max-w-4xl mx-auto text-center py-12">
        <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl p-8 text-white mb-8">
          <h1 className="text-4xl font-bold mb-4">Welcome to Gram Samadhan</h1>
          <p className="text-xl mb-8">Community Powered Village Development Platform</p>
          <Link
            to="/login"
            className="inline-block bg-white text-blue-600 px-8 py-3 rounded-lg font-semibold text-lg hover:bg-blue-50 transition"
          >
            Login to Continue
          </Link>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <div className="text-4xl mb-4 text-blue-600">🏛️</div>
            <h3 className="text-xl font-bold mb-2">Report Issues</h3>
            <p className="text-gray-600">Submit complaints about village problems</p>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <div className="text-4xl mb-4 text-green-600">🗳️</div>
            <h3 className="text-xl font-bold mb-2">Community Voting</h3>
            <p className="text-gray-600">Vote on completed works anonymously</p>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <div className="text-4xl mb-4 text-purple-600">📊</div>
            <h3 className="text-xl font-bold mb-2">Track Progress</h3>
            <p className="text-gray-600">Monitor village development in real-time</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Hero Section with Real Data */}
      <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl p-8 text-white">
        <div className="flex flex-col lg:flex-row items-center justify-between">
          <div className="lg:w-1/2">
            <h1 className="text-4xl lg:text-5xl font-bold mb-4">
              Welcome to {village?.name || 'Your Village'}
            </h1>
            <p className="text-xl mb-8 text-blue-100">
              {village?.code ? `Village Code: ${village.code}` : 'Community Powered Development'}
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link
                to="/submit-complaint"
                className="bg-white text-blue-600 px-8 py-3 rounded-lg font-semibold text-lg hover:bg-blue-50 transition flex items-center justify-center space-x-2"
              >
                <FaPlusCircle />
                <span>Submit Complaint</span>
              </Link>
              <Link
                to="/active-votings"
                className="bg-transparent border-2 border-white text-white px-8 py-3 rounded-lg font-semibold text-lg hover:bg-white/10 transition flex items-center justify-center space-x-2"
              >
                <FaVoteYea />
                <span>Vote Now</span>
              </Link>
            </div>
          </div>
          
          {/* Village Stats */}
          <div className="lg:w-1/2 mt-8 lg:mt-0">
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6">
              <h3 className="text-2xl font-bold mb-4">
                {village?.name || 'Village'} Stats
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-4 bg-white/10 rounded-lg">
                  <div className="text-3xl font-bold">
                    {villageStats?.village?.rating || '4.2'}
                  </div>
                  <div className="flex justify-center mt-2">
                    {[...Array(5)].map((_, i) => (
                      <FaStar key={i} className={
                        i < Math.floor(villageStats?.village?.rating || 4.2) 
                          ? "text-yellow-400" 
                          : "text-gray-400"
                      } />
                    ))}
                  </div>
                  <div className="text-sm mt-2">Village Rating</div>
                </div>
                
                <div className="text-center p-4 bg-white/10 rounded-lg">
                  <div className="text-3xl font-bold">
                    #{villageStats?.village?.leaderboard?.rank || '3'}
                  </div>
                  <div className="text-green-300 text-sm mt-2">
                    Leaderboard Rank
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatsCard
          title="Total Residents"
          value={villageStats?.stats?.totalResidents || 0}
          icon={<FaUsers className="text-2xl" />}
          color="blue"
        />
        
        <StatsCard
          title="Active Complaints"
          value={villageStats?.stats?.activeComplaints || 0}
          icon={<FaExclamationCircle className="text-2xl" />}
          color="red"
        />
        
        <StatsCard
          title="Completed Works"
          value={villageStats?.stats?.completedWorks || 0}
          icon={<FaChartBar className="text-2xl" />}
          color="green"
        />
        
        <StatsCard
          title="Active Votings"
          value={villageStats?.stats?.pendingVotings || 0}
          icon={<FaVoteYea className="text-2xl" />}
          color="purple"
        />
      </div>

      {/* Recent Complaints */}
      <section>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Recent Complaints</h2>
          <Link to="/submit-complaint" className="text-blue-600 hover:text-blue-700 font-medium">
            Report Issue →
          </Link>
        </div>
        
        {recentComplaints.length > 0 ? (
          <div className="space-y-4">
            {recentComplaints.map(complaint => (
              <ComplaintCard key={complaint._id || complaint.id} complaint={complaint} />
            ))}
          </div>
        ) : (
          <div className="bg-gray-50 rounded-xl p-8 text-center">
            <div className="text-4xl mb-4">📝</div>
            <h3 className="text-xl font-semibold text-gray-800 mb-2">No Complaints Yet</h3>
            <p className="text-gray-600 mb-4">Be the first to report an issue in your village</p>
            <Link
              to="/submit-complaint"
              className="inline-block bg-blue-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-blue-700"
            >
              Submit First Complaint
            </Link>
          </div>
        )}
      </section>

      {/* Active Votings */}
      <section>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Active Community Votings</h2>
          <Link to="/active-votings" className="text-blue-600 hover:text-blue-700 font-medium">
            View All →
          </Link>
        </div>
        
        {activeVotings.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {activeVotings.map(voting => (
              <VotingCard key={voting._id || voting.id} voting={voting} />
            ))}
          </div>
        ) : (
          <div className="bg-gray-50 rounded-xl p-8 text-center">
            <div className="text-4xl mb-4">🗳️</div>
            <h3 className="text-xl font-semibold text-gray-800 mb-2">No Active Votings</h3>
            <p className="text-gray-600">Check back later for new community votings</p>
          </div>
        )}
      </section>
    </div>
  );
};

export default Home;