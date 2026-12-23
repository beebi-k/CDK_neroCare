import { useCallback, useEffect, useRef, useState } from "react";
import { getErrorMessage } from "../services/api";

/**
 * Data-loading hook for service functions.
 *   const { data, loading, error, execute } = useApi(healthService.listRecords, { params: [{ limit: 100 }] });
 * `execute(...args)` re-runs the call (e.g. after a mutation).
 */
export default function useApi(apiFn, { immediate = true, initialData = null, params = [] } = {}) {
  const fnRef = useRef(apiFn);
  useEffect(() => {
    fnRef.current = apiFn;
  });
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);

  const execute = useCallback(async (...args) => {
    setLoading(true);
    setError(null);
    try {
      const result = await fnRef.current(...args);
      setData(result);
      return result;
    } catch (err) {
      setError(getErrorMessage(err));
      return undefined;
    } finally {
      setLoading(false);
    }
  }, []);

  const paramsKey = JSON.stringify(params);
  useEffect(() => {
    if (immediate) execute(...params);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [immediate, execute, paramsKey]);

  return { data, setData, loading, error, execute };
}
