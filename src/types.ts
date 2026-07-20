export interface CallTrackerData {
  calls: number;
  quotes: number;
  sold: number;
}

export interface DailyRecord extends CallTrackerData {
  date: string; // YYYY-MM-DD
}

export interface TrackerGoals {
  calls: number;
  quotes: number;
  sold: number;
}

export interface ActivityHistory {
  records: DailyRecord[];
  goals: TrackerGoals;
  lastBackupTime?: string;
  driveFileId?: string;
}

export interface LogEntry {
  id: string;
  timestamp: string; // ISO String
  type: 'calls' | 'quotes' | 'sold';
  action: 'increment' | 'decrement';
  date: string; // YYYY-MM-DD
}
