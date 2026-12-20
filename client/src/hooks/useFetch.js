import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../services/api';

/**
 * Runs `fetcher(signal)` whenever `deps` change (or `retry()` is called). Previous data stays available
 * while the next request loads, so charts dim instead of flashing empty.
 */
export default function useFetch(fetcher, deps) {
  const [reload, setReload] = useState(0);
  const [state, setState] = useState({ key: null, status: 'loading', data: null, message: '' });
  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  const requestKey = `${JSON.stringify(deps)}:${reload}`;

  useEffect(() => {
    const controller = new AbortController();
    fetcherRef
      .current(controller.signal)
      .then((data) => setState({ key: requestKey, status: 'ready', data, message: '' }))
      .catch((error) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, status: 'error', data: null, message: getErrorMessage(error) });
      });
    return () => controller.abort();
  }, [requestKey]);

  const loading = state.key !== requestKey;
  return {
    data: state.data,
    status: loading ? 'loading' : state.status,
    message: state.message,
    refreshing: loading && state.data !== null,
    retry: useCallback(() => setReload((n) => n + 1), []),
  };
}
