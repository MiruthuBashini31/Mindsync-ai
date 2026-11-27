import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { RiAddLine, RiCloseLine, RiMessage3Line, RiHeartPulseLine, RiBrainLine, RiMicLine } from 'react-icons/ri';

const actions = [
  { icon: <RiMessage3Line />, label: 'AI Chat', path: '/chat', color: 'from-purple-600 to-blue-600' },
  { icon: <RiHeartPulseLine />, label: 'Breathe', path: '/mental', color: 'from-pink-600 to-rose-600' },
  { icon: <RiBrainLine />, label: 'Emotion', path: '/emotion', color: 'from-blue-600 to-cyan-600' },
  { icon: <RiMicLine />, label: 'Voice', path: '/voice', color: 'from-teal-600 to-green-600' },
];

export default function FAB() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="fixed bottom-6 left-6 z-50 flex flex-col-reverse items-center gap-3">
      <AnimatePresence>
        {open && actions.map((a, i) => (
          <motion.button
            key={a.path}
            initial={{ opacity: 0, scale: 0, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0, y: 20 }}
            transition={{ delay: i * 0.05 }}
            onClick={() => { navigate(a.path); setOpen(false); }}
            className="flex items-center gap-2 group"
          >
            <span className="bg-black/70 text-white text-xs px-2 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
              {a.label}
            </span>
            <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${a.color} flex items-center justify-center text-white text-xl shadow-lg hover:scale-110 transition-transform`}>
              {a.icon}
            </div>
          </motion.button>
        ))}
      </AnimatePresence>

      <motion.button
        whileTap={{ scale: 0.9 }}
        onClick={() => setOpen(!open)}
        className={`w-14 h-14 rounded-full flex items-center justify-center text-white text-2xl shadow-[0_0_20px_rgba(168,85,247,0.5)] transition-all ${open ? 'bg-gradient-to-br from-red-500 to-rose-500' : 'bg-gradient-to-br from-purple-600 to-blue-600'}`}
      >
        <motion.div animate={{ rotate: open ? 45 : 0 }} transition={{ duration: 0.2 }}>
          {open ? <RiCloseLine /> : <RiAddLine />}
        </motion.div>
      </motion.button>
    </div>
  );
}
