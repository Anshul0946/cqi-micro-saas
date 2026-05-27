import { describe, it } from 'vitest'
import fs from 'fs'
import path from 'path'

// Load .env.local manually before importing the client
const envPath = path.resolve(__dirname, '../.env.local')
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8')
  envContent.split('\n').forEach((line) => {
    const match = line.match(/^\s*([^#\s=]+)\s*=\s*(.*)$/)
    if (match) {
      const key = match[1]
      let val = match[2].trim()
      // strip quotes if any
      if (val.startsWith('"') && val.endsWith('"')) {
        val = val.substring(1, val.length - 1)
      } else if (val.startsWith("'") && val.endsWith("'")) {
        val = val.substring(1, val.length - 1)
      }
      process.env[key] = val
    }
  })
}

describe('Debug Supabase Cache Read', () => {
  it('reads both taylorstitch.com and test-integration.com', async () => {
    console.log('SUPABASE_URL:', process.env.SUPABASE_URL)
    const { createClient } = await import('@supabase/supabase-js')
    const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

    const { data: rowTaylor, error: errTaylor } = await supabase
      .from('cqi_diagnostic_audits')
      .select('*')
      .eq('domain', 'taylorstitch.com')
      .maybeSingle()

    console.log('Taylorstitch row:', rowTaylor ? 'FOUND' : 'NOT FOUND', 'Error:', errTaylor)

    const { data: rowTest, error: errTest } = await supabase
      .from('cqi_diagnostic_audits')
      .select('*')
      .eq('domain', 'test-integration.com')
      .maybeSingle()

    console.log('Test-integration row:', rowTest ? 'FOUND' : 'NOT FOUND', 'Error:', errTest)
  })
})
