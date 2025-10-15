import { Router } from 'express';
import { body, param } from 'express-validator';
import { createUser, deleteUser, updateUser, listUsers, sendBirthdayNow } from '../controllers/userController';
import { isValidTimezone } from '../utils/timezone';


const router = Router();


router.get('/', listUsers);


router.post(
    '/',
    body('first_name').isString().trim().notEmpty(),
    body('last_name').isString().trim().notEmpty(),
    body('birthday').isISO8601().withMessage('Use YYYY-MM-DD'),
    body('timezone').custom(isValidTimezone).withMessage('Invalid IANA timezone'),
    createUser
);


router.delete(
    '/:id',
    param('id').isInt({ min: 1 }),
    deleteUser
);


// Bonus: PUT /user/:id
router.put(
    '/:id',
    param('id').isInt({ min: 1 }),
    body('first_name').optional().isString().trim().notEmpty(),
    body('last_name').optional().isString().trim().notEmpty(),
    body('birthday').optional().isISO8601(),
    body('timezone').optional().custom(isValidTimezone),
    updateUser
);

router.post(
    '/:id/send-now',
    param('id').isInt({ min: 1 }),
    sendBirthdayNow
);


export default router;
