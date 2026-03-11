import { query } from './db';

export const initDatabase = async () => {
  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      username VARCHAR(50) UNIQUE NOT NULL,
      email VARCHAR(100) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );
  `);
  
  await query(`
    CREATE TABLE IF NOT EXISTS print_templates (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name VARCHAR(100) NOT NULL,
      width INTEGER DEFAULT 210,
      height INTEGER DEFAULT 297,
      content JSONB DEFAULT '[]',
      user_id UUID REFERENCES users(id),
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );
  `);
  
  await query(`
    CREATE TABLE IF NOT EXISTS template_versions (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      template_id UUID REFERENCES print_templates(id) ON DELETE CASCADE,
      content JSONB NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);
  
  console.log('Database tables created');
};
