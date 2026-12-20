import PropTypes from 'prop-types';
import Field from './Field';

// options: strings, { value, label } pairs, or { label, options: string[] } groups.
export default function SelectField({ label, error, hint, className, options, placeholder, ...selectProps }) {
  return (
    <Field label={label} error={error} hint={hint} className={className}>
      {({ id, describedBy, invalid }) => (
        <select
          id={id}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className={`w-full rounded-xl border bg-surface px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/30 ${invalid ? 'border-expense' : 'border-line'}`}
          {...selectProps}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => {
            if (typeof o === 'string') return <option key={o} value={o}>{o}</option>;
            if (o.options) {
              return (
                <optgroup key={o.label} label={o.label}>
                  {o.options.map((c) => <option key={c} value={c}>{c}</option>)}
                </optgroup>
              );
            }
            return <option key={o.value} value={o.value}>{o.label}</option>;
          })}
        </select>
      )}
    </Field>
  );
}

SelectField.propTypes = {
  label: PropTypes.string.isRequired,
  error: PropTypes.string,
  hint: PropTypes.string,
  className: PropTypes.string,
  placeholder: PropTypes.string,
  options: PropTypes.arrayOf(PropTypes.oneOfType([PropTypes.string, PropTypes.object])).isRequired,
};
