import { useEffect, useRef, useState } from 'react';

export function useAsync(fn, deps) {
  const [state, setState] = useState({ loading: true, data: null, error: null });
  const cancelledRef = useRef(false);

  useEffect(() => {
    cancelledRef.current = false;
    setState({ loading: true, data: null, error: null });
    fn()
      .then((data) => {
        if (!cancelledRef.current) setState({ loading: false, data, error: null });
      })
      .catch((error) => {
        if (!cancelledRef.current) setState({ loading: false, data: null, error });
      });
    return () => {
      cancelledRef.current = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return state;
}
