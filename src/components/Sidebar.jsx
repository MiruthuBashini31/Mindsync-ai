import { NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../context/AppContext';
import {
  RiDashboardLine, RiBrainLine, RiMicLine, RiMessage3Line,
  RiHeartPulseLine, RiBookOpenLine, RiTeamLine, RiBarChartLine,
  RiTrophyLine, RiShieldLine, RiLinksLine, RiBellLine,
  RiLogoutBoxLine, RiMenuLine, RiCloseLine, RiRobot2Line,
} from 'react-icons/ri';

const navItems = [
  { path: '/dashboard', icon: RiDashboardLine, key: 'dashboard' },
  { path: '/emotion', icon: RiBrainLine, key: 'emotion' },
  { path: '/voice', icon: RiMicLine, key: 'voice' },
  { path: '/chat', icon: RiMessage3Line, key: 'chat' },
  { path: '/mental', icon: RiHeartPulseLine, key: 'mental' },
  { path: '/learning', icon: RiBookOpenLine, key: 'learning' },
  { path: '/teacher', icon: RiTeamLine, key: 'teacher' },
  { path: '/reports', icon: RiBarChartLine, key: 'reports' },
  { path: '/achievements', icon: RiTrophyLine, key: 'gamification' },
  { path: '/privacy', icon: RiShieldLine, key: 'privacy' },
  { path: '/integrations', icon: RiLinksLine, key: 'integrations' },
  { path: '/notifications', icon: RiBellLine, key: 'notifications' },
];

export default function Sidebar() {
  const { user, logout, t, sidebarOpen, setSidebarOpen, currentEmotion, anonymousMode } = useApp();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/'); };

  return (
    <>
      {/* Mobile overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            className="fixed inset-0 bg-black/50 z-20 lg:hidden"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Toggle button */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="fixed top-4 left-4 z-50 lg:hidden glass p-2 rounded-xl text-purple-400"
      >
        {sidebarOpen ? <RiCloseLine size={20} /> : <RiMenuLine size={20} />}
      </button>

      <AnimatePresence>
        {sidebarOpen && (
          <motion.aside
            initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed left-0 top-0 h-full w-64 glass-dark border-r border-white/10 z-30 flex flex-col overflow-y-auto"
          >
            {/* Logo */}
            <div className="p-6 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
                  <RiRobot2Line className="text-white text-xl" />
                </div>
                <div>
                  <h1 className="font-bold text-white text-sm">MindSync AI</h1>
                  <p className="text-xs text-gray-400">Classroom</p>
                </div>
              </div>
            </div>

            {/* User card */}
            <div className="p-4 mx-3 mt-3 rounded-xl bg-gradient-to-r from-purple-600/20 to-blue-600/20 border border-purple-500/20">
              <div className="flex items-center gap-3">
                <div className="text-2xl">{anonymousMode ? '👤' : user?.avatar}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-semibold truncate">
                    {anonymousMode ? 'Anonymous' : user?.name}
                  </p>
                  <div className="flex items-center gap-1">
                    <span>{currentEmotion.emoji}</span>
                    <span className="text-xs" style={{ color: currentEmotion.color }}>{currentEmotion.label}</span>
                  </div>
                </div>
              </div>
              <div className="mt-2 flex items-center gap-2 text-xs text-gray-400">
                <span>🔥 {user?.streak} days</span>
                <span>⚡ {user?.xp} XP</span>
              </div>
            </div>

            {/* Nav */}
            <nav className="flex-1 p-3 space-y-1 mt-2">
              {navItems.map(({ path, icon: Icon, key }) => (
                <NavLink
                  key={path} to={path}
                  className={({ isActive }) =>
                    `sidebar-item text-sm ${isActive ? 'active' : ''}`
                  }
                  onClick={() => window.innerWidth < 1024 && setSidebarOpen(false)}
                >
                  <Icon size={18} />
                  <span>{t(key)}</span>
                </NavLink>
              ))}
            </nav>

            {/* Logout */}
            <div className="p-3 border-t border-white/10">
              <button onClick={handleLogout} className="sidebar-item w-full text-red-400 hover:text-red-300 hover:bg-red-500/10 text-sm">
                <RiLogoutBoxLine size={18} />
                <span>{t('logout')}</span>
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
