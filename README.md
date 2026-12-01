# Repra Workout Tracker

A mobile workout log built with React Native and Expo. Create a training plan, log sets during a session, and use workout history to see how your lifts change over time.

## Features

- Build a plan from scratch or start from a workout template.
- Log sets, reps, and weight, and track rest between sets with a timer.
- Review completed sessions and chart progress by exercise.
- Store workout data on the device and export or import a JSON backup from Settings.

## Run locally

Install Node.js and npm, then run these commands from the project folder:

```sh
npm ci
npm start
```

Use the Expo CLI prompts to open the app on an Android emulator or an iOS simulator (macOS), or scan the QR code with Expo Go on a compatible device.

## Tests

```sh
npm run test:schedule
node --test scripts/test-*.mjs
```

The test scripts cover scheduling, workout history, workout signatures, backup handling, and notification settings. Run `npm run test:coverage` for the scheduling coverage report.
