// A periodic background sync, about every 1 to 2 hours; Android decides the timing (SPEC 5.6).
import * as TaskManager from 'expo-task-manager';
import * as BackgroundTask from 'expo-background-task';
import { initApp } from '../data/app';
import { syncNow } from './index';

const TASK = 'nerve2.sync';

// runs in a headless runtime when the app is closed: any throw must end as Failed
TaskManager.defineTask(TASK, async () => {
  try {
    await initApp();
    await syncNow(true);
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch (e) {
    console.warn('background sync failed', e);
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

export async function registerBackgroundSync(): Promise<void> {
  try {
    if ((await BackgroundTask.getStatusAsync()) !== BackgroundTask.BackgroundTaskStatus.Available) return; // ERR-17
    if (!(await TaskManager.isTaskRegisteredAsync(TASK))) await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 60 });
  } catch (e) {
    console.warn('background registration failed', e);
  }
}
