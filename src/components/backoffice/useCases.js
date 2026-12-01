import { useCallback, useEffect, useState } from "react";
import { getQueue } from "../../api/backOffice";
import { STAFF_STATUSES } from "./labels";

// Loads every case a staff member can see (one call), so pages can count and filter them
// without asking the backend again. `reload()` fetches them fresh (the Refresh button).
export default function useCases(service = "") {
  const [version, setVersion] = useState(0);
  // The answer is stored with the request it answers, so we know when it's out of date (= loading).
  const [result, setResult] = useState({ key: null, rows: [], error: "" });
  const key = `${service}|${version}`;

  useEffect(() => {
    let current = true;
    getQueue({ statuses: STAFF_STATUSES, service })
      .then((rows) => current && setResult({ key, rows, error: "" }))
      .catch((err) => current && setResult({ key, rows: [], error: err.message }));
    return () => { current = false; };
  }, [key, service]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { rows: result.rows, error: result.error, loading: result.key !== key, reload };
}
