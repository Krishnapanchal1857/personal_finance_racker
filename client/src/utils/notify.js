import toast from 'react-hot-toast';
import { getErrorMessage } from '../services/api';

// Network failures and expired sessions are already announced once by the API client (see services/api.js),
// so showing them again here would stack duplicate toasts. Everything else is shown as an error toast.
export function notifyError(error) {
  if (error?.notified) return;
  toast.error(getErrorMessage(error));
}
