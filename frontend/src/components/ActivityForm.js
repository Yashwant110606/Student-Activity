import React, { useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ActivityForm = ({ user }) => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    activity_type: 'academic',
    hours: 0,
    points: 0,
    event_date: ''
  });
  const [loading, setLoading] = useState(false);

  const activityTypes = [
    { value: 'academic', label: 'Academic', icon: '📚' },
    { value: 'extracurricular', label: 'Extracurricular', icon: '🎭' },
    { value: 'research', label: 'Research', icon: '🔬' },
    { value: 'volunteer', label: 'Volunteer Work', icon: '🤝' },
    { value: 'internship', label: 'Internship', icon: '💼' },
    { value: 'project', label: 'Project', icon: '🛠️' }
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'hours' || name === 'points' ? parseInt(value) || 0 : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const submitData = { ...formData };
      
      // Only include event_date if it's not empty
      if (submitData.event_date && submitData.event_date.trim() !== '') {
        submitData.event_date = new Date(submitData.event_date).toISOString();
      } else {
        delete submitData.event_date;
      }

      console.log('Submitting activity data:', submitData);
      await axios.post(`${API}/activities`, submitData);
      toast.success('Activity submitted successfully!');
      navigate('/activities');
    } catch (error) {
      console.error('Activity submission error:', error.response?.data);
      toast.error(error.response?.data?.detail || 'Failed to submit activity');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Submit New Activity</h1>
        <p className="text-gray-600">Add a new activity to your academic portfolio</p>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="form-label">Activity Title *</label>
              <input
                type="text"
                name="title"
                className="form-input"
                value={formData.title}
                onChange={handleChange}
                required
                placeholder="Enter activity title"
              />
            </div>

            <div className="md:col-span-2">
              <label className="form-label">Description *</label>
              <textarea
                name="description"
                className="form-input form-textarea"
                value={formData.description}
                onChange={handleChange}
                required
                placeholder="Describe your activity, what you did, what you learned, and the impact it had..."
                rows={5}
              />
            </div>

            <div>
              <label className="form-label">Activity Type *</label>
              <select
                name="activity_type"
                className="form-select"
                value={formData.activity_type}
                onChange={handleChange}
                required
              >
                {activityTypes.map(type => (
                  <option key={type.value} value={type.value}>
                    {type.icon} {type.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="form-label">Event Date</label>
              <input
                type="date"
                name="event_date"
                className="form-input"
                value={formData.event_date}
                onChange={handleChange}
              />
            </div>

            <div>
              <label className="form-label">Hours Spent</label>
              <input
                type="number"
                name="hours"
                className="form-input"
                value={formData.hours}
                onChange={handleChange}
                min="0"
                placeholder="0"
              />
              <p className="text-sm text-gray-500 mt-1">Approximate hours spent on this activity</p>
            </div>

            <div>
              <label className="form-label">Expected Points</label>
              <input
                type="number"
                name="points"
                className="form-input"
                value={formData.points}
                onChange={handleChange}
                min="0"
                placeholder="0"
              />
              <p className="text-sm text-gray-500 mt-1">Points you expect to earn (subject to faculty approval)</p>
            </div>
          </div>

          {/* Activity Type Guidelines */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-lg border border-blue-200">
            <h3 className="font-semibold text-gray-900 mb-3">📋 Activity Guidelines</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <h4 className="font-medium text-gray-800 mb-2">📚 Academic</h4>
                <p className="text-gray-600">Course projects, presentations, competitions, academic conferences</p>
              </div>
              <div>
                <h4 className="font-medium text-gray-800 mb-2">🎭 Extracurricular</h4>
                <p className="text-gray-600">Sports, cultural events, clubs, student organizations</p>
              </div>
              <div>
                <h4 className="font-medium text-gray-800 mb-2">🔬 Research</h4>
                <p className="text-gray-600">Research projects, publications, lab work, thesis</p>
              </div>
              <div>
                <h4 className="font-medium text-gray-800 mb-2">🤝 Volunteer</h4>
                <p className="text-gray-600">Community service, NGO work, social initiatives</p>
              </div>
            </div>
          </div>

          <div className="flex justify-between items-center pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={() => navigate('/activities')}
              className="btn-secondary"
            >
              Cancel
            </button>
            
            <button
              type="submit"
              className="btn-primary"
              disabled={loading}
            >
              {loading ? (
                <div className="flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Submitting...
                </div>
              ) : (
                'Submit Activity'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ActivityForm;