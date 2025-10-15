import dotenv from 'dotenv';
dotenv.config();


export const CONFIG = {
HOOKBIN_URL: process.env.HOOKBIN_URL || 'https://hookbin.com/your-endpoint-id',
PORT: parseInt(process.env.PORT || '3000', 10),
SQLITE_PATH: process.env.SQLITE_PATH || './data.db'
};