import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { 
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer,
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  BarChart, Bar
} from 'recharts';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = ({ user }) => {
  const [stats, setStats] = useState(null);
  const [recentActivities, setRecentActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsResponse, activitiesResponse] = await Promise.all([
        axios.get(`${API}/dashboard/stats`),
        axios.get(`${API}/activities`)
      ]);

      setStats(statsResponse.data);
      setRecentActivities(activitiesResponse.data.slice(0, 5));
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: 'status-badge status-pending',
      approved: 'status-badge status-approved',
      rejected: 'status-badge status-rejected',
      completed: 'status-badge status-completed'
    };
    return badges[status] || 'status-badge';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  const StatCard = ({ title, value, icon, color }) => (
    <motion.div 
      whileHover={{ scale: 1.03, y: -2 }}
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="bg-white/80 backdrop-blur-md p-6 rounded-2xl border border-gray-200/80 shadow-md flex items-center justify-between hover:shadow-lg transition-all duration-200"
    >
      <div>
        <p className="text-xs text-gray-500 font-bold mb-1 uppercase tracking-wider">{title}</p>
        <p className="text-3xl font-extrabold text-gray-900">{value}</p>
      </div>
      <div className={`w-12 h-12 rounded-full flex items-center justify-center bg-gradient-to-r ${color} text-white shadow-sm shadow-indigo-100`}>
        <span className="text-xl">{icon}</span>
      </div>
    </motion.div>
  );

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Welcome back, {user.full_name}!
        </h1>
        <p className="text-gray-600 capitalize">
          {user.role} Dashboard - {user.department && `${user.department} Department`}
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {user.role === 'student' && stats && (
          <>
            <StatCard
              title="Total Activities"
              value={stats.total_activities}
              icon="📚"
              color="from-blue-500 to-indigo-500"
            />
            <StatCard
              title="Approved Activities"
              value={stats.approved_activities}
              icon="✅"
              color="from-green-500 to-teal-500"
            />
            <StatCard
              title="Pending Review"
              value={stats.pending_activities}
              icon="⏳"
              color="from-yellow-500 to-orange-500"
            />
            <StatCard
              title="Total Points"
              value={stats.total_points}
              icon="🏆"
              color="from-purple-500 to-pink-500"
            />
          </>
        )}

        {user.role === 'faculty' && stats && (
          <>
            <StatCard
              title="Total Students"
              value={stats.total_students}
              icon="👥"
              color="from-blue-500 to-indigo-500"
            />
            <StatCard
              title="Pending Approvals"
              value={stats.pending_approvals}
              icon="📋"
              color="from-yellow-500 to-orange-500"
            />
            <StatCard
              title="Approved Today"
              value={stats.approved_today}
              icon="✅"
              color="from-green-500 to-teal-500"
            />
            <StatCard
              title="Your Role"
              value="Faculty"
              icon="👨‍🏫"
              color="from-purple-500 to-pink-500"
            />
          </>
        )}

        {user.role === 'admin' && stats && (
          <>
            <StatCard
              title="Total Users"
              value={stats.total_users}
              icon="👥"
              color="from-blue-500 to-indigo-500"
            />
            <StatCard
              title="Students"
              value={stats.total_students}
              icon="🎓"
              color="from-green-500 to-teal-500"
            />
            <StatCard
              title="Faculty"
              value={stats.total_faculty}
              icon="👨‍🏫"
              color="from-yellow-500 to-orange-500"
            />
            <StatCard
              title="Total Activities"
              value={stats.total_activities}
              icon="📚"
              color="from-purple-500 to-pink-500"
            />
          </>
        )}
      </div>

      {/* Analytics Visualization Section */}
      {stats && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {user.role === 'student' && stats.points_by_category && (
            <>
              {/* Radar Chart */}
              <motion.div 
                initial={{ opacity: 0, x: -15 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-white/80 backdrop-blur-md p-6 rounded-2xl border border-gray-200/80 shadow-md"
              >
                <h3 className="text-base font-bold text-gray-800 mb-4 flex items-center">
                  <span className="mr-2">🕸️</span> Points Distribution by Category
                </h3>
                <div className="h-72 w-full flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="75%" data={stats.points_by_category}>
                      <PolarGrid stroke="#e2e8f0" />
                      <PolarAngleAxis dataKey="subject" tick={{ fill: '#4b5563', fontSize: 11, fontWeight: 500 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#9ca3af', fontSize: 10 }} />
                      <Radar name="Points" dataKey="A" stroke="#4f46e5" fill="#818cf8" fillOpacity={0.6} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>

              {/* Area Chart */}
              <motion.div 
                initial={{ opacity: 0, x: 15 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-white/80 backdrop-blur-md p-6 rounded-2xl border border-gray-200/80 shadow-md"
              >
                <h3 className="text-base font-bold text-gray-800 mb-4 flex items-center">
                  <span className="mr-2">📈</span> Monthly Activity Timeline
                </h3>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={stats.points_by_month} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorPoints" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 10 }} />
                      <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
                      <Tooltip contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', fontSize: 11 }} />
                      <Area type="monotone" dataKey="points" stroke="#4f46e5" strokeWidth={3} fillOpacity={1} fill="url(#colorPoints)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </motion.div>
            </>
          )}

          {user.role === 'faculty' && stats.points_by_category && (
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white/80 backdrop-blur-md p-6 rounded-2xl border border-gray-200/80 shadow-md lg:col-span-2"
            >
              <h3 className="text-base font-bold text-gray-800 mb-4 flex items-center">
                <span className="mr-2">📊</span> Department Student Points Breakdown
              </h3>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.points_by_category} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="category" tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }} />
                    <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', fontSize: 11 }} />
                    <Bar dataKey="points" fill="url(#colorPointsFaculty)" radius={[6, 6, 0, 0]} />
                    <defs>
                      <linearGradient id="colorPointsFaculty" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#059669" stopOpacity={0.9}/>
                      </linearGradient>
                    </defs>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </motion.div>
          )}

          {user.role === 'admin' && stats.dept_stats && (
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white/80 backdrop-blur-md p-6 rounded-2xl border border-gray-200/80 shadow-md lg:col-span-2"
            >
              <h3 className="text-base font-bold text-gray-800 mb-4 flex items-center">
                <span className="mr-2">🏢</span> Department-wise Activity Submissions
              </h3>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.dept_stats} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="department" tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }} />
                    <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', fontSize: 11 }} />
                    <Bar dataKey="count" fill="url(#colorPointsAdmin)" radius={[6, 6, 0, 0]} />
                    <defs>
                      <linearGradient id="colorPointsAdmin" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.9}/>
                      </linearGradient>
                    </defs>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </motion.div>
          )}
        </div>
      )}

      {/* Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="card-header">
            <h2 className="text-xl font-bold text-gray-900">Recent Activities</h2>
          </div>
          
          {recentActivities.length > 0 ? (
            <div className="space-y-4">
              {recentActivities.map((activity) => (
                <div key={activity.id} className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-white rounded-lg border border-gray-100">
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 mb-1">{activity.title}</h3>
                    <p className="text-sm text-gray-600 mb-2">{activity.description.slice(0, 80)}...</p>
                    <div className="flex items-center space-x-2 text-xs text-gray-500">
                      <span>📅 {formatDate(activity.submission_date)}</span>
                      <span>•</span>
                      <span className="capitalize">{activity.activity_type}</span>
                      {user.role !== 'student' && (
                        <>
                          <span>•</span>
                          <span>{activity.student_name}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="ml-4">
                    <span className={getStatusBadge(activity.status)}>
                      {activity.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <svg className="w-12 h-12 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p>No activities yet</p>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="card">
          <div className="card-header">
            <h2 className="text-xl font-bold text-gray-900">Quick Actions</h2>
          </div>
          
          <div className="space-y-3">
            {user.role === 'student' && (
              <>
                <a
                  href="/activities/new"
                  className="flex items-center p-4 bg-gradient-to-r from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100 rounded-lg border border-blue-200 transition-all duration-200 hover:scale-105"
                >
                  <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center mr-4">
                    <span className="text-white">➕</span>
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Submit New Activity</h3>
                    <p className="text-sm text-gray-600">Add a new activity to your portfolio</p>
                  </div>
                </a>
                
                <a
                  href="/activities"
                  className="flex items-center p-4 bg-gradient-to-r from-green-50 to-teal-50 hover:from-green-100 hover:to-teal-100 rounded-lg border border-green-200 transition-all duration-200 hover:scale-105"
                >
                  <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center mr-4">
                    <span className="text-white">📊</span>
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">View All Activities</h3>
                    <p className="text-sm text-gray-600">Track your progress and submissions</p>
                  </div>
                </a>
              </>
            )}

            {(user.role === 'faculty' || user.role === 'admin') && (
              <>
                <a
                  href="/activities"
                  className="flex items-center p-4 bg-gradient-to-r from-yellow-50 to-orange-50 hover:from-yellow-100 hover:to-orange-100 rounded-lg border border-yellow-200 transition-all duration-200 hover:scale-105"
                >
                  <div className="w-10 h-10 bg-yellow-500 rounded-lg flex items-center justify-center mr-4">
                    <span className="text-white">📋</span>
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Review Activities</h3>
                    <p className="text-sm text-gray-600">Approve or provide feedback on submissions</p>
                  </div>
                </a>
                
                <a
                  href="/activities"
                  className="flex items-center p-4 bg-gradient-to-r from-purple-50 to-pink-50 hover:from-purple-100 hover:to-pink-100 rounded-lg border border-purple-200 transition-all duration-200 hover:scale-105"
                >
                  <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center mr-4">
                    <span className="text-white">📈</span>
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Generate Reports</h3>
                    <p className="text-sm text-gray-600">View analytics and performance metrics</p>
                  </div>
                </a>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;