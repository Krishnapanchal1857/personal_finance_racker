import PropTypes from 'prop-types';

// Small themed tooltip shell; each chart supplies its own rows.
export default function ChartTooltip({ title, rows }) {
  return (
    <div className="rounded-xl border border-line bg-surface px-3.5 py-2.5 text-xs shadow-pop">
      {title && <p className="mb-1.5 font-bold text-ink">{title}</p>}
      <ul className="space-y-1">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center justify-between gap-5">
            <span className="flex items-center gap-1.5 text-muted">
              {r.color && <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: r.color }} aria-hidden="true" />}
              {r.label}
            </span>
            <span className="font-bold text-ink">{r.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

ChartTooltip.propTypes = {
  title: PropTypes.string,
  rows: PropTypes.arrayOf(PropTypes.shape({ label: PropTypes.string, value: PropTypes.string, color: PropTypes.string })).isRequired,
};
