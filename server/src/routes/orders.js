const express = require('express');
const {
    createOrder,
    listUserOrders,
    getUserOrder,
    payOrder,
    cancelOrder,
} = require('../controllers/ordersController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

router.post('/', createOrder);
router.get('/', listUserOrders);
router.get('/:id', getUserOrder);
router.post('/:id/pay', payOrder);
router.post('/:id/cancel', cancelOrder);

module.exports = router;
