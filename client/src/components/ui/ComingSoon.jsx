import PropTypes from 'prop-types';
import { Hammer } from 'lucide-react';
import EmptyState from './EmptyState';

// Honest placeholder: no fake data, just states which phase delivers the page.
export default function ComingSoon({ feature, phase }) {
  return (
    <EmptyState
      icon={Hammer}
      title={`${feature} is next in line`}
      description={`This page is built in Phase ${phase} of the project and will use live data from the API.`}
    />
  );
}

ComingSoon.propTypes = { feature: PropTypes.string.isRequired, phase: PropTypes.number.isRequired };
