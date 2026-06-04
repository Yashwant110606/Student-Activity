import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ActivityList = ({ user }) => {
  const [activities, setActivities] = useState([]);
  const [pendingActivities, setPendingActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchActivities();
    if (user.role === 'faculty' || user.role === 'admin') {
      fetchPendingActivities();
    }
  }, [user.role]);

  const fetchActivities = async () => {
    try {
      const response = await axios.get(`${API}/activities`);
      setActivities(response.data);
    } catch (error) {
      toast.error('Failed to load activities');
    } finally {
      setLoading(false);
    }
  };

  const fetchPendingActivities = async () => {
    try {
      const response = await axios.get(`${API}/activities/pending`);
      setPendingActivities(response.data);
    } catch (error) {
      toast.error('Failed to load pending activities');
    }
  };

  const handleActivityAction = async (activityId, status, feedbackText = '') => {
    setActionLoading(true);
    try {
      await axios.put(`${API}/activities/${activityId}`, {
        status,
        faculty_feedback: feedbackText
      });
      
      toast.success(`Activity ${status} successfully!`);
      setSelectedActivity(null);
      setFeedback('');
      fetchActivities();
      fetchPendingActivities();
    } catch (error) {
      toast.error(error.response?.data?.detail || `Failed to ${status} activity`);
    } finally {
      setActionLoading(false);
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

  const getActivityIcon = (type) => {
    const icons = {
      academic: '📚',
      extracurricular: '🎭',
      research: '🔬',
      volunteer: '🤝',
      internship: '💼',
      project: '🛠️'
    };
    return icons[type] || '📋';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const filteredActivities = activities.filter(activity => {
    if (activeTab === 'all') return true;
    if (activeTab === 'pending') return activity.status === 'pending';
    if (activeTab === 'approved') return activity.status === 'approved';
    if (activeTab === 'rejected') return activity.status === 'rejected';
    return true;
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {user.role === 'student' ? 'My Activities' : 'Student Activities'}
          </h1>
          <p className="text-gray-600">
            {user.role === 'student' 
              ? 'Track your submitted activities and their status'
              : 'Review and approve student activity submissions'
            }
          </p>
        </div>
        
        {user.role === 'student' && (
          <a
            href="/activities/new"
            className="btn-primary"
          >
            ➕ Submit New Activity
          </a>
        )}
      </div>

      {/* Tabs */}
      <div className="mb-6">
        <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg inline-flex">
          {['all', 'pending', 'approved', 'rejected'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-lg font-medium text-sm transition-all duration-200 ${
                activeTab === tab
                  ? 'bg-white text-indigo-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
              {tab === 'pending' && pendingActivities.length > 0 && (
                <span className="ml-2 bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                  {pendingActivities.length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Activities Grid */}
      {filteredActivities.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredActivities.map((activity) => (
            <div key={activity.id} className="card hover:scale-105 transition-transform duration-200">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-lg flex items-center justify-center">
                    <span className="text-white">{getActivityIcon(activity.activity_type)}</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900">{activity.title}</h3>
                    <p className="text-sm text-gray-600 capitalize">{activity.activity_type}</p>
                  </div>
                </div>
                <span className={getStatusBadge(activity.status)}>
                  {activity.status}
                </span>
              </div>

              <p className="text-gray-700 mb-4 line-clamp-3">
                {activity.description}
              </p>

              <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                <div>
                  <span className="text-gray-500">Submitted:</span>
                  <p className="font-medium">{formatDate(activity.submission_date)}</p>
                </div>
                {activity.event_date && (
                  <div>
                    <span className="text-gray-500">Event Date:</span>
                    <p className="font-medium">{formatDate(activity.event_date)}</p>
                  </div>
                )}
                <div>
                  <span className="text-gray-500">Hours:</span>
                  <p className="font-medium">{activity.hours}</p>
                </div>
                <div>
                  <span className="text-gray-500">Points:</span>
                  <p className="font-medium">{activity.points}</p>
                </div>
              </div>

              {user.role !== 'student' && (
                <div className="mb-4">
                  <span className="text-gray-500 text-sm">Student:</span>
                  <p className="font-medium">{activity.student_name}</p>
                </div>
              )}

              {activity.faculty_feedback && (
                <div className="bg-gray-50 p-3 rounded-lg mb-4">
                  <span className="text-gray-500 text-sm">Faculty Feedback:</span>
                  <p className="text-gray-700 mt-1">{activity.faculty_feedback}</p>
                  {activity.approved_by && (
                    <p className="text-xs text-gray-500 mt-2">
                      by {activity.approved_by} on {formatDate(activity.approved_at)}
                    </p>
                  )}
                </div>
              )}

              {(user.role === 'faculty' || user.role === 'admin') && activity.status === 'pending' && (
                <div className="flex gap-2 pt-4 border-t border-gray-200">
                  <button
                    onClick={() => setSelectedActivity(activity)}
                    className="btn-secondary flex-1"
                  >
                    📝 Review
                  </button>
                  <button
                    onClick={() => handleActivityAction(activity.id, 'approved')}
                    className="btn-success"
                    disabled={actionLoading}
                  >
                    ✅ Approve
                  </button>
                  <button
                    onClick={() => handleActivityAction(activity.id, 'rejected', 'Activity rejected without feedback')}
                    className="btn-danger"
                    disabled={actionLoading}
                  >
                    ❌ Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No activities found</h3>
          <p className="text-gray-600 mb-4">
            {activeTab === 'all' 
              ? 'No activities have been submitted yet.'
              : `No ${activeTab} activities found.`
            }
          </p>
          {user.role === 'student' && (
            <a href="/activities/new" className="btn-primary">
              Submit Your First Activity
            </a>
          )}
        </div>
      )}

      {/* Review Modal */}
      {selectedActivity && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-screen overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-4">
                <h2 className="text-xl font-bold text-gray-900">Review Activity</h2>
                <button
                  onClick={() => setSelectedActivity(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="space-y-4 mb-6">
                <div>
                  <h3 className="font-semibold text-gray-900">{selectedActivity.title}</h3>
                  <p className="text-sm text-gray-600 capitalize">{selectedActivity.activity_type}</p>
                  <p className="text-sm text-gray-600">by {selectedActivity.student_name}</p>
                </div>
                
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Description</h4>
                  <p className="text-gray-700">{selectedActivity.description}</p>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Hours:</span>
                    <p className="font-medium">{selectedActivity.hours}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Points:</span>
                    <p className="font-medium">{selectedActivity.points}</p>
                  </div>
                </div>
              </div>

              <div className="mb-6">
                <label className="form-label">Feedback (Optional)</label>
                <textarea
                  className="form-input form-textarea"
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Provide feedback to the student..."
                  rows={4}
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => handleActivityAction(selectedActivity.id, 'approved', feedback)}
                  className="btn-success flex-1"
                  disabled={actionLoading}
                >
                  {actionLoading ? 'Processing...' : '✅ Approve'}
                </button>
                <button
                  onClick={() => handleActivityAction(selectedActivity.id, 'rejected', feedback || 'Activity rejected')}
                  className="btn-danger flex-1"
                  disabled={actionLoading}
                >
                  {actionLoading ? 'Processing...' : '❌ Reject'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ActivityList;