import { useEffect, useRef } from "react";

export function useInView<T extends Element>(
  onEnter: () => void,
  resetKey: unknown,
) {
  const ref = useRef<T>(null);
  const callbackRef = useRef(onEnter);

  useEffect(() => {
    callbackRef.current = onEnter;
  }, [onEnter]);

  useEffect(() => {
    const element = ref.current;

    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          callbackRef.current();
        }
      },
      { rootMargin: "400px" },
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, [resetKey]);

  return ref;
}
