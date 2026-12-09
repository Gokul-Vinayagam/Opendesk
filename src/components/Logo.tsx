import { Link } from 'react-router-dom';
export default function Logo() {
  return (
    <Link to="/" className="brand" aria-label="OpenDesk home">
      <span className="brand-icon">
        <span />
      </span>
      <span>
        open<span className="brand-strong">desk</span>
        <small>YOUR SPACE TO MAKE</small>
      </span>
    </Link>
  );
}
