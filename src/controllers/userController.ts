import { Request, Response } from 'express';
import { validationResult } from 'express-validator';
import { getDb } from '../db';
import { NewUserDTO, UpdateUserDTO, User } from '../models';
import { sendBirthdayNow as sendBirthdayNowService } from '../services/birthdayService';


export const createUser = (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    const payload = req.body as NewUserDTO;
    const db = getDb();
    const stmt = db.prepare(`
INSERT INTO users (first_name, last_name, birthday, timezone)
VALUES (@first_name, @last_name, @birthday, @timezone)
`);
    const info = stmt.run(payload);
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(info.lastInsertRowid)) as User | undefined;
    if (!user) {
        return res.status(500).json({ message: 'Failed to fetch created user' });
    }
    return res.status(201).json(user);
};


export const deleteUser = (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const db = getDb();
    const info = db.prepare('DELETE FROM users WHERE id = ?').run(id);
    if (info.changes === 0) return res.status(404).json({ message: 'Not found' });
    return res.json({ message: 'Deleted' });
};


export const updateUser = (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    const id = Number(req.params.id);
    const payload = req.body as UpdateUserDTO;
    const db = getDb();


    const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as User | undefined;
    if (!existing) return res.status(404).json({ message: 'Not found' });


    const merged = {
        first_name: payload.first_name ?? existing.first_name,
        last_name: payload.last_name ?? existing.last_name,
        birthday: payload.birthday ?? existing.birthday,
        timezone: payload.timezone ?? existing.timezone
    };


    db.prepare(`
UPDATE users
SET first_name = @first_name,
last_name = @last_name,
birthday = @birthday,
timezone = @timezone,
updated_at = datetime('now')
WHERE id = @id
`).run({ ...merged, id });


    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as User | undefined;
    if (!user) {
        return res.status(500).json({ message: 'Failed to fetch updated user' });
    }
    return res.json(user);
};


export const listUsers = (_req: Request, res: Response) => {
    const db = getDb();
    const users = db.prepare('SELECT * FROM users ORDER BY id DESC').all() as User[];
    return res.json(users);
};

export const sendBirthdayNow = async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    const id = Number(req.params.id);
    try {
        const sent = await sendBirthdayNowService(id);
        if (!sent) {
            return res.status(404).json({ message: 'User not found' });
        }
        return res.json({ message: 'Birthday message sent manually' });
    } catch (error) {
        console.error('Manual send failed', error);
        return res.status(500).json({ message: 'Manual send failed' });
    }
};
