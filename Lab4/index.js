/**
 * @format
 */

import { AppRegistry } from 'react-native';
import { getApps } from '@react-native-firebase/app';
import {
  getMessaging,
  setBackgroundMessageHandler,
} from '@react-native-firebase/messaging';
import App from './App';
import { name as appName } from './app.json';

// Android handles the notification payload in the background; avoid duplicates.
if (getApps().length > 0) {
  setBackgroundMessageHandler(getMessaging(), async () => {});
}
AppRegistry.registerComponent(appName, () => App);
