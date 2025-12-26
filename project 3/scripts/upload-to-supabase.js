const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const { execSync } = require('child_process');

require('dotenv').config({ path: '.env' });

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const output = execSync('node scripts/import-csv-data.js').toString();
const lines = output.split('\n');
const recordsLine = lines.find(line => line.startsWith('['));
const records = JSON.parse(recordsLine);

console.log(`Uploading ${records.length} records to Supabase...`);

async function uploadRecords() {
  const batchSize = 100;

  for (let i = 0; i < records.length; i += batchSize) {
    const batch = records.slice(i, i + batchSize);

    const { data, error } = await supabase
      .from('lessons')
      .insert(batch);

    if (error) {
      console.error(`Error uploading batch ${i / batchSize + 1}:`, error);
    } else {
      console.log(`Uploaded batch ${i / batchSize + 1} of ${Math.ceil(records.length / batchSize)}`);
    }
  }

  console.log('Upload complete!');
}

uploadRecords();
