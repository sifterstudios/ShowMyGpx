# Experience stories

The browser tests in `tests/e2e` use these ids.

**S1 Getting in.** Someone with a race in six weeks finds the site on their phone. They travel an example road on the front page, choose a few kilometres to see what those would cost, and read the prices, all before giving an email address. They confirm the address and land on their routes with 50 free credits. A forgotten password or a lost confirmation email never needs our help.

**S2 Travelling a route.** They choose a GPX file from a watch, planner or race site. They step, play, drag or tap the map, and the image faces the way they will be heading, with their place marked. Where Google has no image, a public Mapillary photo can fill in, with its contributor named. Where nobody has one, the page says so and they carry on. If an image fails to load, they retry without losing their place or paying again. A file that can't be used is explained in plain words.

**S3 Paying for what they look at.** One credit opens the kilometre they are in, for good. They see how many credits they have before spending one. Looking at km 10 and km 250 costs 2 credits. They can agree to open each new kilometre as they step or play, and stop that at any time. Jumping along the slider or map always asks. A place without images never costs anything. Someone with the free credits can see a whole marathon.

**S4 Paying.** They top up and pay on Stripe's page. Back on our site the page waits until the credits are really there before saying so. If that is slow, it says what happens next. If checkout can't start, it says they haven't been charged.

**S5 Leaving and trust.** They can read who runs the site, how refunds work and what happens to their routes. They can delete the account themselves. A route is visible only to its owner.

Not yet tested with real people: whether paying by the kilometre is clear at first sight, and whether the prices feel fair.
