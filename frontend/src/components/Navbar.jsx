
import { useNavigate } from "react-router";

function Navbar() {
  const navigate = useNavigate();

  function handleLogout() {
    // Remove administrator authentication
    localStorage.removeItem("schoolToken");
    localStorage.removeItem("schoolUser");

    // Redirect to login page
    navigate("/login", { replace: true });
  }

  return (
    <header className="navbar">
      <h3>MASFA SCHOOL</h3>

      <div className="navbar-user">
        <span>Administrator</span>

        <button onClick={handleLogout}>
          Logout
        </button>
      </div>
    </header>
  );
}

export default Navbar;
