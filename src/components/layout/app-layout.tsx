import { Outlet } from "react-router-dom";
import { Sidebar } from "./sidebar";
import { ThemeToggle } from "./theme-toggle";

export function AppLayout() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/50 to-indigo-50 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950">
      {/* Decorative blurred orbs */}
      <div className="fixed -top-60 right-20 h-[500px] w-[500px] rounded-full bg-indigo-100/50 blur-3xl dark:bg-indigo-900/20" />
      <div className="fixed bottom-0 -left-40 h-[400px] w-[400px] rounded-full bg-blue-100/40 blur-3xl dark:bg-blue-900/20" />
      <div className="fixed top-1/2 right-1/3 h-[300px] w-[300px] rounded-full bg-violet-100/30 blur-3xl dark:bg-violet-900/15" />

      <Sidebar />

      {/* Theme toggle */}
      <div className="fixed right-4 top-4 z-30">
        <ThemeToggle />
      </div>

      <main className="relative z-10 min-h-screen p-6 pt-16 lg:ml-64 lg:p-8 lg:pt-8">
        <Outlet />
      </main>
    </div>
  );
}
