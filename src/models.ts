export type User = {
    id: number;
    first_name: string;
    last_name: string;
    birthday: string; // YYYY-MM-DD
    timezone: string; // IANA TZ
    created_at: string;
    updated_at: string;
    last_sent_birthday_year: number | null;
};


export type NewUserDTO = {
    first_name: string;
    last_name: string;
    birthday: string; // YYYY-MM-DD
    timezone: string; // IANA TZ
};


export type UpdateUserDTO = Partial<NewUserDTO>;