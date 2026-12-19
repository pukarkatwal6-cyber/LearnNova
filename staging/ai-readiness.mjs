import { load } from './config.mjs'

const { aiKey, model } = load()
const missing = []
if (!aiKey.trim()) missing.push('STAGING_GEMINI_API_KEY')
if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(model)) missing.push('STAGING_SUK_MODEL')
if (missing.length) {
  console.error('Missing or invalid staging settings:', missing.join(', '))
  process.exitCode = 1
} else {
  console.log('Local settings present. Provider access and model support remain unverified.')
}
