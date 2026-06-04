import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Leaderboard = ({ user }) => {
  const [leaderboard, setLeaderboard] = useState([]);
  const [filterDept, setFilterDept] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard();
  }, [filterDept]);

  const fetchLeaderboard = async () => {
    setLoading(true);
    try {
      const url = filterDept && user.department
        ? `${API}/leaderboard?department=${encodeURIComponent(user.department)}`
        : `${API}/leaderboard`;
      const response = await axios.get(url);
      setLeaderboard(response.data);
    } catch (error) {
      toast.error('Failed to load leaderboard');
    } finally {
      setLoading(false);
    }
  };

  const getRankMedal = (rank) => {
    switch (rank) {
      case 1:
        return <span className="text-3xl" title="Gold Medal">🥇</span>;
      case 2:
        return <span className="text-3xl" title="Silver Medal">🥈</span>;
      case 3:
        return <span className="text-3xl" title="Bronze Medal">🥉</span>;
      default:
        return <span className="font-semibold text-gray-500 text-sm">#{rank}</span>;
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Header section with micro-interactions */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-8"
      >
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-r from-yellow-400 to-amber-500 shadow-lg shadow-amber-300/30 mb-4 animate-bounce">
          <span className="text-3xl text-white">🏆</span>
        </div>
        <h1 className="text-4xl font-extrabold text-gray-900 mb-2 tracking-tight bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
          Honor Roll & Leaderboard
        </h1>
        <p className="text-gray-600 max-w-md mx-auto">
          Recognizing the top-performing students based on approved co-curricular achievement points.
        </p>
      </motion.div>

      {/* Leaderboard Controls (Tabs) */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="flex justify-center mb-8"
      >
        <div className="bg-gray-100 p-1.5 rounded-xl flex space-x-2 border border-gray-200/50 shadow-sm">
          <button
            onClick={() => setFilterDept(false)}
            className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
              !filterDept
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
            }`}
          >
            🌎 Global Ranks
          </button>
          
          {user.department && (
            <button
              onClick={() => setFilterDept(true)}
              className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
                filterDept
                  ? 'bg-white text-indigo-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              🎓 {user.department} Dept
            </button>
          )}
        </div>
      </motion.div>

      {/* Main Board */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.2 }}
        className="bg-white/80 backdrop-blur-md rounded-2xl border border-gray-200/80 shadow-xl overflow-hidden"
      >
        {loading ? (
          <div className="py-24 flex items-center justify-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
          </div>
        ) : leaderboard.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gradient-to-r from-gray-50 to-white text-gray-500 font-semibold text-xs uppercase border-b border-gray-100">
                  <th className="px-6 py-4 text-center">Rank</th>
                  <th className="px-6 py-4">Student</th>
                  <th className="px-6 py-4">Department</th>
                  <th className="px-6 py-4 text-center">Activities</th>
                  <th className="px-6 py-4 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {leaderboard.map((entry, index) => (
                  <motion.tr 
                    key={entry.student_id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className={`hover:bg-gradient-to-r hover:from-indigo-50/30 hover:to-purple-50/20 transition-all duration-150 ${
                      entry.student_id === user.id ? 'bg-indigo-50/40 font-medium' : ''
                    }`}
                  >
                    <td className="px-6 py-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center w-10 h-10 mx-auto">
                        {getRankMedal(entry.rank)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center space-x-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold bg-gradient-to-r ${
                          index === 0 ? 'from-yellow-400 to-amber-500 shadow-md' :
                          index === 1 ? 'from-gray-300 to-gray-400' :
                          index === 2 ? 'from-amber-600 to-amber-700' :
                          'from-indigo-400 to-purple-500'
                        }`}>
                          {entry.student_name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="text-gray-900 font-semibold flex items-center">
                            {entry.student_name}
                            {entry.student_id === user.id && (
                              <span className="ml-2 text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-bold">
                                You
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {entry.student_department || 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-center whitespace-nowrap text-sm font-semibold text-gray-900">
                      {entry.activity_count}
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-bold bg-gradient-to-r from-indigo-50 to-purple-50 text-indigo-700 border border-indigo-100/50">
                        ✨ {entry.total_points} pts
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-20 text-gray-500">
            <span className="text-5xl block mb-4">🏆</span>
            <h3 className="text-lg font-bold text-gray-900 mb-1">No activity points yet</h3>
            <p className="text-sm text-gray-500">Points will appear once student activities are reviewed and approved.</p>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default Leaderboard;
