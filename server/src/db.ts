import { Pool } from 'pg';

export const pool = new Pool({
  host: 'localhost',
  port: 5432,
  user: 'postgres',
  password: '123456',
  database: 'print_designer',
});

export const query = async (text: string, params?: any[]) => {
  const result = await pool.query(text, params);
  return result;
};
