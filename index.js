/**
 * @format
 */

import { AppRegistry, I18nManager } from 'react-native';

// Layout is designed manually for Urdu; disable automatic RTL mirroring.
I18nManager.allowRTL(false);
I18nManager.forceRTL(false);
import App from './App';
import { name as appName } from './app.json';

AppRegistry.registerComponent(appName, () => App);
