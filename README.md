# Svindli

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 19.0.3.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Windows desktop application

The Electron desktop wrapper runs the Angular application in a dedicated,
sandboxed window. Install dependencies and start desktop development mode:

```bash
npm install --legacy-peer-deps
npm run desktop:dev
```

The legacy peer-dependency option is needed because the current AngularFire
peer-version range does not include the Angular 19 version used by this project.

To create a Windows NSIS installer, run:

```bash
npm run desktop:build
```

The installer is written to `release/Svindli-Setup-0.0.0.exe`. The installer
is unsigned, so Windows may display a SmartScreen warning. The packaged
application loads the production Angular browser build through its own secure
`svindli://` protocol. Firebase-backed features still require network access
and use the Firebase project configured for the application. The Electron
wrapper does not include Firebase administrator credentials.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Firebase Hosting deployment

The production Angular browser build is deployed to Firebase Hosting from
`dist/svindli/browser`. Build and deploy it to the Firebase project configured
in `.firebaserc` with:

```bash
npm run build
npx firebase deploy --only hosting
```

You must be signed in to Firebase CLI with an account that has deployment
permissions for the project. Hosting rewrites client-side routes to
`index.csr.html`; Firebase Authentication domains and production Firestore
rules are managed separately.

## Running unit tests

To execute unit tests with the [Karma](https://karma-runner.github.io) test runner, use the following command:

```bash
ng test
```

## Running the AI difficulty simulation

Run the seeded 100-game-per-difficulty comparison with:

```bash
npm run test:ai-simulation
```

The simulation runs three AI players at the same difficulty in each match and
uses the application game and AI services. It reports move and bluff counts,
the share of moves that are bluffs, successful-bluff rate, challenge success
rate, wins, and draws. Bluff rate is bluffs divided by AI moves, successful
bluff rate is unchallenged bluffs divided by all AI bluffs, and challenge
success rate is correct challenges divided by all challenge attempts. The same
seed is used for corresponding games at each difficulty so the starting
shuffle can be compared; the run is deterministic. The simulation advances
the game clock without waiting for real timers and honors the game's 15-minute
timeout. Its JSON output is printed with the `AI-SIMULATION` prefix by the
test runner.

## Testing Firestore security rules

In a separate terminal, start the Firestore emulator for the application:

```bash
npm run emulator:firestore
```

It uses the `svindli-25ccf` project ID and listens on port 8080. While it runs, start the Angular app with `npm start`. Development mode connects Firestore to this emulator; emulator data is local and is not your production database.

To run the rules tests with the emulator already running on port 8080, use:

```bash
npm run test:rules
```

To start the emulator for the test run and stop it afterward, use:

```bash
npm run test:rules:emulator
```

The rules test command starts its own emulator with the demo project ID `demo-svindli-rules`, does not access production Firestore, and stops the emulator afterward. The emulator requires Java 11 or later.

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
