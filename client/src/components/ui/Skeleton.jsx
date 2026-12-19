import PropTypes from 'prop-types';

export default function Skeleton({ className = '' }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-lg bg-raised ${className}`} />;
}

Skeleton.propTypes = { className: PropTypes.string };
