declare global {
  interface Window {
    mixpanel?: {
      track: (event: string, properties?: Record<string, unknown>) => void;
      identify: (userId: string) => void;
      reset: () => void;
      people: {
        set: (props: Record<string, unknown>) => void;
        set_once: (props: Record<string, unknown>) => void;
      };
      register: (props: Record<string, unknown>) => void;
    };
  }
}

export const track = (event: string, properties?: Record<string, unknown>) => {
  try {
    window.mixpanel?.track(event, properties);
  } catch (e) {
    // Fail silently so analytics never break app functionality
    console.warn("Mixpanel track failed:", e);
  }
};

export const identify = (userId: string) => {
  try {
    window.mixpanel?.identify(userId);
  } catch (e) {
    console.warn("Mixpanel identify failed:", e);
  }
};

export const reset = () => {
  try {
    window.mixpanel?.reset();
  } catch (e) {
    console.warn("Mixpanel reset failed:", e);
  }
};

export const setPeople = (props: Record<string, unknown>) => {
  try {
    window.mixpanel?.people.set(props);
  } catch (e) {
    console.warn("Mixpanel people.set failed:", e);
  }
};

export const setPeopleOnce = (props: Record<string, unknown>) => {
  try {
    window.mixpanel?.people.set_once(props);
  } catch (e) {
    console.warn("Mixpanel people.set_once failed:", e);
  }
};

export const registerSuperProperties = (props: Record<string, unknown>) => {
  try {
    window.mixpanel?.register(props);
  } catch (e) {
    console.warn("Mixpanel register failed:", e);
  }
};

export const trackPageView = (pathname: string) => {
  track("Page Viewed", {
    page: pathname,
    path: pathname,
    url: window.location.href,
    title: document.title,
  });
};
