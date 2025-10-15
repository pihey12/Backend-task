import cron from 'node-cron';
import { scanAndSendDue, recoverMissed } from './birthdayService';


export function startSchedulers() {
    // Check every 5 minutes to send birthdays due at/after 9 AM local time
    cron.schedule('*/5 * * * *', async () => {
        await scanAndSendDue();
    });


    // On process start, run recovery for yesterday/today
    (async () => {
        await recoverMissed();
    })();
}