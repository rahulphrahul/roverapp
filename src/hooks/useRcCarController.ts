import { useCallback, useEffect, useRef, useState } from 'react';
import { PermissionsAndroid, Platform } from 'react-native';
import { BleManager, Device, Characteristic } from 'react-native-ble-plx';
import { encode as toBase64String } from 'base-64';

const SERVICE_UUID = '0000ffe0-0000-1000-8000-00805f9b34fb';
const WRITE_CHARACTERISTIC_UUID = '0000ffe1-0000-1000-8000-00805f9b34fb';
const TARGET_NAME_HINT = 'RC';

function toBase64(message: string) {
  return toBase64String(message);
}

async function requestBluetoothPermissions() {
  if (Platform.OS !== 'android') {
    return true;
  }

  const permissions = [
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
    PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
  ].filter(Boolean) as string[];

  const results = await PermissionsAndroid.requestMultiple(permissions);
  return permissions.every((permission) => results[permission] === PermissionsAndroid.RESULTS.GRANTED);
}

async function writeCommand(
  device: Device | null,
  characteristicUuid: string,
  message: string,
): Promise<Characteristic | null> {
  if (!device) {
    return null;
  }

  const payload = toBase64(message);
  const characteristic = await device.writeCharacteristicWithResponseForService(
    SERVICE_UUID,
    characteristicUuid,
    payload,
  );
  return characteristic;
}

export function useRcCarController() {
  const managerRef = useRef(new BleManager());
  const deviceRef = useRef<Device | null>(null);
  const scanTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isConnecting, setIsConnecting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [deviceName, setDeviceName] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('Press connect to find your car.');
  const [lastCommand, setLastCommand] = useState<'forward' | 'backward' | 'left' | 'right' | 'stop' | null>(null);
  const [autonomousMode, setAutonomousMode] = useState(false);

  const cleanup = useCallback(() => {
    if (scanTimeoutRef.current) {
      clearTimeout(scanTimeoutRef.current);
      scanTimeoutRef.current = null;
    }

    managerRef.current.stopDeviceScan();
  }, []);

  const disconnect = useCallback(async () => {
    cleanup();

    try {
      if (deviceRef.current) {
        await deviceRef.current.cancelConnection();
      }
    } catch {
      // Ignore disconnect errors so the UI stays responsive.
    } finally {
      deviceRef.current = null;
      setIsConnected(false);
      setDeviceName(null);
      setStatusMessage('Disconnected.');
      setLastCommand(null);
      setAutonomousMode(false);
    }
  }, [cleanup]);

  const connect = useCallback(async () => {
    const granted = await requestBluetoothPermissions();

    if (!granted) {
      setStatusMessage('Bluetooth permissions are required.');
      return;
    }

    cleanup();
    setIsConnecting(true);
    setStatusMessage('Scanning for nearby RC device...');

    const manager = managerRef.current;

    const device = await new Promise<Device | null>((resolve) => {
      let resolved = false;

      scanTimeoutRef.current = setTimeout(() => {
        if (!resolved) {
          resolved = true;
          manager.stopDeviceScan();
          resolve(null);
        }
      }, 10000);

      manager.startDeviceScan(null, null, (error, scannedDevice) => {
        if (resolved) {
          return;
        }

        if (error) {
          resolved = true;
          manager.stopDeviceScan();
          resolve(null);
          return;
        }

        if (!scannedDevice?.name) {
          return;
        }

        const nameMatches = scannedDevice.name.toUpperCase().includes(TARGET_NAME_HINT);
        if (!nameMatches) {
          return;
        }

        resolved = true;
        manager.stopDeviceScan();
        resolve(scannedDevice);
      });
    });

    if (!device) {
      setIsConnecting(false);
      setStatusMessage('No matching Bluetooth device found.');
      return;
    }

    try {
      const connected = await device.connect();
      await connected.discoverAllServicesAndCharacteristics();
      deviceRef.current = connected;
      setIsConnected(true);
      setDeviceName(connected.name || 'RC Device');
      setStatusMessage('Connected and ready.');
    } catch (error) {
      setIsConnected(false);
      setDeviceName(null);
      setStatusMessage(`Connection failed: ${error instanceof Error ? error.message : 'unknown error'}`);
    } finally {
      setIsConnecting(false);
    }
  }, [cleanup]);

  const sendDriveCommand = useCallback(async (direction: 'forward' | 'backward' | 'left' | 'right') => {
    if (!deviceRef.current || !isConnected) {
      setStatusMessage('Connect to the car before sending commands.');
      return;
    }

    const commandMap = {
      forward: 'F',
      backward: 'B',
      left: 'L',
      right: 'R',
    } as const;

    try {
      await writeCommand(deviceRef.current, WRITE_CHARACTERISTIC_UUID, commandMap[direction]);
      setLastCommand(direction);
      setStatusMessage(`Command sent: ${direction}`);
    } catch (error) {
      setStatusMessage(`Send failed: ${error instanceof Error ? error.message : 'unknown error'}`);
    }
  }, [isConnected]);

  const sendStopCommand = useCallback(async () => {
    if (!deviceRef.current || !isConnected) {
      return;
    }

    try {
      await writeCommand(deviceRef.current, WRITE_CHARACTERISTIC_UUID, 'S');
      setLastCommand('stop');
    } catch {
      // A stop failure should not block the UI; the next command can recover.
    }
  }, [isConnected]);

  const toggleAutonomous = useCallback(async () => {
    const nextValue = !autonomousMode;
    setAutonomousMode(nextValue);

    if (!deviceRef.current || !isConnected) {
      setStatusMessage(nextValue ? 'Autonomous mode armed locally.' : 'Manual mode restored.');
      return;
    }

    try {
      await writeCommand(deviceRef.current, WRITE_CHARACTERISTIC_UUID, nextValue ? 'A' : 'M');
      setStatusMessage(nextValue ? 'Autonomous mode enabled.' : 'Manual mode enabled.');
    } catch (error) {
      setStatusMessage(`Autonomous toggle failed: ${error instanceof Error ? error.message : 'unknown error'}`);
    }
  }, [autonomousMode, isConnected]);

  useEffect(() => {
    return () => {
      cleanup();
      managerRef.current.destroy();
    };
  }, [cleanup]);

  return {
    autonomousMode,
    connect,
    deviceName,
    disconnect,
    isConnected,
    isConnecting,
    lastCommand,
    sendDriveCommand,
    sendStopCommand,
    statusMessage,
    toggleAutonomous,
  };
}
