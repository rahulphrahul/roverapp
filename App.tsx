import React, { useEffect, useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useRcCarController } from './src/hooks/useRcCarController';

type DriveDirection = 'forward' | 'backward' | 'left' | 'right';

function ControlButton({
  label,
  active,
  onPressIn,
  onPressOut,
  onPress,
  stretch,
}: {
  label: string;
  active?: boolean;
  onPressIn?: () => void;
  onPressOut?: () => void;
  onPress?: () => void;
  stretch?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={({ pressed }) => [
        styles.controlButton,
        active && styles.controlButtonActive,
        pressed && styles.controlButtonPressed,
        stretch && styles.controlButtonStretch,
      ]}
    >
      <Text style={[styles.controlText, active && styles.controlTextActive]}>{label}</Text>
    </Pressable>
  );
}

export default function App() {
  const controller = useRcCarController();

  useEffect(() => {
    void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
  }, []);

  const connectionStatus = useMemo(() => {
    if (controller.isConnecting) {
      return 'Connecting...';
    }

    if (controller.isConnected) {
      return controller.deviceName ? `Connected to ${controller.deviceName}` : 'Connected';
    }

    return 'Disconnected';
  }, [controller.deviceName, controller.isConnected, controller.isConnecting]);

  const handleDrive = async (direction: DriveDirection, pressed: boolean) => {
    if (pressed) {
      await controller.sendDriveCommand(direction);
      return;
    }

    await controller.sendStopCommand();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar hidden />
      <View style={styles.backgroundGlow} />

      <View style={styles.shell}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>RC CAR CONTROL</Text>
            <Text style={styles.subtitle}>{connectionStatus}</Text>
          </View>

          <View style={styles.connectionRow}>
            <View style={[styles.connectionDot, controller.isConnected && styles.connectionDotLive]} />
            <Text style={styles.connectionText}>
              {controller.isConnected ? 'LINK ACTIVE' : 'LINK STANDBY'}
            </Text>
          </View>
        </View>

        <View style={styles.content}>
          <View style={styles.padPanel}>
            <Text style={styles.panelLabel}>DRIVE</Text>

            <View style={styles.padGrid}>
              <View />
              <ControlButton
                label="FORWARD"
                active={controller.lastCommand === 'forward'}
                onPressIn={() => void handleDrive('forward', true)}
                onPressOut={() => void handleDrive('forward', false)}
              />
              <View />

              <ControlButton
                label="LEFT"
                active={controller.lastCommand === 'left'}
                onPressIn={() => void handleDrive('left', true)}
                onPressOut={() => void handleDrive('left', false)}
              />
              <View style={styles.centerHub}>
                <Text style={styles.centerHubText}>STOP</Text>
              </View>
              <ControlButton
                label="RIGHT"
                active={controller.lastCommand === 'right'}
                onPressIn={() => void handleDrive('right', true)}
                onPressOut={() => void handleDrive('right', false)}
              />

              <View />
              <ControlButton
                label="BACKWARD"
                active={controller.lastCommand === 'backward'}
                onPressIn={() => void handleDrive('backward', true)}
                onPressOut={() => void handleDrive('backward', false)}
              />
              <View />
            </View>
          </View>

          <View style={styles.sidePanel}>
            <View style={styles.panelBlock}>
              <Text style={styles.panelLabel}>BLUETOOTH</Text>
              <Text style={styles.panelValue}>
                {controller.deviceName || 'No device selected'}
              </Text>
              <Text style={styles.panelHint}>
                {controller.statusMessage}
              </Text>

              <Pressable
                onPress={() => void controller.connect()}
                style={({ pressed }) => [
                  styles.primaryAction,
                  pressed && styles.primaryActionPressed,
                ]}
              >
                {controller.isConnecting ? (
                  <ActivityIndicator color="#7CFF6B" />
                ) : (
                  <Text style={styles.primaryActionText}>
                    {controller.isConnected ? 'RECONNECT' : 'CONNECT'}
                  </Text>
                )}
              </Pressable>

              <Pressable
                onPress={() => void controller.disconnect()}
                style={({ pressed }) => [
                  styles.secondaryAction,
                  pressed && styles.secondaryActionPressed,
                ]}
              >
                <Text style={styles.secondaryActionText}>DISCONNECT</Text>
              </Pressable>
            </View>

            <View style={styles.panelBlock}>
              <Text style={styles.panelLabel}>AUTONOMOUS</Text>
              <ControlButton
                label={controller.autonomousMode ? 'AUTONOMOUS ON' : 'AUTONOMOUS OFF'}
                active={controller.autonomousMode}
                stretch
                onPress={() => void controller.toggleAutonomous()}
              />
            </View>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#050805',
  },
  backgroundGlow: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#050805',
    shadowColor: '#29ff58',
    shadowOpacity: 0.15,
    shadowRadius: 80,
  },
  shell: {
    flex: 1,
    paddingHorizontal: 24,
    paddingVertical: 18,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    color: '#d9ffd3',
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: 2,
  },
  subtitle: {
    color: '#6fe27a',
    fontSize: 14,
    marginTop: 6,
    letterSpacing: 1.2,
  },
  connectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#0a130a',
    borderColor: '#173318',
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
  },
  connectionDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#35503a',
  },
  connectionDotLive: {
    backgroundColor: '#7cff6b',
    shadowColor: '#7cff6b',
    shadowOpacity: 0.9,
    shadowRadius: 8,
  },
  connectionText: {
    color: '#bff7c2',
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    gap: 18,
  },
  padPanel: {
    flex: 1.5,
    backgroundColor: '#071007',
    borderColor: '#173318',
    borderWidth: 1,
    borderRadius: 28,
    padding: 20,
  },
  sidePanel: {
    flex: 1,
    gap: 18,
  },
  panelBlock: {
    flex: 1,
    backgroundColor: '#071007',
    borderColor: '#173318',
    borderWidth: 1,
    borderRadius: 28,
    padding: 20,
    justifyContent: 'space-between',
  },
  panelLabel: {
    color: '#6fe27a',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 2,
    marginBottom: 12,
  },
  panelValue: {
    color: '#e7ffe5',
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
  },
  panelHint: {
    color: '#91a694',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 18,
  },
  primaryAction: {
    height: 56,
    borderRadius: 16,
    backgroundColor: '#1c361d',
    borderColor: '#7cff6b',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  primaryActionPressed: {
    transform: [{ scale: 0.99 }],
    backgroundColor: '#244a26',
  },
  primaryActionText: {
    color: '#e8ffe3',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  secondaryAction: {
    height: 48,
    borderRadius: 16,
    backgroundColor: '#091009',
    borderColor: '#244a26',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryActionPressed: {
    backgroundColor: '#111b11',
  },
  secondaryActionText: {
    color: '#96b999',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  padGrid: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 18,
  },
  controlButton: {
    width: 180,
    height: 90,
    borderRadius: 20,
    backgroundColor: '#0d150d',
    borderColor: '#2d5a2f',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlButtonActive: {
    backgroundColor: '#153516',
    borderColor: '#7cff6b',
  },
  controlButtonPressed: {
    transform: [{ scale: 0.98 }],
    backgroundColor: '#1f4320',
  },
  controlButtonStretch: {
    width: '100%',
    height: 92,
  },
  controlText: {
    color: '#d3fdd1',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  controlTextActive: {
    color: '#7cff6b',
  },
  centerHub: {
    width: 180,
    height: 90,
    borderRadius: 20,
    backgroundColor: '#061006',
    borderColor: '#28462a',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerHubText: {
    color: '#8ca891',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
});
