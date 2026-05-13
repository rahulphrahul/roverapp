# RoverApp

Landscape React Native controller for a Bluetooth RC car.

## What it includes

- Black and green cockpit-style UI
- Forward, backward, left, right controls
- Autonomous mode toggle
- Bluetooth Low Energy connection flow

## Setup

1. Install dependencies with `npm install`.
2. Replace the BLE UUIDs in [`src/hooks/useRcCarController.ts`](/Users/rahul/Documents/roverapp/src/hooks/useRcCarController.ts) with your car's service and write characteristic UUIDs.
3. Run `npm run start` for Expo development, or `npm run android` / `npm run ios` for a native build.

## Notes

- The Bluetooth layer uses `react-native-ble-plx`, so you will need a native build or Expo dev client.
- The app is locked to landscape in [`app.json`](/Users/rahul/Documents/roverapp/app.json).
