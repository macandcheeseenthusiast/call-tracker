import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion } from 'motion/react';
import {
  Phone,
  FileText,
  BadgeDollarSign,
  History,
  Trash2,
  Edit2,
  Calendar,
  Sparkles,
  HelpCircle,
  Plus,
  TrendingUp,
  Target
} from 'lucide-react';
import { MetricCounter } from './components/MetricCounter';
import { StatsDashboard } from './components/StatsDashboard';
import { HistoryChart } from './components/HistoryChart';
import { DriveBackupSection } from './components/DriveBackupSection';
import { DailyRecord, TrackerGoals, ActivityHistory } from './types';

// Helper to format date in YYYY-MM-DD local time format
const getLocalDateString = (dateObj: Date = new Date()) => {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Helper for display dates (e.g., Saturday, Jul 18, 2026)
const formatDisplayDate = (dateStr: string) => {
  const [year, month, day] = dateStr.split('-').map(Number);
  // Construct UTC date to prevent timezone shifts during display
  const d = new Date(Date.UTC(year, month - 1, day));
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
};

const DEFAULT_GOALS: TrackerGoals = {
  calls: 40,
  quotes: 10,
  sold: 3,
};

export default function App() {
  const todayDateStr = useMemo(() => getLocalDateString(), []);

  // Primary State
  const [records, setRecords] = useState<DailyRecord[]>([]);
  const [todayRecord, setTodayRecord] = useState<DailyRecord>({
    date: todayDateStr,
    calls: 0,
    quotes: 0,
    sold: 0,
  });
  const [goals, setGoals] = useState<TrackerGoals>(DEFAULT_GOALS);
  const [lastBackupTime, setLastBackupTime] = useState<string | undefined>(undefined);

  // Form State for manually adding/editing previous records
  const [showAddPastLog, setShowAddPastLog] = useState(false);
  const [pastDate, setPastDate] = useState(todayDateStr);
  const [pastCalls, setPastCalls] = useState(0);
  const [pastQuotes, setPastQuotes] = useState(0);
  const [pastSold, setPastSold] = useState(0);
  const [isEditingPast, setIsEditingPast] = useState<string | null>(null); // holds date being edited

  // Load Initial State from LocalStorage
  useEffect(() => {
    try {
      const storedRecords = localStorage.getItem('ins_tracker_records');
      const storedGoals = localStorage.getItem('ins_tracker_goals');
      const storedBackup = localStorage.getItem('ins_tracker_last_backup');

      if (storedRecords) {
        const parsed: DailyRecord[] = JSON.parse(storedRecords);
        // Find if today's record already exists in historical logs
        const todayMatch = parsed.find((r) => r.date === todayDateStr);
        if (todayMatch) {
          setTodayRecord(todayMatch);
          setRecords(parsed.filter((r) => r.date !== todayDateStr));
        } else {
          setRecords(parsed);
        }
      }

      if (storedGoals) {
        setGoals(JSON.parse(storedGoals));
      }

      if (storedBackup) {
        setLastBackupTime(storedBackup);
      }
    } catch (error) {
      console.error('Failed to load local storage:', error);
    }
  }, [todayDateStr]);

  // Persist Changes to LocalStorage
  const saveToLocalStorage = useCallback(
    (updatedRecords: DailyRecord[], updatedToday: DailyRecord, updatedGoals: TrackerGoals) => {
      try {
        const fullList = [...updatedRecords.filter((r) => r.date !== updatedToday.date), updatedToday];
        localStorage.setItem('ins_tracker_records', JSON.stringify(fullList));
        localStorage.setItem('ins_tracker_goals', JSON.stringify(updatedGoals));
        if (lastBackupTime) {
          localStorage.setItem('ins_tracker_last_backup', lastBackupTime);
        }
      } catch (error) {
        console.error('Failed to save to local storage:', error);
      }
    },
    [lastBackupTime]
  );

  // Counter Increments/Decrements for Today
  const handleIncrement = (type: 'calls' | 'quotes' | 'sold') => {
    setTodayRecord((prev) => {
      const updated = { ...prev, [type]: prev[type] + 1 };
      saveToLocalStorage(records, updated, goals);
      return updated;
    });
  };

  const handleDecrement = (type: 'calls' | 'quotes' | 'sold') => {
    setTodayRecord((prev) => {
      if (prev[type] <= 0) return prev;
      const updated = { ...prev, [type]: prev[type] - 1 };
      saveToLocalStorage(records, updated, goals);
      return updated;
    });
  };

  // Goal updates
  const handleUpdateGoal = (type: keyof TrackerGoals, value: number) => {
    setGoals((prev) => {
      const updated = { ...prev, [type]: value };
      saveToLocalStorage(records, todayRecord, updated);
      return updated;
    });
  };

  // Google Drive backup / restore hooks
  const handleRestoreLocalData = (restoredData: ActivityHistory) => {
    const { records: restoredRecords, goals: restoredGoals, lastBackupTime: backupTime } = restoredData;

    // Filter out today's record from history if present
    const todayMatch = restoredRecords.find((r) => r.date === todayDateStr);
    const prevHistory = restoredRecords.filter((r) => r.date !== todayDateStr);

    if (todayMatch) {
      setTodayRecord(todayMatch);
    } else {
      setTodayRecord({ date: todayDateStr, calls: 0, quotes: 0, sold: 0 });
    }

    setRecords(prevHistory);
    setGoals(restoredGoals || DEFAULT_GOALS);
    if (backupTime) {
      setLastBackupTime(backupTime);
      localStorage.setItem('ins_tracker_last_backup', backupTime);
    }

    // Immediate save to localStorage
    try {
      localStorage.setItem('ins_tracker_records', JSON.stringify(restoredRecords));
      localStorage.setItem('ins_tracker_goals', JSON.stringify(restoredGoals || DEFAULT_GOALS));
    } catch (e) {
      console.error(e);
    }
  };

  const handleBackupSuccess = (fileId: string) => {
    const nowStr = new Date().toISOString();
    setLastBackupTime(nowStr);
    localStorage.setItem('ins_tracker_last_backup', nowStr);
  };

  // Combine local data in the export-ready format
  const currentBackupPayload = useMemo<ActivityHistory>(() => {
    const fullRecordsList = [...records, todayRecord].sort((a, b) => b.date.localeCompare(a.date));
    return {
      records: fullRecordsList,
      goals,
      lastBackupTime,
    };
  }, [records, todayRecord, goals, lastBackupTime]);

  // Historical CRUD Handlers
  const handleSavePastRecord = (e: React.FormEvent) => {
    e.preventDefault();

    if (!pastDate) return;

    const newRecord: DailyRecord = {
      date: pastDate,
      calls: Number(pastCalls) || 0,
      quotes: Number(pastQuotes) || 0,
      sold: Number(pastSold) || 0,
    };

    if (pastDate === todayDateStr) {
      setTodayRecord(newRecord);
      saveToLocalStorage(records, newRecord, goals);
      setIsEditingPast(null);
      setShowAddPastLog(false);
      resetForm();
      return;
    }

    setRecords((prev) => {
      let updated;
      if (prev.some((r) => r.date === pastDate)) {
        // Overwrite existing record
        updated = prev.map((r) => (r.date === pastDate ? newRecord : r));
      } else {
        // Add new record
        updated = [...prev, newRecord].sort((a, b) => b.date.localeCompare(a.date));
      }
      saveToLocalStorage(updated, todayRecord, goals);
      return updated;
    });

    setIsEditingPast(null);
    setShowAddPastLog(false);
    resetForm();
  };

  const handleEditClick = (record: DailyRecord) => {
    setIsEditingPast(record.date);
    setPastDate(record.date);
    setPastCalls(record.calls);
    setPastQuotes(record.quotes);
    setPastSold(record.sold);
    setShowAddPastLog(true);
  };

  const handleDeleteRecord = (dateToDelete: string) => {
    const confirmed = window.confirm(`Are you sure you want to delete the record for ${formatDisplayDate(dateToDelete)}? This cannot be undone.`);
    if (!confirmed) return;

    if (dateToDelete === todayDateStr) {
      const resetToday = { date: todayDateStr, calls: 0, quotes: 0, sold: 0 };
      setTodayRecord(resetToday);
      saveToLocalStorage(records, resetToday, goals);
      return;
    }

    setRecords((prev) => {
      const updated = prev.filter((r) => r.date !== dateToDelete);
      saveToLocalStorage(updated, todayRecord, goals);
      return updated;
    });
  };

  const resetForm = () => {
    setPastDate(todayDateStr);
    setPastCalls(0);
    setPastQuotes(0);
    setPastSold(0);
    setIsEditingPast(null);
  };

  const fullSortedList = useMemo(() => {
    const combined = [...records, todayRecord];
    return combined.sort((a, b) => b.date.localeCompare(a.date));
  }, [records, todayRecord]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-pink-500/20 selection:text-pink-300 pb-12">
      {/* Dynamic Colored Brand Accent Line */}
      <div className="h-1.5 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 w-full" />

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        
        {/* Header Block */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center bg-zinc-900/50 rounded-3xl border border-zinc-800 p-6 shadow-xl relative overflow-hidden backdrop-blur-md">
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-tr from-blue-500/10 to-pink-500/10 rounded-full blur-3xl pointer-events-none -mr-10 -mt-10" />
          
          <div className="flex items-center space-x-4 z-10">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 via-purple-500 to-blue-500 p-0.5 flex items-center justify-center text-white shadow-lg shadow-pink-950/50 animate-pulse">
              <div className="w-full h-full bg-zinc-950 rounded-[14px] flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-pink-400" />
              </div>
            </div>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-none flex items-center">
                <span>Insurance Call Tracker</span>
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400 mt-1.5 font-medium">
                Designed for high-performance agent call centers. Pink &amp; Blue Edition.
              </p>
            </div>
          </div>

          <div className="mt-4 md:mt-0 z-10 flex flex-col items-end text-right">
            <div className="flex items-center space-x-2 text-blue-400 bg-blue-950/40 px-3 py-1.5 rounded-full text-xs font-bold border border-blue-900/30">
              <Calendar className="w-3.5 h-3.5" />
              <span>{formatDisplayDate(todayDateStr)}</span>
            </div>
            <span className="text-[10px] font-mono font-medium text-zinc-500 mt-1.5">
              Timezone: UTC Localized
            </span>
          </div>
        </header>

        {/* Counter Grid */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <MetricCounter
            id="calls-counter"
            title="Calls Answered"
            value={todayRecord.calls}
            goal={goals.calls}
            colorTheme="blue"
            onIncrement={() => handleIncrement('calls')}
            onDecrement={() => handleDecrement('calls')}
            onUpdateGoal={(newGoal) => handleUpdateGoal('calls', newGoal)}
          />

          <MetricCounter
            id="quotes-counter"
            title="Quotes Generated"
            value={todayRecord.quotes}
            goal={goals.quotes}
            colorTheme="pink"
            onIncrement={() => handleIncrement('quotes')}
            onDecrement={() => handleDecrement('quotes')}
            onUpdateGoal={(newGoal) => handleUpdateGoal('quotes', newGoal)}
          />

          <MetricCounter
            id="sold-counter"
            title="Policies Sold"
            value={todayRecord.sold}
            goal={goals.sold}
            colorTheme="sold"
            onIncrement={() => handleIncrement('sold')}
            onDecrement={() => handleDecrement('sold')}
            onUpdateGoal={(newGoal) => handleUpdateGoal('sold', newGoal)}
          />
        </section>

        {/* Bottom Workspace Split Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT: Recharts Analytics + History CRUD */}
          <div className="lg:col-span-7 space-y-8">
            
            {/* 7-Day Activity Chart */}
            <HistoryChart records={records} todayRecord={todayRecord} />

            {/* Historical Archive & Entry Logs */}
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4 }}
              className="bg-zinc-900/50 rounded-3xl border border-zinc-800 p-6 shadow-xl backdrop-blur-md"
            >
              <div className="flex justify-between items-center pb-4 border-b border-zinc-800/60 mb-6">
                <div className="flex items-center space-x-2.5">
                  <History className="w-5 h-5 text-pink-400" />
                  <h3 className="font-display text-xl font-bold text-zinc-100 tracking-tight">
                    Historical Log Archive
                  </h3>
                </div>

                <button
                  id="btn-toggle-add-past"
                  onClick={() => {
                    resetForm();
                    setShowAddPastLog(!showAddPastLog);
                  }}
                  className="flex items-center space-x-1.5 text-xs font-bold text-blue-400 bg-blue-950/40 hover:bg-blue-900/20 border border-blue-900/30 px-3 py-2 rounded-xl transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showAddPastLog ? 'Close Form' : 'Log Previous Day'}</span>
                </button>
              </div>

              {/* Add / Edit Form */}
              {showAddPastLog && (
                <motion.form
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="bg-zinc-950/50 border border-zinc-800 p-5 rounded-2xl mb-6 space-y-4"
                  onSubmit={handleSavePastRecord}
                >
                  <h4 className="font-display font-bold text-sm text-zinc-200">
                    {isEditingPast ? 'Update Historical Log' : 'Create Historical Log'}
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <div className="flex flex-col">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1">
                        Date
                      </label>
                      <input
                        id="form-date-input"
                        type="date"
                        required
                        disabled={!!isEditingPast}
                        value={pastDate}
                        onChange={(e) => setPastDate(e.target.value)}
                        className="h-10 px-3 bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-xl text-xs font-medium focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1">
                        Calls
                      </label>
                      <input
                        id="form-calls-input"
                        type="number"
                        min="0"
                        max="999"
                        value={pastCalls}
                        onChange={(e) => setPastCalls(Math.max(0, parseInt(e.target.value) || 0))}
                        className="h-10 px-3 bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-xl text-xs font-medium focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1">
                        Quotes
                      </label>
                      <input
                        id="form-quotes-input"
                        type="number"
                        min="0"
                        max="999"
                        value={pastQuotes}
                        onChange={(e) => setPastQuotes(Math.max(0, parseInt(e.target.value) || 0))}
                        className="h-10 px-3 bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-xl text-xs font-medium focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1">
                        Sold
                      </label>
                      <input
                        id="form-sold-input"
                        type="number"
                        min="0"
                        max="999"
                        value={pastSold}
                        onChange={(e) => setPastSold(Math.max(0, parseInt(e.target.value) || 0))}
                        className="h-10 px-3 bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-xl text-xs font-medium focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end space-x-2 pt-2 border-t border-zinc-800/60">
                    <button
                      id="form-cancel-btn"
                      type="button"
                      onClick={() => {
                        setShowAddPastLog(false);
                        resetForm();
                      }}
                      className="px-3.5 py-1.5 text-xs font-bold text-zinc-400 bg-zinc-800 hover:bg-zinc-700 rounded-xl border border-zinc-700 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      id="form-save-btn"
                      type="submit"
                      className="px-4 py-1.5 text-xs font-bold text-white bg-gradient-to-r from-pink-600 to-blue-600 hover:opacity-95 rounded-xl shadow-lg shadow-pink-950/50 transition-opacity cursor-pointer"
                    >
                      {isEditingPast ? 'Save Updates' : 'Add Log'}
                    </button>
                  </div>
                </motion.form>
              )}

              {/* Log Table/List */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-800/60 text-zinc-500 font-bold uppercase tracking-wider text-[10px]">
                      <th className="pb-3 font-semibold">Date</th>
                      <th className="pb-3 text-center font-semibold">Calls</th>
                      <th className="pb-3 text-center font-semibold">Quotes</th>
                      <th className="pb-3 text-center font-semibold">Sold</th>
                      <th className="pb-3 text-center font-semibold">Closing %</th>
                      <th className="pb-3 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fullSortedList.map((record) => {
                      const isToday = record.date === todayDateStr;
                      const closePct = record.calls > 0 ? ((record.sold / record.calls) * 100).toFixed(1) : '0.0';

                      return (
                        <tr
                          key={record.date}
                          className={`border-b border-zinc-800/40 hover:bg-zinc-800/20 transition-colors ${
                            isToday ? 'bg-blue-950/20 font-semibold' : ''
                          }`}
                        >
                          <td className="py-3.5">
                            <span className="text-zinc-200 font-medium block">
                              {formatDisplayDate(record.date)}
                            </span>
                            {isToday && (
                              <span className="inline-block mt-1 text-[9px] font-bold text-blue-400 bg-blue-950/50 border border-blue-900/30 px-1.5 py-0.5 rounded-md uppercase tracking-wider font-mono">
                                TODAY ACTIVE
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 text-center font-mono font-medium text-zinc-300">
                            {record.calls}
                          </td>
                          <td className="py-3.5 text-center font-mono font-medium text-zinc-300">
                            {record.quotes}
                          </td>
                          <td className="py-3.5 text-center font-mono font-semibold text-pink-400">
                            {record.sold}
                          </td>
                          <td className="py-3.5 text-center font-mono">
                            <span className="inline-flex items-center space-x-1 font-bold text-zinc-200">
                              <TrendingUp className="w-3 h-3 text-emerald-400" />
                              <span>{closePct}%</span>
                            </span>
                          </td>
                          <td className="py-3.5 text-right space-x-1.5">
                            <button
                              id={`btn-edit-log-${record.date}`}
                              onClick={() => handleEditClick(record)}
                              className="p-1.5 hover:bg-zinc-800 rounded-lg text-zinc-500 hover:text-blue-400 transition-colors inline-block cursor-pointer"
                              title="Edit Log"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              id={`btn-delete-log-${record.date}`}
                              onClick={() => handleDeleteRecord(record.date)}
                              className="p-1.5 hover:bg-rose-950/40 rounded-lg text-zinc-500 hover:text-rose-400 transition-colors inline-block cursor-pointer"
                              title="Delete Log"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </motion.div>
          </div>

          {/* RIGHT: Stats Insights Calculations + Google Drive sync */}
          <div className="lg:col-span-5 space-y-8">
            <StatsDashboard records={records} todayRecord={todayRecord} />
            <DriveBackupSection
              currentLocalData={currentBackupPayload}
              onRestoreLocalData={handleRestoreLocalData}
              onBackupSuccess={handleBackupSuccess}
            />
          </div>

        </div>

      </div>
    </div>
  );
}
