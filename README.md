# Birthday Scheduler - Node + TypeScript + SQLite

Simple service that delivers `Hey, {full_name} it's your birthday` at 9 AM in each user's local timezone and recovers missed deliveries after downtime.

## Requirements

- Node.js 18+ (tested on 22.x)
- npm

## Setup

```bash
npm install
cp .env.example .env
```

Edit `.env` and set:

- `HOOKBIN_URL` - your Hookbin or Pipedream webhook URL (used for outgoing birthday messages)
- `PORT` *(optional)* - defaults to `3000`
- `SQLITE_PATH` *(optional)* - defaults to `./data.db`

## Running

- **Dev (auto-reload / TypeScript source)**
  ```bash
  npm run dev
  ```
- **Production build + start**
  ```bash
  npm run build
  npm start
  ```

On boot the service runs a recovery sweep, then every 5 minutes scans for birthdays due at or after 9 AM local time. Successful sends update `last_sent_birthday_year` to keep delivery idempotent.

## API Cheat Sheet

Replace the host/port to match your `.env` (`http://localhost:3000` by default).

### Create a user

```bash
curl -X POST http://localhost:3000/user \
  -H "Content-Type: application/json" \
  -d '{ "first_name":"Paul", "last_name":"Superable", "birthday":"2025-10-16", "timezone":"Asia/Manila" }'
```

### List users

```bash
curl http://localhost:3000/user
```

### Update a user (bonus endpoint)

```bash
curl -X PUT http://localhost:3000/user/1 \
  -H "Content-Type: application/json" \
  -d '{ "timezone":"America/New_York" }'
```

### Delete a user

```bash
curl -X DELETE http://localhost:3000/user/1
```

### Manual birthday send (testing helper)

```bash
curl -X POST http://localhost:3000/user/1/send-now
```

The manual endpoint skips scheduling and posts immediately to `HOOKBIN_URL` with a `manualTrigger: true` flag in the payload.

## Testing the Scheduler Logic

1. Create a user whose birthday matches today in their timezone.
2. Ensure it is past 9 AM for that timezone (or adjust the birthday to yesterday and run recovery).
3. Wait for the cron to fire (every 5 minutes) or run:
   ```bash
   npx tsx --eval "import('./src/services/birthdayService.ts').then(async ({ scanAndSendDue }) => { await scanAndSendDue(); process.exit(0); });"
   ```
4. Check your Hookbin or Pipedream workflow for the POST payload.

To test the recovery path for missed days, run:

```bash
npx tsx --eval "import('./src/services/birthdayService.ts').then(async ({ recoverMissed }) => { await recoverMissed(); process.exit(0); });"
```

## Notes

- Uses SQLite with WAL mode for durability and concurrency.
- Timezone handling relies on `moment-timezone`; only valid IANA zones are accepted.
- Add your own automated test suite (unit/integration) as needed; the project structure is ready for additional message types or delivery channels.
