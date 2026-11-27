import { motion } from 'framer-motion';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import { useApp } from '../context/AppContext';

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  in: { opacity: 1, y: 0 },
  out: { opacity: 0, y: -20 },
};

export default function Layout({ children, title }) {
  const { sidebarOpen } = useApp();
  return (
    <div className="min-h-screen bg-[#0a0a0f] bg-grid text-white flex">
      <Sidebar />
      <div className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ${sidebarOpen ? 'lg:ml-64' : 'ml-0'}`}>
        <TopBar title={title} />
        <motion.main
          className="flex-1 p-4 md:p-6 overflow-auto"
          initial="initial" animate="in" exit="out"
          variants={pageVariants}
          transition={{ duration: 0.3 }}
        >
          {children}
        </motion.main>
      </div>
    </div>
  );
}
