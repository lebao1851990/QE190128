import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://cfuorfmyskracfqtjnqd.supabase.co'
const supabaseKey = 'sb_publishable_toslpYWSPvnZlKXWCwO4FQ_grHISVkf'
export const supabase = createClient(supabaseUrl, supabaseKey)