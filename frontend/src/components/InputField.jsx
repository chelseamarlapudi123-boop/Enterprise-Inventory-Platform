const InputField = ({
  label,
  name,
  type = "text",
  value,
  onChange,
  placeholder,
  icon,
  required = false,
  rightElement = null,
}) => {
  return (
    <div>
      <label htmlFor={name} className="mb-1 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <div className="relative">
        {icon ? (
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            {icon}
          </span>
        ) : null}
        <input
          id={name}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          className={`w-full rounded-xl border border-slate-300 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-200 ${
            icon ? "pl-10" : "pl-3"
          } ${rightElement ? "pr-12" : "pr-3"}`}
        />
        {rightElement ? (
          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500">{rightElement}</span>
        ) : null}
      </div>
    </div>
  );
};

export default InputField;
