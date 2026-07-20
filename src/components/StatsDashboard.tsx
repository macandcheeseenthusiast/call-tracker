import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { Phone, FileText, BadgeDollarSign, TrendingUp, Award, Calculator } from 'lucide-react';
import { DailyRecord } from '../types';

interface StatsDashboardProps {
  records: DailyRecord[];
  todayRecord: DailyRecord;
}

export const StatsDashboard: React.FC<StatsDashboardProps> = ({ records, todayRecord }) => {
  // Combine all previous records with today's record (ensuring today's is overwritten if already in records)
  const allRecords = useMemo(() => {
    const prevRecords = records.filter(r => r.date !== todayRecord.date);
    return [...prevRecords, todayRecord].sort((a, b) => b.date.localeCompare(a.date));
  }, [records, todayRecord]);

  // Aggregate stats
  const stats = useMemo(() => {
    const today = { ...todayRecord };

    // Get last 7 days records
    const last7Days = allRecords.slice(0, 7);
    const weekly = last7Days.reduce(
      (acc, r) => {
        acc.calls += r.calls;
        acc.quotes += r.quotes;
        acc.sold += r.sold;
        return acc;
      },
      { calls: 0, quotes: 0, sold: 0 }
    );

    // Get last 30 days records
    const last30Days = allRecords.slice(0, 30);
    const monthly = last30Days.reduce(
      (acc, r) => {
        acc.calls += r.calls;
        acc.quotes += r.quotes;
        acc.sold += r.sold;
        return acc;
      },
      { calls: 0, quotes: 0, sold: 0 }
    );

    const calculateRates = (calls: number, quotes: number, sold: number) => {
      const callToQuote = calls > 0 ? ((quotes / calls) * 100).toFixed(1) : '0.0';
      const quoteToSold = quotes > 0 ? ((sold / quotes) * 100).toFixed(1) : '0.0';
      const closeRate = calls > 0 ? ((sold / calls) * 100).toFixed(1) : '0.0';
      return { callToQuote, quoteToSold, closeRate };
    };

    return {
      today: {
        ...today,
        rates: calculateRates(today.calls, today.quotes, today.sold),
      },
      weekly: {
        ...weekly,
        rates: calculateRates(weekly.calls, weekly.quotes, weekly.sold),
        averages: {
          calls: (weekly.calls / Math.max(1, last7Days.length)).toFixed(1),
          quotes: (weekly.quotes / Math.max(1, last7Days.length)).toFixed(1),
          sold: (weekly.sold / Math.max(1, last7Days.length)).toFixed(1),
        },
      },
      monthly: {
        ...monthly,
        rates: calculateRates(monthly.calls, monthly.quotes, monthly.sold),
        averages: {
          calls: (monthly.calls / Math.max(1, last30Days.length)).toFixed(1),
          quotes: (monthly.quotes / Math.max(1, last30Days.length)).toFixed(1),
          sold: (monthly.sold / Math.max(1, last30Days.length)).toFixed(1),
        },
      },
    };
  }, [allRecords, todayRecord]);

  return (
    <div className="space-y-8">
      {/* Tab/Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-zinc-100 tracking-tight">
            Performance Intelligence
          </h2>
          <p className="text-sm text-zinc-400 mt-1">
            Automated calculations and conversion metrics from call activity.
          </p>
        </div>
      </div>

      {/* Grid of Periods */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* TODAY */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-3xl shadow-xl hover:shadow-zinc-950/40 transition-shadow"
        >
          <div className="flex items-center justify-between pb-4 border-b border-zinc-800/60">
            <span className="font-semibold text-zinc-200 font-display">Today's Performance</span>
            <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-pink-950/40 text-pink-400 border border-pink-900/30 uppercase tracking-wider">
              Daily
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 py-6 text-center">
            <div className="p-3 bg-zinc-950/60 border border-zinc-800/40 rounded-2xl">
              <Phone className="w-4 h-4 mx-auto text-blue-400 mb-1" />
              <span className="block text-2xl font-black font-display text-white">
                {stats.today.calls}
              </span>
              <span className="text-[9px] uppercase tracking-wider text-zinc-500 font-bold">
                Calls
              </span>
            </div>
            <div className="p-3 bg-zinc-950/60 border border-zinc-800/40 rounded-2xl">
              <FileText className="w-4 h-4 mx-auto text-purple-400 mb-1" />
              <span className="block text-2xl font-black font-display text-white">
                {stats.today.quotes}
              </span>
              <span className="text-[9px] uppercase tracking-wider text-zinc-500 font-bold">
                Quotes
              </span>
            </div>
            <div className="p-3 bg-zinc-950/60 border border-zinc-800/40 rounded-2xl">
              <BadgeDollarSign className="w-4 h-4 mx-auto text-pink-400 mb-1" />
              <span className="block text-2xl font-black font-display text-white">
                {stats.today.sold}
              </span>
              <span className="text-[9px] uppercase tracking-wider text-zinc-500 font-bold">
                Sold
              </span>
            </div>
          </div>

          <div className="space-y-3.5 pt-4 border-t border-zinc-800/60">
            <div className="flex justify-between items-center text-sm">
              <span className="text-zinc-400 flex items-center">
                <Calculator className="w-4 h-4 mr-1.5 text-blue-400/80" />
                Call-to-Quote
              </span>
              <span className="font-bold text-zinc-200 font-display">
                {stats.today.rates.callToQuote}%
              </span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-zinc-400 flex items-center">
                <TrendingUp className="w-4 h-4 mr-1.5 text-purple-400/80" />
                Quote-to-Sold
              </span>
              <span className="font-bold text-zinc-200 font-display">
                {stats.today.rates.quoteToSold}%
              </span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-zinc-400 flex items-center">
                <Award className="w-4 h-4 mr-1.5 text-pink-400/80" />
                Closing Rate
              </span>
              <span className="font-black text-pink-400 font-display text-base">
                {stats.today.rates.closeRate}%
              </span>
            </div>
          </div>
        </motion.div>

        {/* WEEKLY */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-3xl shadow-xl hover:shadow-zinc-950/40 transition-shadow"
        >
          <div className="flex items-center justify-between pb-4 border-b border-zinc-800/60">
            <span className="font-semibold text-zinc-200 font-display">Weekly Aggregate</span>
            <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-blue-950/40 text-blue-400 border border-blue-900/30 uppercase tracking-wider">
              7 Days
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 py-6 text-center">
            <div className="p-3 bg-zinc-950/60 border border-zinc-800/40 rounded-2xl flex flex-col justify-between">
              <div>
                <Phone className="w-4 h-4 mx-auto text-blue-400 mb-1" />
                <span className="block text-2xl font-black font-display text-white">
                  {stats.weekly.calls}
                </span>
                <span className="text-[9px] uppercase tracking-wider text-zinc-500 font-bold">
                  Calls
                </span>
              </div>
              <span className="block text-[8px] text-zinc-400 font-mono mt-1 pt-1 border-t border-zinc-800/40">
                avg {stats.weekly.averages.calls}
              </span>
            </div>
            <div className="p-3 bg-zinc-950/60 border border-zinc-800/40 rounded-2xl flex flex-col justify-between">
              <div>
                <FileText className="w-4 h-4 mx-auto text-purple-400 mb-1" />
                <span className="block text-2xl font-black font-display text-white">
                  {stats.weekly.quotes}
                </span>
                <span className="text-[9px] uppercase tracking-wider text-zinc-500 font-bold">
                  Quotes
                </span>
              </div>
              <span className="block text-[8px] text-zinc-400 font-mono mt-1 pt-1 border-t border-zinc-800/40">
                avg {stats.weekly.averages.quotes}
              </span>
            </div>
            <div className="p-3 bg-zinc-950/60 border border-zinc-800/40 rounded-2xl flex flex-col justify-between">
              <div>
                <BadgeDollarSign className="w-4 h-4 mx-auto text-pink-400 mb-1" />
                <span className="block text-2xl font-black font-display text-white">
                  {stats.weekly.sold}
                </span>
                <span className="text-[9px] uppercase tracking-wider text-zinc-500 font-bold">
                  Sold
                </span>
              </div>
              <span className="block text-[8px] text-zinc-400 font-mono mt-1 pt-1 border-t border-zinc-800/40">
                avg {stats.weekly.averages.sold}
              </span>
            </div>
          </div>

          <div className="space-y-3.5 pt-4 border-t border-zinc-800/60">
            <div className="flex justify-between items-center text-sm">
              <span className="text-zinc-400 flex items-center">
                <Calculator className="w-4 h-4 mr-1.5 text-blue-400/80" />
                Call-to-Quote
              </span>
              <span className="font-bold text-zinc-200 font-display">
                {stats.weekly.rates.callToQuote}%
              </span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-zinc-400 flex items-center">
                <TrendingUp className="w-4 h-4 mr-1.5 text-purple-400/80" />
                Quote-to-Sold
              </span>
              <span className="font-bold text-zinc-200 font-display">
                {stats.weekly.rates.quoteToSold}%
              </span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-zinc-400 flex items-center">
                <Award className="w-4 h-4 mr-1.5 text-pink-400/80" />
                Closing Rate
              </span>
              <span className="font-black text-blue-400 font-display text-base">
                {stats.weekly.rates.closeRate}%
              </span>
            </div>
          </div>
        </motion.div>

        {/* MONTHLY */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.2 }}
          className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-3xl shadow-xl hover:shadow-zinc-950/40 transition-shadow"
        >
          <div className="flex items-center justify-between pb-4 border-b border-zinc-800/60">
            <span className="font-semibold text-zinc-200 font-display">Monthly Aggregate</span>
            <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-purple-950/40 text-purple-400 border border-purple-900/30 uppercase tracking-wider">
              30 Days
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 py-6 text-center">
            <div className="p-3 bg-zinc-950/60 border border-zinc-800/40 rounded-2xl flex flex-col justify-between">
              <div>
                <Phone className="w-4 h-4 mx-auto text-blue-400 mb-1" />
                <span className="block text-2xl font-black font-display text-white">
                  {stats.monthly.calls}
                </span>
                <span className="text-[9px] uppercase tracking-wider text-zinc-500 font-bold">
                  Calls
                </span>
              </div>
              <span className="block text-[8px] text-zinc-400 font-mono mt-1 pt-1 border-t border-zinc-800/40">
                avg {stats.monthly.averages.calls}
              </span>
            </div>
            <div className="p-3 bg-zinc-950/60 border border-zinc-800/40 rounded-2xl flex flex-col justify-between">
              <div>
                <FileText className="w-4 h-4 mx-auto text-purple-400 mb-1" />
                <span className="block text-2xl font-black font-display text-white">
                  {stats.monthly.quotes}
                </span>
                <span className="text-[9px] uppercase tracking-wider text-zinc-500 font-bold">
                  Quotes
                </span>
              </div>
              <span className="block text-[8px] text-zinc-400 font-mono mt-1 pt-1 border-t border-zinc-800/40">
                avg {stats.monthly.averages.quotes}
              </span>
            </div>
            <div className="p-3 bg-zinc-950/60 border border-zinc-800/40 rounded-2xl flex flex-col justify-between">
              <div>
                <BadgeDollarSign className="w-4 h-4 mx-auto text-pink-400 mb-1" />
                <span className="block text-2xl font-black font-display text-white">
                  {stats.monthly.sold}
                </span>
                <span className="text-[9px] uppercase tracking-wider text-zinc-500 font-bold">
                  Sold
                </span>
              </div>
              <span className="block text-[8px] text-zinc-400 font-mono mt-1 pt-1 border-t border-zinc-800/40">
                avg {stats.monthly.averages.sold}
              </span>
            </div>
          </div>

          <div className="space-y-3.5 pt-4 border-t border-zinc-800/60">
            <div className="flex justify-between items-center text-sm">
              <span className="text-zinc-400 flex items-center">
                <Calculator className="w-4 h-4 mr-1.5 text-blue-400/80" />
                Call-to-Quote
              </span>
              <span className="font-bold text-zinc-200 font-display">
                {stats.monthly.rates.callToQuote}%
              </span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-zinc-400 flex items-center">
                <TrendingUp className="w-4 h-4 mr-1.5 text-purple-400/80" />
                Quote-to-Sold
              </span>
              <span className="font-bold text-zinc-200 font-display">
                {stats.monthly.rates.quoteToSold}%
              </span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-zinc-400 flex items-center">
                <Award className="w-4 h-4 mr-1.5 text-pink-400/80" />
                Closing Rate
              </span>
              <span className="font-black text-purple-400 font-display text-base">
                {stats.monthly.rates.closeRate}%
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
