// Never forward a provider response, email or token into logs or UI.
export function authStatus(error){
 const status=Number(error?.status)
 if(status===429)return 'Too many requests. Wait before trying again.'
 if(status>=500)return 'Authentication service unavailable.'
 if(error?.name==='AuthRetryableFetchError'||status===0)return 'Authentication connection failed.'
 switch(error?.code){
  case 'invalid_credentials':return 'Invalid login credentials. Check the email and password for this project.'
  case 'email_not_confirmed':return 'Email confirmation required.'
  case 'user_banned':return 'Account access restricted.'
  case 'same_password':return 'Choose a different password.'
  case 'weak_password':return 'Choose a stronger password.'
  case 'reauthentication_needed':case 'session_not_found':case 'session_expired':return 'Sign in again before continuing.'
  case 'signup_disabled':return 'Registration unavailable.'
 }
 return 'Authentication request was declined.'
}
