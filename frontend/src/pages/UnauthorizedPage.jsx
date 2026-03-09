const UnauthorizedPage = () => {
  return (
    <div className="mx-auto max-w-lg rounded-2xl bg-white p-8 text-center shadow-panel">
      <h1 className="text-2xl font-bold text-slate-900">Access Restricted</h1>
      <p className="mt-2 text-slate-600">You do not have permission to view this page.</p>
    </div>
  );
};

export default UnauthorizedPage;
