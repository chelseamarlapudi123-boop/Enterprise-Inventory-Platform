const AlertBox = ({ message, level = "warning" }) => {
  const styles = {
    warning: "border-amber-300 bg-amber-50 text-amber-800",
    info: "border-sky-300 bg-sky-50 text-sky-800",
    success: "border-emerald-300 bg-emerald-50 text-emerald-800",
  };

  return <div className={`rounded-xl border px-4 py-3 text-sm font-medium ${styles[level]}`}>{message}</div>;
};

export default AlertBox;
