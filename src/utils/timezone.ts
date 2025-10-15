import moment from 'moment-timezone';


export function isValidTimezone(tz: string) {
    return moment.tz.zone(tz) != null;
}


export function todayInZone(tz: string) {
    return moment.tz(tz).startOf('day');
}


export function nowInZone(tz: string) {
    return moment.tz(tz);
}


export function isBirthdayOnDate(birthdayISO: string, dateInZone: moment.Moment): boolean {
    const [y, m, d] = birthdayISO.split('-').map(Number);
    const mmd = `${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const todayMMD = dateInZone.format('MM-DD');
    // Handle Feb 29 birthdays: celebrate on Feb 28 in non-leap years (optional policy)
    if (m === 2 && d === 29 && !dateInZone.isLeapYear()) {
        return todayMMD === '02-28';
    }
    return todayMMD === mmd;
}


export function get9amUTCISOForDate(tz: string, dateInZone: moment.Moment): string {
    const nineLocal = dateInZone.clone().hour(9).minute(0).second(0).millisecond(0);
    return nineLocal.clone().utc().toISOString();
}