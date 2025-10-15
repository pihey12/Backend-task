import axios from 'axios';
import moment from 'moment-timezone';
import { getDb } from '../db';
import { CONFIG } from '../config';
import { User } from '../models';
import { nowInZone, todayInZone, isBirthdayOnDate, get9amUTCISOForDate } from '../utils/timezone';


function fullName(u: { first_name: string; last_name: string }) {
    return `${u.first_name} ${u.last_name}`.trim();
}


function shouldSendNow(user: User): { send: boolean; deliverAtUTC: string } {
    const tz = user.timezone;
    const nowZ = nowInZone(tz);
    const todayZ = todayInZone(tz);


    // If it's user's birthday today (in their timezone)
    if (!isBirthdayOnDate(user.birthday, todayZ)) {
        return { send: false, deliverAtUTC: '' };
    }


    const nineUTC = get9amUTCISOForDate(tz, todayZ);
    const nineLocal = moment.tz(nineUTC, tz);
    const currentYear = todayZ.year();


    // If already sent for this year, don't send again
    if (user.last_sent_birthday_year === currentYear) {
        return { send: false, deliverAtUTC: '' };
    }


    // Send at 9:00 AM local time (or later if we were down at 9)
    if (nowZ.isSameOrAfter(nineLocal)) {
        return { send: true, deliverAtUTC: nineLocal.clone().utc().toISOString() };
    }
    return { send: false, deliverAtUTC: '' };
}


export async function sendBirthdayIfDue(userId: number) {
    const db = getDb();
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as User | undefined;
    if (!user) return;


    const { send, deliverAtUTC } = shouldSendNow(user);
    if (!send) return;


    const payload = {
        message: `Hey, ${fullName(user)} it\u2019s your birthday`,
        userId: user.id,
        full_name: fullName(user),
        birthday: user.birthday,
        timezone: user.timezone,
        deliverAt: deliverAtUTC
    };


    // Idempotency guard: use a transaction to verify/update last_sent_birthday_year
    const tx = db.transaction(() => {
        const fresh = db
            .prepare('SELECT last_sent_birthday_year FROM users WHERE id = ?')
            .get(user.id) as { last_sent_birthday_year: number | null } | undefined;
        const currentYear = moment.tz(user.timezone).year();
        if (fresh && fresh.last_sent_birthday_year === currentYear) {
            return { already: true };
        }
        // Send to Hookbin first; only update upon success
        return { already: false, currentYear };
    });


    const res = tx();
    if ((res as any).already) return;


    await axios.post(CONFIG.HOOKBIN_URL, payload);


    db.prepare('UPDATE users SET last_sent_birthday_year = ?, updated_at = datetime(\'now\') WHERE id = ?')
        .run(moment.tz(user.timezone).year(), user.id);
}

export async function scanAndSendDue() {
    const db = getDb();
    const users = db.prepare('SELECT * FROM users').all() as User[];


    for (const u of users) {
        try {
            await sendBirthdayIfDue(u.id);
        } catch (e) {
            // Log and continue; in real system, push to DLQ/alerting
            console.error('Send failed for user', u.id, e);
        }
    }
}


export async function recoverMissed() {
    const db = getDb();
    const users = db.prepare('SELECT * FROM users').all() as User[];


    for (const u of users) {
        try {
            const tz = u.timezone;
            const todayZ = todayInZone(tz);
            const yesterdayZ = todayZ.clone().subtract(1, 'day');
            const yearToday = todayZ.year();
            const yearYesterday = yesterdayZ.year();


            // If we missed yesterday's birthday (service down), send late today
            if (isBirthdayOnDate(u.birthday, yesterdayZ) && u.last_sent_birthday_year !== yearYesterday) {
                const deliverAtUTC = get9amUTCISOForDate(tz, yesterdayZ);
                const payload = {
                    message: `Hey, ${u.first_name} ${u.last_name} it\u2019s your birthday`,
                    userId: u.id,
                    full_name: `${u.first_name} ${u.last_name}`,
                    birthday: u.birthday,
                    timezone: u.timezone,
                    deliverAt: deliverAtUTC
                };
                await axios.post(CONFIG.HOOKBIN_URL, payload);
                // Mark as sent for that year (yesterday's year)
                getDb().prepare('UPDATE users SET last_sent_birthday_year = ?, updated_at = datetime(\'now\') WHERE id = ?')
                    .run(yearYesterday, u.id);
            }


            // Also handle today (in case we restarted after 9AM)
            if (isBirthdayOnDate(u.birthday, todayZ) && u.last_sent_birthday_year !== yearToday) {
                await sendBirthdayIfDue(u.id);
            }
        } catch (e) {
            console.error('Recovery failed for user', u.id, e);
        }
    }
}

export async function sendBirthdayNow(userId: number): Promise<boolean> {
    const db = getDb();
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as User | undefined;
    if (!user) {
        return false;
    }

    const payload = {
        message: `Hey, ${fullName(user)} it\u2019s your birthday`,
        userId: user.id,
        full_name: fullName(user),
        birthday: user.birthday,
        timezone: user.timezone,
        deliverAt: new Date().toISOString(),
        manualTrigger: true
    };

    await axios.post(CONFIG.HOOKBIN_URL, payload);
    return true;
}
