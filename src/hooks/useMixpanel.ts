import { useCallback } from "react";
import * as mixpanel from "@/lib/mixpanel";

export function useMixpanel() {
  const track = useCallback((event: string, properties?: Record<string, unknown>) => {
    mixpanel.track(event, properties);
  }, []);

  const identify = useCallback((userId: string) => {
    mixpanel.identify(userId);
  }, []);

  const reset = useCallback(() => {
    mixpanel.reset();
  }, []);

  const setPeople = useCallback((props: Record<string, unknown>) => {
    mixpanel.setPeople(props);
  }, []);

  return { track, identify, reset, setPeople };
}
