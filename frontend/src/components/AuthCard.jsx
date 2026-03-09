const AuthCard = ({ title, subtitle, error, children }) => {
  return (
    <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg sm:p-8">
      <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
      {subtitle ? <p className="mt-2 text-sm text-slate-500">{subtitle}</p> : null}

      {error ? (
        <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      <div className="mt-6">{children}</div>
    </div>
  );
};

export default AuthCard;
