const express = require('express');
const {
    getCart,
    addToCart,
    updateCartItem,
    removeCartItem,
} = require('../controllers/cartController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

router.get('/', getCart);
router.post('/items', addToCart);
router.patch('/items/:productId', updateCartItem);
router.delete('/items/:productId', removeCartItem);

module.exports = router;

