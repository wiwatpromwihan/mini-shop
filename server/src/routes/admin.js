const express = require('express');
const {
    listAllOrders,
    updateOrderStatus,
} = require('../controllers/ordersController');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth, requireAdmin);

router.get('/orders', listAllOrders);
router.patch('/orders/:id/status', updateOrderStatus);

module.exports = router;

