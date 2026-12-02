import { useEffect, useState } from "react";

/**
 * Genera una object URL para un `File` y la revoca al cambiar o desmontar.
 * @param {File | null | undefined} file
 * @returns {string | null}
 */
export function useObjectUrlForFile(file) {
  const [objectUrl, setObjectUrl] = useState(null);

  useEffect(() => {
    if (!file) {
      return undefined;
    }

    const url = URL.createObjectURL(file);
    const frameId = requestAnimationFrame(() => {
      setObjectUrl(url);
    });

    return () => {
      cancelAnimationFrame(frameId);
      URL.revokeObjectURL(url);
    };
  }, [file]);

  return file ? objectUrl : null;
}
