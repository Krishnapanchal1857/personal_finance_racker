import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';

// A router link that looks like the primary Button. Navy text on emerald meets WCAG AA (white does not).
export default function ButtonLink({ className = '', ...rest }) {
  return (
    <Link
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-navy transition-colors hover:bg-brand-light ${className}`}
      {...rest}
    />
  );
}

ButtonLink.propTypes = { className: PropTypes.string };
