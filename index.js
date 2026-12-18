// theme.js-iig HAMGIIN TURUUND achaalna: StyleSheet-uudiig burtgej, bagiin ongoor budna
import './theme';
// Hel: buh delgetsiin bichveriig orchuulna (theme-iin daraa, App-aas omno)
import './i18nPatch';
import { registerRootComponent } from 'expo';

import App from './App';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
