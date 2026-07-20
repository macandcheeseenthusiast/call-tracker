import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Cloud,
  CloudLightning,
  RefreshCw,
  UserCheck,
  LogOut,
  AlertCircle,
  FolderSync,
  HelpCircle
} from 'lucide-react';
import {
  initAuth,
  googleSignIn,
  logoutUser,
  findBackupFile,
  createBackupFile,
  updateBackupFileContent,
  loadBackupFileContent,
  User
} from '../lib/driveBackup';
import { ActivityHistory } from '../types';

interface DriveBackupSectionProps {
  currentLocalData: ActivityHistory;
  onRestoreLocalData: (restoredData: ActivityHistory) => void;
  onBackupSuccess: (fileId: string) => void;
}

export const DriveBackupSection: React.FC<DriveBackupSectionProps> = ({
  currentLocalData,
  onRestoreLocalData,
  onBackupSuccess,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<{ text: string; type: 'success' | 'error' | 'info' | null }>({
    text: '',
    type: null,
  });

  // Initialize Auth on load
  useEffect(() => {
    const unsubscribe = initAuth(
      (currentUser, accessToken) => {
        setUser(currentUser);
        setToken(accessToken);
        setLoading(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    setStatusMsg({ text: '', type: null });
    try {
      setLoading(true);
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setToken(result.accessToken);
        setStatusMsg({ text: 'Connected to Google Drive successfully!', type: 'success' });
      }
    } catch (error: any) {
      console.error(error);
      setStatusMsg({
        text: error.message || 'Authentication failed. Please try again.',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    const confirmSignout = window.confirm('Are you sure you want to disconnect from Google Drive? Your local call data will remain intact.');
    if (!confirmSignout) return;

    try {
      await logoutUser();
      setUser(null);
      setToken(null);
      setStatusMsg({ text: 'Disconnected from Google Drive.', type: 'info' });
    } catch (error) {
      console.error(error);
    }
  };

  const handleBackup = async () => {
    if (!token) return;
    
    const confirmBackup = window.confirm('This will update or create your call logs backup file on Google Drive. Proceed?');
    if (!confirmBackup) return;

    setSyncing(true);
    setStatusMsg({ text: 'Exporting Call Data to Google Drive...', type: 'info' });

    try {
      // Find if backup already exists
      const existingFileId = await findBackupFile(token);
      
      const payload: ActivityHistory = {
        ...currentLocalData,
        lastBackupTime: new Date().toISOString(),
      };

      let finalFileId = existingFileId;

      if (existingFileId) {
        // Update existing file
        await updateBackupFileContent(token, existingFileId, payload);
        setStatusMsg({ text: 'Backup file on Google Drive updated successfully!', type: 'success' });
      } else {
        // Create new file
        finalFileId = await createBackupFile(token, payload);
        setStatusMsg({ text: 'New backup file created successfully on Google Drive!', type: 'success' });
      }

      if (finalFileId) {
        onBackupSuccess(finalFileId);
      }
    } catch (error: any) {
      console.error(error);
      setStatusMsg({
        text: `Backup failed: ${error.message || 'API connection failed'}`,
        type: 'error',
      });
    } finally {
      setSyncing(false);
    }
  };

  const handleRestore = async () => {
    if (!token) return;

    const confirmRestore = window.confirm(
      'WARNING: Importing cloud backup will COMPLETELY OVERWRITE your current call counters and logs on this browser. This action cannot be undone. Do you wish to proceed?'
    );
    if (!confirmRestore) return;

    setSyncing(true);
    setStatusMsg({ text: 'Searching and retrieving cloud backup...', type: 'info' });

    try {
      const fileId = await findBackupFile(token);
      if (!fileId) {
        setStatusMsg({
          text: 'No backup file found on your Google Drive. Try "Back Up Now" first.',
          type: 'error',
        });
        setSyncing(false);
        return;
      }

      const remoteData = await loadBackupFileContent(token, fileId);
      onRestoreLocalData(remoteData);
      setStatusMsg({ text: 'Database and log history restored successfully!', type: 'success' });
    } catch (error: any) {
      console.error(error);
      setStatusMsg({
        text: `Restore failed: ${error.message || 'Cloud backup file was unreadable'}`,
        type: 'error',
      });
    } finally {
      setSyncing(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-3xl shadow-xl flex items-center justify-center h-44">
        <div className="flex flex-col items-center">
          <RefreshCw className="w-8 h-8 text-blue-400 animate-spin mb-2" />
          <p className="text-xs text-zinc-400 font-mono">Checking Google connection...</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-3xl shadow-xl backdrop-blur-md"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-4 border-b border-zinc-800/60">
        <div>
          <h3 className="font-display text-xl font-bold text-zinc-100 tracking-tight flex items-center">
            {user ? (
              <Cloud className="w-5 h-5 mr-2 text-emerald-400 animate-pulse" />
            ) : (
              <CloudLightning className="w-5 h-5 mr-2 text-blue-400" />
            )}
            Google Drive Backup
          </h3>
          <p className="text-sm text-zinc-400 mt-0.5">
            Back up call data and sync between systems using your Google Account.
          </p>
        </div>

        {user && (
          <div className="mt-3 md:mt-0 flex items-center bg-emerald-950/40 border border-emerald-900/30 text-emerald-400 text-xs px-3 py-1.5 rounded-full font-semibold">
            <UserCheck className="w-3.5 h-3.5 mr-1" />
            <span>Connected</span>
          </div>
        )}
      </div>

      <div className="py-6">
        {!user ? (
          <div className="space-y-4">
            <div className="p-4 bg-zinc-950/50 border border-zinc-800 rounded-2xl flex items-start space-x-3">
              <HelpCircle className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
              <div className="text-xs text-zinc-400 leading-relaxed">
                <span className="font-bold text-zinc-200">Why sign in?</span> Securely export your daily metrics, call volume logs, conversion history, and personalized daily goals directly to your Google Drive account. Keeps your logs durable so they never get wiped when clear cache operations are run.
              </div>
            </div>

            {/* Official GSI Material Button Style with Dark Theme integration */}
            <div className="flex justify-center">
              <button
                id="btn-google-signin"
                onClick={handleLogin}
                className="gsi-material-button w-full sm:w-auto relative inline-flex items-center justify-center p-0.5 mb-2 me-2 overflow-hidden text-sm font-medium rounded-2xl group bg-gradient-to-br from-pink-500 via-purple-500 to-blue-500 cursor-pointer shadow-lg active:scale-98 transition-all"
              >
                <span className="relative px-6 py-3 transition-all ease-in duration-75 bg-zinc-950 rounded-2xl group-hover:bg-opacity-0 text-zinc-100 font-semibold flex items-center space-x-3">
                  <svg className="w-4 h-4" viewBox="0 0 48 48">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                  </svg>
                  <span>Authorize & Backup to Drive</span>
                </span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-zinc-950/50 rounded-2xl p-4 border border-zinc-800/80">
              <div className="flex items-center space-x-3 mb-2 sm:mb-0">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Google User'}
                    className="w-10 h-10 rounded-full border border-blue-900/50"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-500 to-pink-500 flex items-center justify-center text-white font-bold font-display">
                    {(user.displayName || user.email || 'G').charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <span className="block font-semibold text-zinc-100 text-sm font-display">
                    {user.displayName || 'Authorized Account'}
                  </span>
                  <span className="block text-xs font-mono text-zinc-400 select-all">
                    {user.email}
                  </span>
                </div>
              </div>

              <button
                id="btn-google-signout"
                onClick={handleLogout}
                className="flex items-center space-x-1.5 text-xs font-semibold text-rose-400 hover:text-rose-300 bg-rose-950/40 hover:bg-rose-900/30 border border-rose-900/30 px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
                title="Disconnect Account"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Disconnect</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                id="btn-drive-backup"
                disabled={syncing}
                onClick={handleBackup}
                className="flex items-center justify-center space-x-2 h-12 rounded-2xl text-white font-bold bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-500 hover:to-indigo-600 shadow-lg shadow-blue-950/30 disabled:opacity-50 cursor-pointer active:scale-98 transition-all"
              >
                <FolderSync className={`w-5 h-5 ${syncing ? 'animate-spin' : ''}`} />
                <span>Back Up Now</span>
              </button>

              <button
                id="btn-drive-restore"
                disabled={syncing}
                onClick={handleRestore}
                className="flex items-center justify-center space-x-2 h-12 rounded-2xl font-bold bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-700 disabled:opacity-50 cursor-pointer active:scale-98 transition-all"
              >
                <CloudLightning className="w-5 h-5 text-blue-400" />
                <span>Import Backup</span>
              </button>
            </div>

            {currentLocalData.lastBackupTime && (
              <p className="text-center text-xs text-zinc-500 font-mono">
                Last backed up to Drive:{' '}
                <span className="font-semibold text-zinc-300">
                  {new Date(currentLocalData.lastBackupTime).toLocaleString()}
                </span>
              </p>
            )}
          </div>
        )}

        {/* Status Messaging */}
        {statusMsg.text && (
          <div
            className={`mt-4 p-4 rounded-2xl flex items-start space-x-2.5 text-xs font-semibold border ${
              statusMsg.type === 'success'
                ? 'bg-emerald-950/30 border-emerald-900/30 text-emerald-400'
                : statusMsg.type === 'error'
                ? 'bg-rose-950/30 border-rose-900/30 text-rose-400'
                : 'bg-blue-950/30 border-blue-900/30 text-blue-400'
            }`}
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{statusMsg.text}</span>
          </div>
        )}
      </div>
    </motion.div>
  );
};
