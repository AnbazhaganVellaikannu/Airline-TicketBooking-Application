import { Link, useNavigate } from 'react-router-dom';
import { useSession, signOut } from '../lib/auth-client.js';

export default function Navbar() {
  const { data: session, isPending } = useSession();
  const navigate = useNavigate();

  async function handleSignOut() {
    await signOut();
    navigate('/');
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-mark">✈</span> BookMyFlight
        </Link>
        <nav className="nav-links">
          {!isPending && session?.user ? (
            <>
              <Link to="/my-bookings">My Bookings</Link>
              <span>{session.user.email}</span>
              <button className="btn-link" onClick={handleSignOut}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link to="/login">Sign in</Link>
              <Link to="/signup">Sign up</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
