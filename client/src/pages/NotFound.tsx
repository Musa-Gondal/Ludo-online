import React from "react";
import { Link } from "react-router-dom";

const NotFound: React.FC = () => (
  <div className="page">
    <div className="text-center">
      <h2>Page not found</h2>
      <Link to="/">Go back</Link>
    </div>
  </div>
);

export default NotFound;
