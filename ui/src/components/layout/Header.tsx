import { useTheme } from "../../contexts/ThemeContext";
import { useAuth } from "../../contexts/AuthContext";
import "./layout.css";

interface HeaderProps {
  activeTab: 'pipeline' | 'argocd' | 'coralogix' | 'secret';
  onTabChange: (tab: 'pipeline' | 'argocd' | 'coralogix' | 'secret') => void;
}

const Header = ({ activeTab, onTabChange }: HeaderProps) => {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();

  return (
    <header className="header">
      <div className="logo cursor-pointer select-none flex items-center gap-3 group" onClick={() => window.location.reload()}>
        <div className="flex items-center">
          <svg className="h-6 w-6 mr-1.5 text-[#e6007e] transition-transform duration-300 group-hover:scale-110 shrink-0 translate-y-[4px]" viewBox="0 0 24 24" fill="currentColor">
            <path d="M3 3h18v11l-9 7-9-7V3z" />
          </svg>
          <span className="font-serif font-bold text-[#e6007e] text-2xl tracking-tighter leading-none flex items-center">redpin</span>
        </div>
        <div className="hidden sm:flex flex-col border-l border-gray-200 dark:border-gray-700 pl-3">
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 dark:text-gray-500 leading-tight">
            Pipeline
          </span>
          <span className="text-[10px] font-light uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400 leading-tight">
            Factory
          </span>
        </div>
      </div>

      <nav className="nav flex flex-row items-center flex-nowrap gap-2">
        <button
          onClick={() => onTabChange('pipeline')}
          className={`px-4 py-2 rounded-xl transition-all duration-200 text-sm font-bold ${activeTab === 'pipeline'
            ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20"
            : "text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
            }`}
        >
          Pipeline Push
        </button>
        <button
          onClick={() => onTabChange('argocd')}
          className={`px-4 py-2 rounded-xl transition-all duration-200 text-sm font-bold ${activeTab === 'argocd'
            ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/20"
            : "text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
            }`}
        >
          ArgoCD Management
        </button>
        <button
          onClick={() => onTabChange('coralogix')}
          className={`px-4 py-2 rounded-xl transition-all duration-200 text-sm font-bold ${activeTab === 'coralogix'
            ? "bg-purple-600 text-white shadow-lg shadow-purple-500/20"
            : "text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
            }`}
        >
          Coralogix Logs
        </button>
        <button
          onClick={() => onTabChange('secret')}
          className={`px-4 py-2 rounded-xl transition-all duration-200 text-sm font-bold ${activeTab === 'secret'
            ? "bg-teal-600 text-white shadow-lg shadow-teal-500/20"
            : "text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
            }`}
        >
          Secret Management
        </button>

        <div className="h-6 w-px bg-gray-200 dark:bg-gray-700 mx-2"></div>

        <button
          onClick={toggleTheme}
          className="w-10 h-10 flex items-center justify-center rounded-xl bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all duration-300 shadow-sm border border-gray-100 dark:border-gray-700 group hover:rotate-12 active:scale-95"
          aria-label="Toggle theme"
          title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
        >
          <span className="text-lg transition-transform duration-300">
            {theme === 'light' ? '🌙' : '☀️'}
          </span>
        </button>

        <div className="h-6 w-px bg-gray-200 dark:bg-gray-700 mx-1"></div>

        {/* User Profile & Logout */}
        <div className="flex items-center gap-2 pl-1">
          <div className="flex flex-col items-end mr-1 hidden lg:flex">
            <span className="text-[11px] font-bold text-gray-700 dark:text-gray-200 leading-none">
              {user?.username}
            </span>
            <span className="text-[9px] text-gray-400 dark:text-gray-500 leading-tight">
              Developer
            </span>
          </div>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shadow-md border border-white/10">
            {user?.username?.substring(0, 2).toUpperCase()}
          </div>
          <button
            onClick={logout}
            className="p-2.5 rounded-xl text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all duration-200"
            title="Logout"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </nav>
    </header>
  );
};

export default Header;
