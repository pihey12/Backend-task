import express from 'express';
import { CONFIG } from './config';
import { getDb } from './db';
import userRoutes from './routes/userRoutes';
import { startSchedulers } from './services/scheduler';


const app = express();
app.use(express.json());


// DB init
getDb();


app.get('/', (_req, res) => {
    res.json({ status: 'ok', service: 'birthday-scheduler' });
});


app.use('/user', userRoutes);


app.listen(CONFIG.PORT, () => {
    console.log(`Server listening on http://localhost:${CONFIG.PORT}`);
    startSchedulers();
});
