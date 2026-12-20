import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import pg from 'pg';

dotenv.config();

const { DATABASE_URL, VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY } = process.env;
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';

if (!DATABASE_URL) {
  console.error('Missing DATABASE_URL in .env');
  process.exit(1);
}

const schemaPath = path.resolve(process.cwd(), 'supabase', 'schema.sql');
const schemaSQL = fs.readFileSync(schemaPath, 'utf8');

const client = new pg.Client({
  connectionString: DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

async function run() {
  try {
    console.log('Connecting to Supabase PostgreSQL...');
    await client.connect();
    console.log('Connected! Pushing schema.sql...');
    await client.query(schemaSQL);
    console.log('Schema pushed successfully!');

    if (ADMIN_EMAIL && ADMIN_PASSWORD) {
      // Check if admin user already exists in auth.users
      const existing = await client.query(
        'select id from auth.users where lower(email) = $1 limit 1',
        [ADMIN_EMAIL]
      );

      let adminUserId = existing.rows[0]?.id;

      if (!adminUserId && VITE_SUPABASE_URL && VITE_SUPABASE_ANON_KEY) {
        // Use Supabase Auth signup API to create properly hashed auth user
        const res = await fetch(`${VITE_SUPABASE_URL}/auth/v1/signup`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: VITE_SUPABASE_ANON_KEY,
          },
          body: JSON.stringify({
            email: ADMIN_EMAIL,
            password: ADMIN_PASSWORD,
            data: { name: 'Md. Shahrear Hossain', role: 'admin' },
          }),
        });
        const body = await res.json();
        if (body.user?.id || body.id) {
          adminUserId = body.user?.id || body.id;
          console.log('Created admin auth user via Supabase Auth API.');
        } else {
          console.log('Auth signup response:', body);
        }
      }

      if (adminUserId) {
        // Confirm email immediately and enforce admin role in metadata + profiles
        await client.query(
          `update auth.users
           set email_confirmed_at = coalesce(email_confirmed_at, now()),
               raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('role', 'admin', 'name', 'Md. Shahrear Hossain')
           where id = $1`,
          [adminUserId]
        );

        await client.query(
          `insert into public.profiles (id, email, name, role, status)
           values ($1, $2, 'Md. Shahrear Hossain', 'admin', 'active')
           on conflict (id) do update set role = 'admin', status = 'active', updated_at = now()`,
          [adminUserId, ADMIN_EMAIL]
        );
        console.log(`Admin account (${ADMIN_EMAIL}) confirmed and promoted to role='admin'!`);
      }
    } else {
      console.log('No ADMIN_EMAIL / ADMIN_PASSWORD supplied; skipped admin seeding.');
    }
  } catch (err) {
    console.error('Setup failed:', err.message);
    process.exit(1);
  } finally {
    await client.end().catch(() => {});
  }
}

run();
