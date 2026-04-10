import { Router } from 'express';

const router = Router();

// In-memory store for demo purposes
const orders = [
  { id: 1, userId: 1, product: 'Laptop', quantity: 1, status: 'shipped' },
  { id: 2, userId: 2, product: 'Phone', quantity: 2, status: 'pending' },
];

// GET /  — list all orders (optionally filter by x-user-id header)
router.get('/', (req, res) => {
  const userId = req.headers['x-user-id'];
  const result = userId
    ? orders.filter((o) => o.userId === Number(userId))
    : orders;
  res.json({ success: true, data: result });
});

// GET /:id  — get order by id
router.get('/:id', (req, res) => {
  const order = orders.find((o) => o.id === Number(req.params.id));
  if (!order) {
    return res
      .status(404)
      .json({ success: false, error: { code: 'NOT_FOUND', message: 'Order not found' } });
  }
  res.json({ success: true, data: order });
});

// POST /  — create an order
router.post('/', (req, res) => {
  const { product, quantity } = req.body;
  const userId = Number(req.headers['x-user-id']);

  if (!product || !quantity) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'product and quantity are required' },
    });
  }

  const newOrder = {
    id: orders.length + 1,
    userId,
    product,
    quantity,
    status: 'pending',
  };
  orders.push(newOrder);
  res.status(201).json({ success: true, data: newOrder });
});

export default router;
