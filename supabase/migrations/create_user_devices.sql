-- Migration: Create User Devices Table for Multi-Device FCM Support

CREATE TABLE IF NOT EXISTS user_devices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    fcm_token TEXT NOT NULL UNIQUE,
    platform TEXT, -- e.g., 'android', 'ios', 'web'
    last_active_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for faster queries when sending pushes
CREATE INDEX IF NOT EXISTS idx_user_devices_user_id ON user_devices(user_id);
CREATE INDEX IF NOT EXISTS idx_user_devices_fcm_token ON user_devices(fcm_token);

-- RLS Policies
ALTER TABLE user_devices ENABLE ROW LEVEL SECURITY;

-- Users can read their own devices
DROP POLICY IF EXISTS "Users can view their own devices" ON user_devices;
CREATE POLICY "Users can view their own devices" 
    ON user_devices FOR SELECT 
    USING (auth.uid() = user_id);

-- Users can insert/update their own devices
DROP POLICY IF EXISTS "Users can insert their own devices" ON user_devices;
CREATE POLICY "Users can insert their own devices" 
    ON user_devices FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own devices" ON user_devices;
CREATE POLICY "Users can update their own devices" 
    ON user_devices FOR UPDATE 
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own devices" ON user_devices;
CREATE POLICY "Users can delete their own devices"
    ON user_devices FOR DELETE
    USING (auth.uid() = user_id);

-- AUTOMATIC CLEANUP (Cron Job Database Level)
-- Activar la extension de pg_cron si el servidor lo permite
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Borrar tokens (dispositivos) que tengan más de 10 días desde el último 'last_active_at'
-- Esto corre todos los días a las 3:00 AM
DO $$
BEGIN
  PERFORM cron.schedule(
    'cleanup_inactive_devices',
    '0 3 * * *',
    'DELETE FROM user_devices WHERE last_active_at < NOW() - INTERVAL ''10 days'';'
  );
END $$;
