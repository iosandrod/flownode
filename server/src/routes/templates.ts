import { Router, Response } from 'express';
import { query } from '../db';

const router = Router();

router.get('/', async (req: any, res: Response) => {
  try {
    const result = await query(
      'SELECT * FROM print_templates ORDER BY updated_at DESC'
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get templates' });
  }
});

router.post('/', async (req: any, res: Response) => {
  try {
    const { name, width, height, content } = req.body;
    const result = await query(
      'INSERT INTO print_templates (name, width, height, content, user_id) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [name, width || 210, height || 297, JSON.stringify(content || []), 'anonymous']
    );
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create template' });
  }
});

router.get('/:id', async (req: any, res: Response) => {
  try {
    const result = await query(
      'SELECT * FROM print_templates WHERE id = $1',
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Template not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get template' });
  }
});

router.put('/:id', async (req: any, res: Response) => {
  try {
    const { name, width, height, content } = req.body;
    const existing = await query(
      'SELECT * FROM print_templates WHERE id = $1',
      [req.params.id]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Template not found' });
    }
    const oldContent = existing.rows[0].content;
    if (content && JSON.stringify(content) !== JSON.stringify(oldContent)) {
      await query(
        'INSERT INTO template_versions (template_id, content) VALUES ($1, $2)',
        [req.params.id, oldContent]
      );
    }
    const result = await query(
      'UPDATE print_templates SET name = $1, width = $2, height = $3, content = $4, updated_at = NOW() WHERE id = $5 RETURNING *',
      [name, width, height, JSON.stringify(content), req.params.id]
    );
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update template' });
  }
});

router.delete('/:id', async (req: any, res: Response) => {
  try {
    const result = await query(
      'DELETE FROM print_templates WHERE id = $1',
      [req.params.id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Template not found' });
    }
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete template' });
  }
});

export default router;
