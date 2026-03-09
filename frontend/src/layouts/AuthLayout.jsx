const AuthLayout = ({ children }) => {
  return (
    <div className="min-h-screen bg-slate-100">
      <div className="mx-auto grid min-h-screen max-w-7xl grid-cols-1 p-4 lg:grid-cols-2 lg:p-8">
        <section className="relative hidden overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slateblue to-sky-700 p-10 text-white shadow-lg lg:flex lg:flex-col lg:justify-between">
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-sky-400/25 blur-2xl" />
          <div className="absolute -bottom-20 -left-12 h-64 w-64 rounded-full bg-emerald-400/25 blur-2xl" />

          <div className="relative">
            <p className="text-xs uppercase tracking-[0.2em] text-sky-200">Enterprise Inventory Platform</p>
            <h1 className="mt-4 max-w-md text-4xl font-bold leading-tight">
              Enterprise Inventory Platform
            </h1>
            <p className="mt-4 max-w-lg text-slate-200">
              Manage inventory operations across multiple branches from a single control center.
            </p>
          </div>

          <div className="relative rounded-2xl border border-slate-600 bg-slate-800 p-5">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg bg-white/15 p-3">
                <p className="text-xs text-slate-200">Branches</p>
                <p className="mt-1 text-xl font-semibold">26</p>
              </div>
              <div className="rounded-lg bg-white/15 p-3">
                <p className="text-xs text-slate-200">Products</p>
                <p className="mt-1 text-xl font-semibold">8.4k</p>
              </div>
              <div className="rounded-lg bg-white/15 p-3">
                <p className="text-xs text-slate-200">Alerts</p>
                <p className="mt-1 text-xl font-semibold">12</p>
              </div>
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center px-2 py-6 sm:px-6 lg:px-12">
          {children}
        </section>
      </div>
    </div>
  );
};

export default AuthLayout;
