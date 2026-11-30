const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const controller = require('../controllers/itemsController');

const router = express.Router();

router.get('/', asyncHandler(controller.listItems));
router.post('/', asyncHandler(controller.createItem));
router.patch('/:id/return', asyncHandler(controller.returnItem));
router.patch('/:id', asyncHandler(controller.updateItem));
router.delete('/:id', asyncHandler(controller.deleteItem));

module.exports = router;
