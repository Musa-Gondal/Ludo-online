import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <nav className="navbar">
      <div className="navbar-left">
        <Link to="/home" className="navbar-title">
          LUDO
        </Link>
      </div>
      <div className="navbar-right">
        <div className="coin-display">
          <span className="coin-icon">Coins</span>
          <span className="coin-amount">{user?.coins ?? 0}</span>
        </div>
        <div className="user-dropdown">
          <button className="dropdown-btn">{user?.username ?? "Player"} v</button>
          <div className="dropdown-menu">
            <Link to="/update-profile" className="dropdown-item">
              Update Profile
            </Link>
            <button className="dropdown-item logout-btn" type="button" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
