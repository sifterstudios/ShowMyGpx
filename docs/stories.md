# Experience stories

The browser tests in `tests/e2e` use these ids.

**S1 Getting in.** Someone with a race in six weeks finds the site on their phone. They see what it does and costs before giving an email address. They confirm the address and land on their routes with one free credit. A forgotten password or a lost confirmation email never needs our help.

**S2 Travelling a route.** They choose a GPX file from a watch, planner or race site. Street View opens at the start, facing the way they will run, with their place marked on the map. They step, play, drag or tap the map. Where Google has no imagery, the page says so and they carry on. If Street View fails to load, they retry without losing their place. A file that can't be used is explained in plain words.

**S3 Unlocking.** The first 500 m is free, so they can check coverage. At its end the page says what unlocking costs and how many credits they have. Unlocking charges once. Uploading the same file again opens the same route.

**S4 Paying.** They pick a pack and pay on Stripe's page. Back on our site the page waits until the credits are really there before saying so. If that is slow, it says what happens next. If checkout can't start, it says they haven't been charged.

**S5 Leaving and trust.** They can read who runs the site, how refunds work and what happens to their routes. They can delete the account themselves. A route is visible only to its owner.

Not yet tested with real people: whether 500 m is enough to judge coverage, and whether the prices feel fair.
