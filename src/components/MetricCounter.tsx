import React from 'react';
import { motion } from 'motion/react';
import { Plus, Minus, Check, Target, Flame } from 'lucide-react';

interface MetricCounterProps {
  id: string;
  title: string;
  value: number;
  goal: number;
  colorTheme: 'blue' | 'pink' | 'sold';
  onIncrement: () => void;
  onDecrement: () => void;
  onUpdateGoal: (newGoal: number) => void;
}

export const MetricCounter: React.FC<MetricCounterProps> = ({
  title,
  value,
  goal,
  colorTheme,
  onIncrement,
  onDecrement,
  onUpdateGoal,
}) => {
  const percentOfGoal = goal > 0 ? Math.min(Math.round((value / goal) * 100), 999) : 100;
  const isGoalReached = value >= goal && goal > 0;

  // Theme-specific CSS classes
  const themeStyles = {
    blue: {
      border: 'border-zinc-800',
      bgGrad: 'from-zinc-900/60 to-zinc-900/30',
      textAccent: 'text-blue-400',
      badge: 'bg-blue-950/40 text-blue-400 border border-blue-900/30',
      ring: 'stroke-blue-500',
      buttonPlus: 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-950/50',
      buttonMinus: 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700',
      pulse: 'bg-blue-400',
    },
    pink: {
      border: 'border-zinc-800',
      bgGrad: 'from-zinc-900/60 to-zinc-900/30',
      textAccent: 'text-pink-400',
      badge: 'bg-pink-950/40 text-pink-400 border border-pink-900/30',
      ring: 'stroke-pink-500',
      buttonPlus: 'bg-pink-600 hover:bg-pink-500 text-white shadow-lg shadow-pink-950/50',
      buttonMinus: 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700',
      pulse: 'bg-pink-400',
    },
    sold: {
      border: 'border-zinc-800',
      bgGrad: 'from-zinc-900/60 to-zinc-900/30',
      textAccent: 'text-purple-400 font-bold',
      badge: 'bg-purple-950/40 text-purple-400 border border-purple-900/30',
      ring: 'stroke-purple-500',
      buttonPlus: 'bg-gradient-to-r from-blue-500 to-pink-500 hover:from-blue-400 hover:to-pink-400 text-white shadow-lg shadow-purple-950/50',
      buttonMinus: 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700',
      pulse: 'bg-purple-500',
    },
  }[colorTheme];

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className={`relative overflow-hidden bg-gradient-to-br ${themeStyles.bgGrad} rounded-3xl border ${themeStyles.border} p-6 shadow-xl backdrop-blur-md`}
    >
      {/* Decorative subtle ambient spot */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-zinc-800/20 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none" />

      <div className="flex justify-between items-start mb-4">
        <div>
          <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-500">
            Current Session
          </span>
          <h3 className="font-display text-lg font-bold text-zinc-100 tracking-tight mt-1">
            {title}
          </h3>
        </div>

        {/* Goal badge */}
        <div className="flex items-center space-x-1.5">
          {isGoalReached ? (
            <span className="flex items-center space-x-1 px-2.5 py-1 bg-emerald-950/40 border border-emerald-800/40 text-emerald-400 text-xs font-bold rounded-full animate-pulse">
              <Check className="w-3.5 h-3.5" />
              <span>Goal Met!</span>
            </span>
          ) : (
            <div className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${themeStyles.badge}`}>
              <Target className="w-3.5 h-3.5" />
              <input
                type="number"
                min="1"
                max="999"
                value={goal}
                onChange={(e) => onUpdateGoal(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-10 bg-transparent text-center font-bold focus:outline-none border-b border-transparent hover:border-current focus:border-current cursor-pointer text-zinc-200"
                title="Edit Daily Goal"
              />
              <span className="opacity-75">target</span>
            </div>
          )}
        </div>
      </div>

      {/* Main Counter Display */}
      <div className="flex items-center justify-between my-6">
        <div className="flex flex-col">
          <div className="flex items-baseline space-x-2">
            <motion.span
              key={value}
              initial={{ scale: 0.8, opacity: 0.5 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 15 }}
              className={`text-6xl font-display font-black tracking-tight ${themeStyles.textAccent}`}
            >
              {value}
            </motion.span>
            <span className="text-zinc-500 font-display text-lg">/ {goal}</span>
          </div>

          <p className="text-xs text-zinc-400 mt-1.5 flex items-center">
            {isGoalReached ? (
              <span className="text-emerald-400 font-semibold flex items-center">
                <Flame className="w-3.5 h-3.5 mr-0.5 inline animate-pulse" /> {percentOfGoal}% achieved
              </span>
            ) : (
              <span>{percentOfGoal}% of daily target</span>
            )}
          </p>
        </div>

        {/* Dynamic circular goal tracker indicator */}
        <div className="relative w-16 h-16">
          <svg className="w-full h-full transform -rotate-90">
            <circle
              cx="32"
              cy="32"
              r="26"
              className="stroke-zinc-800 fill-none"
              strokeWidth="4"
            />
            <motion.circle
              cx="32"
              cy="32"
              r="26"
              className={`${themeStyles.ring} fill-none`}
              strokeWidth="4"
              strokeDasharray={2 * Math.PI * 26}
              animate={{
                strokeDashoffset: 2 * Math.PI * 26 * (1 - Math.min(value / goal, 1)),
              }}
              transition={{ duration: 0.5, ease: 'easeInOut' }}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center text-xs font-bold font-display text-zinc-300">
            {percentOfGoal}%
          </div>
        </div>
      </div>

      {/* Touch-safe Buttons */}
      <div className="grid grid-cols-2 gap-3 mt-4">
        <button
          id={`btn-dec-${title.toLowerCase()}`}
          onClick={onDecrement}
          disabled={value <= 0}
          className={`flex items-center justify-center space-x-2 h-12 rounded-2xl font-semibold transition-all cursor-pointer select-none active:scale-95 disabled:opacity-30 disabled:pointer-events-none ${themeStyles.buttonMinus}`}
          title={`Decrease ${title}`}
        >
          <Minus className="w-5 h-5" />
          <span className="text-sm">Minus</span>
        </button>

        <button
          id={`btn-inc-${title.toLowerCase()}`}
          onClick={onIncrement}
          className={`flex items-center justify-center space-x-2 h-12 rounded-2xl font-bold transition-all cursor-pointer select-none active:scale-95 ${themeStyles.buttonPlus}`}
          title={`Increase ${title}`}
        >
          <Plus className="w-5 h-5" />
          <span className="text-sm">Plus</span>
        </button>
      </div>
    </motion.div>
  );
};
