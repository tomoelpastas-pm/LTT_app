/*
  # Create LTT (Lesson Time Tracker) Database Schema

  ## Overview
  This migration creates the database structure for tracking music lesson practice sessions
  and yearly practice goals.

  ## New Tables
  
  ### `lessons`
  Stores individual practice session records with start/end times and lesson type.
  - `id` (uuid, primary key) - Unique identifier for each lesson session
  - `lesson_type` (text, not null) - Type of lesson: 'Electronic drums', 'Training pad', 'Acoustic drums', or 'Teacher'
  - `start_time` (timestamptz, not null) - When the practice session started
  - `end_time` (timestamptz, nullable) - When the practice session ended (null means session is ongoing)
  - `created_at` (timestamptz) - Record creation timestamp

  ### `goals`
  Stores the user's yearly practice hour goal (single row table).
  - `id` (uuid, primary key) - Unique identifier
  - `yearly_hours_goal` (numeric, not null, default 0) - Target hours to practice per year
  - `created_at` (timestamptz) - Record creation timestamp
  - `updated_at` (timestamptz) - Last update timestamp

  ## Security
  - Row Level Security (RLS) is enabled on both tables
  - Public access policies allow all operations (suitable for single-user app)
  - For multi-user scenarios, these policies should be updated to check user authentication

  ## Notes
  - This is designed as a single-user app without authentication
  - All times are stored in UTC using timestamptz for proper timezone handling
  - The goals table is designed to hold a single row with the current goal
*/

-- Create lessons table
CREATE TABLE IF NOT EXISTS lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_type text NOT NULL CHECK (lesson_type IN ('Electronic drums', 'Training pad', 'Acoustic drums', 'Teacher')),
  start_time timestamptz NOT NULL DEFAULT now(),
  end_time timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Create goals table
CREATE TABLE IF NOT EXISTS goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  yearly_hours_goal numeric NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE goals ENABLE ROW LEVEL SECURITY;

-- Create policies for lessons table
CREATE POLICY "Allow public to read lessons"
  ON lessons
  FOR SELECT
  USING (true);

CREATE POLICY "Allow public to insert lessons"
  ON lessons
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Allow public to update lessons"
  ON lessons
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public to delete lessons"
  ON lessons
  FOR DELETE
  USING (true);

-- Create policies for goals table
CREATE POLICY "Allow public to read goals"
  ON goals
  FOR SELECT
  USING (true);

CREATE POLICY "Allow public to insert goals"
  ON goals
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Allow public to update goals"
  ON goals
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public to delete goals"
  ON goals
  FOR DELETE
  USING (true);

-- Insert default goal record
INSERT INTO goals (yearly_hours_goal) VALUES (0)
ON CONFLICT DO NOTHING;