// Routes in the address (#/…), as pure helpers the router and the tests share.

/**
 * The route a first-run deep link asked for: «#/banding/ms/paling» → «banding/ms/paling», «#/» or no hash → '' (Home).
 * Onboarding runs first on a new device; when it ends, the app goes here instead of dropping the link and showing Home.
 * «ulang» starts a review session, which a learner with no words yet does not want straight after onboarding: Home instead.
 */
export function deepLink(hash: string): string {
  const route = hash.replace(/^#\/?/, '').replace(/\/+$/, '');
  return route.split('/')[0] === 'ulang' ? '' : route;
}
