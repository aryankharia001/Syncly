import express from 'express';
import { getGroups, createGroups } from '../controllers/groupController.js';

const router = express.Router();

router.get('/', getGroups);
router.post('/', createGroups);

export default router;