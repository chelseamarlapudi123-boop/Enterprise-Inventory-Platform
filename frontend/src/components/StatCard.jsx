const StatCard = ({ title, value, tone = "sky", subtitle = "" }) => {
  const toneMap = {
    sky: "from-sky-500 to-cyan-500",
    green: "from-emerald-500 to-teal-500",
    amber: "from-amber-500 to-orange-500",
    slate: "from-slate-700 to-slate-500",
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:shadow-lg">
      <div className={`inline-flex rounded-lg bg-gradient-to-r ${toneMap[tone]} px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white`}>
        {title}
      </div>
      <p className="mt-4 text-3xl font-bold text-slate-900 dark:text-gray-100">{value}</p>
      {subtitle ? <p className="mt-1 text-sm text-slate-500 dark:text-gray-400">{subtitle}</p> : null}
    </div>
  );
};

export default StatCard;
