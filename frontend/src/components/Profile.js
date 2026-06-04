import React, { useState } from 'react';
import { toast } from 'sonner';

const Profile = ({ user }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    full_name: user.full_name,
    department: user.department || '',
    student_id: user.student_id || ''
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSave = () => {
    // In a real app, you'd save to backend here
    toast.success('Profile updated successfully!');
    setIsEditing(false);
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'admin': return 'from-red-500 to-pink-500';
      case 'faculty': return 'from-green-500 to-teal-500';
      case 'student': return 'from-blue-500 to-indigo-500';
      default: return 'from-gray-500 to-gray-600';
    }
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case 'admin': return '👑';
      case 'faculty': return '👨‍🏫';
      case 'student': return '🎓';
      default: return '👤';
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Profile</h1>
        <p className="text-gray-600">Manage your account information and preferences</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="card">
          <div className="text-center">
            <div className={`w-24 h-24 bg-gradient-to-r ${getRoleColor(user.role)} rounded-full flex items-center justify-center mx-auto mb-4`}>
              <span className="text-3xl text-white">{getRoleIcon(user.role)}</span>
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-1">{user.full_name}</h2>
            <p className="text-gray-600 capitalize mb-2">{user.role}</p>
            {user.department && (
              <p className="text-sm text-gray-500 mb-4">{user.department} Department</p>
            )}
            <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gradient-to-r ${getRoleColor(user.role)} text-white`}>
              {getRoleIcon(user.role)} {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
            </div>
          </div>
        </div>

        {/* Information */}
        <div className="lg:col-span-2 card">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-gray-900">Personal Information</h3>
            <button
              onClick={() => isEditing ? handleSave() : setIsEditing(true)}
              className={isEditing ? 'btn-success' : 'btn-secondary'}
            >
              {isEditing ? '💾 Save Changes' : '✏️ Edit Profile'}
            </button>
          </div>

          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="form-label">Full Name</label>
                {isEditing ? (
                  <input
                    type="text"
                    name="full_name"
                    className="form-input"
                    value={formData.full_name}
                    onChange={handleChange}
                  />
                ) : (
                  <p className="form-input bg-gray-50">{user.full_name}</p>
                )}
              </div>

              <div>
                <label className="form-label">Email</label>
                <p className="form-input bg-gray-50">{user.email}</p>
                <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
              </div>

              <div>
                <label className="form-label">Role</label>
                <p className="form-input bg-gray-50 capitalize">{user.role}</p>
                <p className="text-xs text-gray-500 mt-1">Role is assigned by administrators</p>
              </div>

              <div>
                <label className="form-label">Department</label>
                {isEditing ? (
                  <input
                    type="text"
                    name="department"
                    className="form-input"
                    value={formData.department}
                    onChange={handleChange}
                    placeholder="Enter your department"
                  />
                ) : (
                  <p className="form-input bg-gray-50">{user.department || 'Not specified'}</p>
                )}
              </div>

              {user.role === 'student' && (
                <div className="md:col-span-2">
                  <label className="form-label">Student ID</label>
                  {isEditing ? (
                    <input
                      type="text"
                      name="student_id"
                      className="form-input"
                      value={formData.student_id}
                      onChange={handleChange}
                      placeholder="Enter your student ID"
                    />
                  ) : (
                    <p className="form-input bg-gray-50">{user.student_id || 'Not specified'}</p>
                  )}
                </div>
              )}
            </div>

            <div className="border-t border-gray-200 pt-6">
              <h4 className="font-medium text-gray-900 mb-4">Account Information</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="form-label">Member Since</label>
                  <p className="form-input bg-gray-50">
                    {new Date(user.created_at).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                </div>
                <div>
                  <label className="form-label">Account Status</label>
                  <div className="flex items-center">
                    <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                    <span className="text-green-600 font-medium">Active</span>
                  </div>
                </div>
              </div>
            </div>

            {isEditing && (
              <div className="flex gap-3 pt-6 border-t border-gray-200">
                <button
                  onClick={() => setIsEditing(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  className="btn-primary"
                >
                  Save Changes
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;