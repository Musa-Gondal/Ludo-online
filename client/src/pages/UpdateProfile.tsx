import React, { useState } from "react";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";
import "../styles/update-profile.css";

const UpdateProfile: React.FC = () => {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({
    username: user?.username ?? "",
    dob: user?.dob ? user.dob.slice(0, 10) : "",
    currentPassword: "",
    newPassword: "",
    confirmNewPassword: "",
  });
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage(null);
    if (form.newPassword && form.newPassword !== form.confirmNewPassword) {
      setMessage("New passwords do not match");
      return;
    }
    try {
      await updateProfile({
        username: form.username.trim(),
        dob: form.dob,
        currentPassword: form.currentPassword || undefined,
        newPassword: form.newPassword || undefined,
      });
      setMessage("Profile updated successfully");
    } catch (err) {
      setMessage((err as Error).message);
    }
  };

  return (
    <div className="page">
      <Navbar />
      <div className="profile-container">
        <div className="profile-header">
          <h2>Update Profile</h2>
          <p>Edit your account information</p>
        </div>

        <div className="profile-card">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="username">
                Username
              </label>
              <input
                type="text"
                id="username"
                className="form-input"
                required
                minLength={2}
                maxLength={20}
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="dob">
                Date of Birth
              </label>
              <input
                type="date"
                id="dob"
                className="form-input"
                required
                value={form.dob}
                onChange={(e) => setForm({ ...form, dob: e.target.value })}
              />
            </div>
            <div className="form-divider">
              <span>Change Password (Optional)</span>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="current-password">
                Current Password
              </label>
              <input
                type="password"
                id="current-password"
                className="form-input"
                value={form.currentPassword}
                onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="new-password">
                New Password
              </label>
              <input
                type="password"
                id="new-password"
                className="form-input"
                value={form.newPassword}
                onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="confirm-new-password">
                Confirm New Password
              </label>
              <input
                type="password"
                id="confirm-new-password"
                className="form-input"
                value={form.confirmNewPassword}
                onChange={(e) => setForm({ ...form, confirmNewPassword: e.target.value })}
              />
            </div>
            {message && <div className="form-error">{message}</div>}
            <div className="form-actions">
              <button type="submit" className="btn-save">
                Save Changes
              </button>
              <button type="button" className="btn-cancel" onClick={() => setForm({
                username: user?.username ?? "",
                dob: user?.dob ? user.dob.slice(0, 10) : "",
                currentPassword: "",
                newPassword: "",
                confirmNewPassword: "",
              })}>
                Reset
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default UpdateProfile;
